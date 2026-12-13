/** Private, opt-in storage replay. Writes here never populate production recall. */
import { v } from "convex/values";
import { internalMutation, internalQuery } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import type { RuntimeAuthorityReference } from "../src/auth/verified";
import { runtimeAuthorityReference } from "./runtimeAuthSchema";
import { hasExternalEvidenceAncestry } from "./runtimeSourceDependencies";
import { ConvexMemoryRepository, isMemoryResourceDenied, memoryError } from "./runtimeMemoryRepository";
import { assertionDraft, assertionPredicate, assertionSubject } from "./runtimeFactAssertionSchema";
import type { AssertionDraft, AssertionSpan } from "./runtimeFactAssertionSchema";
import { assertedFields, assertionValueKey, familyKey, projectAssertion, spanMatchesSource, validAssertion, validateFamily } from "./lib/factAssertions";
import { canonicalModelJson } from "../src/domain/model-policy";
import { semanticHash } from "../src/domain/profile";
import type { SourceContent } from "../src/domain/contracts";

const assertionIdPattern = /^[a-f0-9]{64}$/;

function assertShadowEnabled(): void {
  if (process.env.CORTEX_FACT_ASSERTION_SHADOW !== "1") memoryError("FORBIDDEN", "Fact assertion shadow storage is disabled");
}
function ownerScope(repository: ConvexMemoryRepository) {
  return { tenantId: repository.scope.tenantId, memorySpaceId: repository.scope.memorySpaceId,
    ownerPrincipalId: repository.scope.principalId };
}
type OwnerScope = ReturnType<typeof ownerScope>;

function findHead(ctx: QueryCtx, scope: OwnerScope, assertionId: string) {
  return ctx.db.query("runtimeFactAssertionHeads").withIndex("by_assertion", q => q.eq("tenantId", scope.tenantId)
    .eq("memorySpaceId", scope.memorySpaceId).eq("ownerPrincipalId", scope.ownerPrincipalId).eq("assertionId", assertionId)).unique();
}
function findRevision(ctx: QueryCtx, scope: OwnerScope, assertionId: string, revision: number) {
  return ctx.db.query("runtimeFactAssertionVersions").withIndex("by_revision", q => q.eq("tenantId", scope.tenantId)
    .eq("memorySpaceId", scope.memorySpaceId).eq("ownerPrincipalId", scope.ownerPrincipalId)
    .eq("assertionId", assertionId).eq("revision", revision)).unique();
}

function assertionEvidenceReader(ctx: QueryCtx, repository: ConvexMemoryRepository) {
  const sources = new Map<string, Promise<SourceContent | null>>();
  async function readSource(sourceId: string): Promise<SourceContent | null> {
    try {
      const source = await repository.getSource(sourceId, "canViewFacts");
      if (!source || source.ownerPrincipalId !== repository.scope.principalId) return null;
      // Recheck the persisted dependency chain on reads as well as writes.
      if (await hasExternalEvidenceAncestry(ctx, source, source.lineage)) return null;
      return source;
    } catch (error) {
      if (!isMemoryResourceDenied(error)) throw error;
      // A lost support is different from revocation of the whole memory-space grant.
      await repository.recheckAuthority();
      return null;
    }
  }
  return async (span: AssertionSpan) => {
    let pending = sources.get(span.sourceId);
    if (!pending) {
      pending = readSource(span.sourceId);
      sources.set(span.sourceId, pending);
    }
    const source = await pending;
    return source !== null && await spanMatchesSource(span, source);
  };
}

async function currentEvidence(assertion: AssertionDraft, checkSpan: ReturnType<typeof assertionEvidenceReader>) {
  const active: AssertionDraft["evidence"] = [];
  for (const group of assertion.evidence) {
    const valid = await Promise.all(group.spans.map(checkSpan));
    if (valid.every(Boolean)) active.push(group);
  }
  return active;
}

function currentlyEffective(assertion: AssertionDraft, now: number): boolean {
  return (assertion.validFrom === undefined || assertion.validFrom <= now)
    && (assertion.validUntil === undefined || assertion.validUntil > now);
}
async function readableVersion(row: Doc<"runtimeFactAssertionVersions">, checkSpan: ReturnType<typeof assertionEvidenceReader>) {
  const evidence = await currentEvidence(row.assertion, checkSpan);
  const covered = new Set(evidence.map(group => group.field));
  // Removing a duration, status or reporting source can change the claim. Withhold the
  // whole version when a field loses its last complete support group.
  if (assertedFields(row.assertion).some(field => !covered.has(field))) return null;
  return { assertionId: row.assertionId, revision: row.revision, schemaVersion: row.schemaVersion, writeTime: row.writeTime,
    assertion: { ...row.assertion, evidence }, projection: projectAssertion(row.assertion) };
}

type AssertionBase = { kind: "create" } | { kind: "revise"; assertionId: string; expectedRevision: number };

