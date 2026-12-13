import { isFactExtractionEligible } from "../src/domain/sources";
/** A belief plan, read versions, ordered slot heads, history and outbox commit together. */
import { v } from "convex/values";
import { internalMutation } from "./_generated/server";
import type { MutationCtx } from "./_generated/server";
import type { AttributedFact, DerivedFact } from "../src/domain/contracts";
import { canonicalModelJson } from "../src/domain/model-policy";
import { semanticHash } from "../src/domain/profile";
import { planBeliefs } from "../src/domain/belief-plan";
import type { BeliefPlanV1 } from "../src/domain/belief-plan";
import { BELIEF_POLICY_VERSION } from "../src/domain/ingestion";
import { runtimeAuthorityReference } from "./runtimeAuthSchema";
import { ingestionStage } from "./runtimeIngestionSchema";
import { ConvexMemoryRepository } from "./runtimeMemoryRepository";
import { finishBeliefStage, requireStageCommit, ingestionDenied, identicalBelief, readIngestionBeliefs } from "./runtimeIngestion";
import type { StageLease } from "./runtimeIngestion";
import { enqueueFactProjection } from "./runtimeGraph";
import { writeBenchmarkAssertions } from "./runtimeBenchmarkAssertions";

export async function commitBeliefPlan(ctx: MutationCtx, args: StageLease & { planCanonical: string }) {
  const current = await requireStageCommit(ctx, args);
  if (args.stage !== "facts" || !isFactExtractionEligible(current.source.lineage) || new TextEncoder().encode(args.planCanonical).length > 1_000_000) ingestionDenied("INVALID_INPUT");
  const plan = JSON.parse(args.planCanonical) as BeliefPlanV1;
  if (canonicalModelJson(plan) !== args.planCanonical || plan.version !== 1 || plan.eventId !== current.event.eventId
    || plan.sequence !== current.event.sequence || plan.sourceHash !== current.source.contentHash
    || plan.candidateBindingVersion !== undefined && plan.candidateBindingVersion !== 1) ingestionDenied("INVALID_BELIEF_PLAN");
  const extraction = await ctx.db.query("runtimeIngestionStages").withIndex("by_event_stage", q => q.eq("tenantId", current.event.tenantId)
    .eq("memorySpaceId", current.event.memorySpaceId).eq("eventId", current.event.eventId).eq("stage", "extract")).unique();
  if (!extraction || extraction.state !== "complete" || !extraction.payloadCanonical) ingestionDenied("INVALID_STATE");
  const candidates = JSON.parse(extraction.payloadCanonical) as AttributedFact[];
  const repository = new ConvexMemoryRepository(ctx, args.reference, "write", ctx.db);
  const existing = await readIngestionBeliefs(repository, current.source, candidates);
  // Include all consumed versions, even candidates which were not rewritten.
  for (const [factId, expected] of Object.entries(plan.expectedVersions ?? {})) {
    const fact = await ctx.db.query("facts").withIndex("by_runtime_scope_factId", q => q.eq("tenantId", current.event.tenantId).eq("memorySpaceId", current.event.memorySpaceId).eq("factId", factId)).unique();
    if (expected !== (fact?.version ?? 0)) ingestionDenied("FACT_VERSION_CONFLICT");
  }
  const checked = await planBeliefs({ eventId: current.event.eventId, sequence: current.event.sequence, source: current.source, candidates, existing,
    ...(plan.candidateBindingVersion === 1 ? { candidateAttempt: args.attempt } : {}),
    resolve: async (_candidate, _existing, ordinal, binding) => {
      const entry = plan.entries[ordinal]; if (!entry) ingestionDenied("INVALID_BELIEF_PLAN");
      if (binding) {
        if (!entry.candidateBinding) ingestionDenied("INVALID_BELIEF_PLAN");
        return { candidateBinding: entry.candidateBinding, decision: entry.decision };
      }
      return entry.decision;
    } });
  if (canonicalModelJson(checked) !== args.planCanonical) ingestionDenied("FACT_VERSION_CONFLICT");
  // Exact source order defeats reversed model completion, not merely source wall-clock time.
  for (const entry of plan.entries) {
    const head = await ctx.db.query("runtimeBeliefHeads").withIndex("by_slot", q => q.eq("tenantId", current.event.tenantId).eq("memorySpaceId", current.event.memorySpaceId).eq("slotKey", entry.slotKey)).unique();
    if (head && head.sequence >= current.event.sequence && head.eventId !== current.event.eventId) ingestionDenied("BELIEF_ORDER_CONFLICT");
  }
  // Same-source decisions see the earlier virtual facts. Preserve their
  // history, then persist each ID once at its final version under the base CAS.
  const currentFacts = new Map(existing.map(fact => [fact.factId, fact]));
  const writes = new Map<string, DerivedFact>();
  const versionSteps = new Map<string, number>();
  const transitions = plan.entries.map(entry => {
    const before = entry.targetFactId ? currentFacts.get(entry.targetFactId) : undefined;
    const stagedSupersession = entry.decision.action === "SUPERSEDE" && before !== undefined && writes.has(before.factId);
    if (entry.decision.action === "SUPERSEDE" && before) {
      currentFacts.delete(before.factId);
      if (stagedSupersession) {
        writes.set(before.factId, { ...before, supersededBy: entry.next!.factId, version: before.version + 1, updatedAt: Date.now() });
        versionSteps.set(before.factId, versionSteps.get(before.factId)! + 1);
      }
    }
    if (entry.next) {
      const { factId } = entry.next;
      currentFacts.set(factId, entry.next);
      writes.set(factId, entry.next);
      versionSteps.set(factId, (versionSteps.get(factId) ?? 0) + 1);
    }
    return { entry, before, stagedSupersession };
  });
  const facts = [...writes.values()];
  const identity = { sourceId: current.source.lineage.sourceId, sourceEventId: current.source.lineage.sourceEventId,
    sourceRevision: current.source.lineage.sourceRevision, stage: "facts" as const, semanticPolicyVersion: BELIEF_POLICY_VERSION };
  const source = { sourceId: identity.sourceId, sourceEventId: identity.sourceEventId, sourceRevision: identity.sourceRevision };
  const receipt = await repository.commitDerived({ source, identity, facts, expectedFactVersions: plan.expectedVersions }, versionSteps);
  if (!receipt.created) ingestionDenied("INGESTION_CONFLICT");
  await writeBenchmarkAssertions(ctx, args.reference, current.event, current.source, facts);
  for (const { entry, before, stagedSupersession } of transitions) {
    const factId = entry.next?.factId ?? entry.targetFactId!;
    if (entry.decision.action === "SUPERSEDE" && !stagedSupersession) {
      const prior = await ctx.db.query("facts").withIndex("by_runtime_scope_factId", q => q.eq("tenantId", current.event.tenantId).eq("memorySpaceId", current.event.memorySpaceId).eq("factId", entry.targetFactId!)).unique();
      if (!prior || prior.version !== plan.expectedVersions[prior.factId]) ingestionDenied("FACT_VERSION_CONFLICT");
      await ctx.db.patch("facts", prior._id, { supersededBy: factId, version: prior.version + 1, updatedAt: Date.now() });
    }
    const head = await ctx.db.query("runtimeBeliefHeads").withIndex("by_slot", q => q.eq("tenantId", current.event.tenantId).eq("memorySpaceId", current.event.memorySpaceId).eq("slotKey", entry.slotKey)).unique();
    const headValue = { tenantId: current.event.tenantId, memorySpaceId: current.event.memorySpaceId, slotKey: entry.slotKey, factId,
      sequence: current.event.sequence, eventId: current.event.eventId, version: (head?.version ?? 0) + 1, updatedAt: Date.now() };
    if (head) await ctx.db.replace("runtimeBeliefHeads", head._id, headValue); else await ctx.db.insert("runtimeBeliefHeads", headValue);
    const historyId = `belief-history:${await semanticHash(canonicalModelJson([current.event.eventId, entry.ordinal, factId]))}`;
    await ctx.db.insert("runtimeBeliefHistory", { tenantId: current.event.tenantId, memorySpaceId: current.event.memorySpaceId, historyId,
      eventId: current.event.eventId, sequence: current.event.sequence, factId, action: entry.decision.action,
      ...(before ? { beforeCanonical: canonicalModelJson(before) } : {}), ...(entry.next ? { afterCanonical: canonicalModelJson(entry.next) } : {}),
      planCanonical: args.planCanonical, actorReference: args.reference, createdAt: Date.now() });
  }
  await ctx.db.insert("runtimeBeliefOutbox", { tenantId: current.event.tenantId, memorySpaceId: current.event.memorySpaceId,
    eventId: current.event.eventId, receiptId: receipt.receiptId, sequence: current.event.sequence, factIds: facts.map(f => f.factId), state: "pending", createdAt: Date.now() });
  const affectedSources = new Set([current.source.lineage.sourceId, ...plan.entries.flatMap(entry => {
    const old = entry.targetFactId ? existing.find(f => f.factId === entry.targetFactId) : undefined;
    return old ? [old.lineage.sourceId] : [];
  })]);
  for (const sourceId of affectedSources) await enqueueFactProjection(ctx, args.reference, sourceId);
  await finishBeliefStage(ctx, args, receipt.receiptId, args.planCanonical);
  return receipt;
}
export const commit = internalMutation({ args: { reference: runtimeAuthorityReference, eventId: v.string(), stage: ingestionStage,
  attempt: v.number(), leaseVersion: v.number(), planCanonical: v.string() }, handler: async (ctx, args) => await commitBeliefPlan(ctx, args) });