export async function commitFactAssertion(ctx: MutationCtx, { reference, base, assertion }: {
  reference: RuntimeAuthorityReference; base: AssertionBase; assertion: AssertionDraft;
}) {
  assertShadowEnabled();
  const repository = new ConvexMemoryRepository(ctx, reference, "read");
  await repository.authority(undefined, "write");
  const scope = ownerScope(repository);
  if (!validAssertion(assertion)) memoryError("INVALID_ASSERTION", "Assertion needs valid supported fields");
  const key = familyKey(assertion.subject, assertion.predicate);
  const valueKey = assertionValueKey(assertion.value);
  const expected = base.kind === "revise" ? base.expectedRevision : 0;
  if (base.kind === "revise" && (!assertionIdPattern.test(base.assertionId) || !Number.isSafeInteger(expected)
    || expected < 1 || expected >= Number.MAX_SAFE_INTEGER)) memoryError("INVALID_ASSERTION", "Invalid assertion revision");
  const claimSpans = assertion.evidence.flatMap(group => group.field === "claim" ? group.spans : []);
  const assertionId = base.kind === "revise" ? base.assertionId : await semanticHash(canonicalModelJson([
    "fact-assertion-v1", scope, key, valueKey, claimSpans.map(span => canonicalModelJson(span)).sort()[0],
    assertion.factType === "event" ? assertion.eventTime ?? null : null,
  ]));
  const head = await findHead(ctx, scope, assertionId);
  const prior = head ? await findRevision(ctx, scope, assertionId, head.revision) : null;
  if (head && !prior) memoryError("INVALID_STATE", "Assertion head is missing its revision");
  const revision = expected + 1;
  const evidence = await currentEvidence(assertion, assertionEvidenceReader(ctx, repository));
  if (evidence.length !== assertion.evidence.length) memoryError("STALE_ASSERTION_EVIDENCE", "An assertion span is unavailable or no longer matches");
  if ((head?.revision ?? 0) !== expected) {
    const replay = head && revision <= head.revision ? await findRevision(ctx, scope, assertionId, revision) : null;
    if (replay && canonicalModelJson(replay.assertion) === canonicalModelJson(assertion)) return { assertionId, revision, created: false };
    const original = head && expected > 0 && expected < head.revision ? await findRevision(ctx, scope, assertionId, expected) : null;
    if (original && canonicalModelJson(original.assertion) === canonicalModelJson(assertion)) {
      return { assertionId, revision: expected, created: false };
    }
    memoryError("ASSERTION_VERSION_CONFLICT", "Assertion revision changed");
  }
  if (head && prior) {
    if (head.familyKey !== key || assertionValueKey(prior.assertion.value) !== valueKey
      || prior.assertion.factType !== assertion.factType) memoryError("INVALID_ASSERTION", "Revision must preserve the claim identity");
    const fields = new Set(assertedFields(assertion));
    if (assertedFields(prior.assertion).some(field => !fields.has(field))) {
      memoryError("INVALID_ASSERTION", "Revision must preserve existing qualifiers");
    }
    if (canonicalModelJson(prior.assertion) === canonicalModelJson(assertion)) {
      return { assertionId, revision: expected, created: false };
    }
  }
  await ctx.db.insert("runtimeFactAssertionVersions", { ...scope, assertionId, revision, assertion,
    schemaVersion: 1, writeTime: Date.now() });
  if (head) await ctx.db.patch(head._id, { revision });
  else await ctx.db.insert("runtimeFactAssertionHeads", { ...scope, assertionId, familyKey: key, revision });
  return { assertionId, revision, created: true };
}

export const commit = internalMutation({
  args: {
    reference: runtimeAuthorityReference,
    base: v.union(v.object({ kind: v.literal("create") }),
      v.object({ kind: v.literal("revise"), assertionId: v.string(), expectedRevision: v.number() })),
    assertion: assertionDraft,
  },
  handler: commitFactAssertion,
});

export const get = internalQuery({
  args: { reference: runtimeAuthorityReference, assertionId: v.string(), revision: v.optional(v.number()) },
  handler: async (ctx, { reference, assertionId, revision }) => {
    assertShadowEnabled();
    const repository = new ConvexMemoryRepository(ctx, reference, "read");
    await repository.recheckAuthority();
    if (!assertionIdPattern.test(assertionId)
      || revision !== undefined && (!Number.isSafeInteger(revision) || revision < 1)) memoryError("INVALID_ASSERTION", "Invalid assertion revision");
    const scope = ownerScope(repository);
    const head = await findHead(ctx, scope, assertionId);
    if (!head || (revision ?? head.revision) > head.revision) return null;
    const row = await findRevision(ctx, scope, assertionId, revision ?? head.revision);
    if (!row || revision === undefined && !currentlyEffective(row.assertion, Date.now())) return null;
    return await readableVersion(row, assertionEvidenceReader(ctx, repository));
  },
});

export const candidates = internalQuery({
  args: { reference: runtimeAuthorityReference, subject: assertionSubject, predicate: assertionPredicate, limit: v.number() },
  handler: async (ctx, { reference, subject, predicate, limit }) => {
    assertShadowEnabled();
    const repository = new ConvexMemoryRepository(ctx, reference, "read");
    await repository.recheckAuthority();
    if (!validateFamily(subject, predicate) || !Number.isSafeInteger(limit) || limit < 1 || limit > 100) {
      memoryError("INVALID_ASSERTION", "Invalid assertion candidate lookup");
    }
    const scope = ownerScope(repository);
    const rows = await ctx.db.query("runtimeFactAssertionHeads").withIndex("by_family", q => q.eq("tenantId", scope.tenantId)
      .eq("memorySpaceId", scope.memorySpaceId).eq("ownerPrincipalId", scope.ownerPrincipalId)
      .eq("familyKey", familyKey(subject, predicate))).take(limit + 1);
    const checkSpan = assertionEvidenceReader(ctx, repository);
    const now = Date.now();
    const items = [];
    for (const head of rows.slice(0, limit)) {
      const row = await findRevision(ctx, scope, head.assertionId, head.revision);
      if (!row) memoryError("INVALID_STATE", "Assertion head is missing its revision");
      if (!currentlyEffective(row.assertion, now)) continue;
      const member = await readableVersion(row, checkSpan);
      if (member) items.push(member);
    }
    return { items, complete: rows.length <= limit };
  },
});