/** Recompute a refused CAS from confirmed extraction and the fresh native
 * read-set. No model call, stale write, or automatic paid decision is possible. */
export const replan = internalMutation({ args: { reference: runtimeAuthorityReference, eventId: v.string(), stage: ingestionStage,
  attempt: v.number(), leaseVersion: v.number(), planCanonical: v.string() }, handler: async (ctx, args) => {
  const current = await requireStageCommit(ctx, args);
  if (args.stage !== "facts" || !isFactExtractionEligible(current.source.lineage) || new TextEncoder().encode(args.planCanonical).length > 1_000_000) ingestionDenied("INVALID_INPUT");
  const prior = JSON.parse(args.planCanonical) as BeliefPlanV1;
  if (canonicalModelJson(prior) !== args.planCanonical || prior.version !== 1 || prior.eventId !== current.event.eventId
    || prior.sequence !== current.event.sequence || prior.sourceHash !== current.source.contentHash
    || current.stage.payloadCanonical !== args.planCanonical
    || prior.candidateBindingVersion !== undefined && prior.candidateBindingVersion !== 1) ingestionDenied("INVALID_BELIEF_PLAN");
  const extraction = await ctx.db.query("runtimeIngestionStages").withIndex("by_event_stage", q => q.eq("tenantId", current.event.tenantId)
    .eq("memorySpaceId", current.event.memorySpaceId).eq("eventId", current.event.eventId).eq("stage", "extract")).unique();
  if (!extraction || extraction.state !== "complete" || !extraction.payloadCanonical) ingestionDenied("INVALID_STATE");
  const candidates = JSON.parse(extraction.payloadCanonical) as AttributedFact[];
  const existing = await readIngestionBeliefs(new ConvexMemoryRepository(ctx, args.reference, "write", ctx.db), current.source, candidates);
  // No historical paid decision is rebound to a different read-set. Equal
  // assertions are deterministic NONE; other conflicts require disposition.
  const plan = await planBeliefs({ eventId: current.event.eventId, sequence: current.event.sequence, source: current.source, candidates, existing,
    ...(prior.candidateBindingVersion === 1 ? { candidateAttempt: args.attempt } : {}),
    resolve: async (candidate, matching, _ordinal, binding) => {
      const duplicate = identicalBelief(candidate, matching); if (duplicate) return binding ? { candidateBinding: binding, decision: duplicate } : duplicate;
      return ingestionDenied("REPLAN_REQUIRED");
    } });
  // The original native commit repeats every policy/lease/source/read-version
  // and order fence, with all effects in this same mutation snapshot.
  return await commitBeliefPlan(ctx, { ...args, planCanonical: canonicalModelJson(plan) });
} });
