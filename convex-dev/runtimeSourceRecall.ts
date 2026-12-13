import type { QueryCtx } from "./_generated/server";
import type { DataModel, Doc } from "./_generated/dataModel";
import type { IndexRangeBuilder } from "convex/server";
import type { SourceLineage } from "../src/domain/contracts";
import { hasExternalEvidenceAncestry } from "./runtimeSourceDependencies";
import type { RecallItem } from "../src/types";
import { mergeSourceRecallWindows, renderSourceRecallTurns, sourceRecallBytes, SOURCE_RECALL_NEIGHBORS } from "../src/domain/source-first-recall";
import type { SourceRecallWitness, RecallSourceTurn } from "../src/domain/source-first-recall";
import { benchmarkScope } from "./runtimeBenchmarkAssertions";
import { readManagedSourceUniqueRow, readManagedTranscriptBridgeRows } from "./runtimeAuth";
import { captureRecallSource, isMemoryResourceDenied, memoryError } from "./runtimeMemoryRepository";
import type { ConvexMemoryRepository, MemoryDeliveryBindings } from "./runtimeMemoryRepository";

const MAX_CANDIDATE_BYTES = 70_000;
const MAX_NEIGHBOR_READS = 240;

export const SOURCE_PAGE_SIZE = 8;
type Bridge = Doc<"runtimeTranscriptMessages">;
const position = (row: Bridge) => ({ id: row._id, conversation: row.conversationId,
  order: row.order, step: row.stepOrder, sourceId: row.sourceId });

/** Only a native query may resolve a page. The action never supplies a turn,
 * its position, its permission, or its delivery binding. */
export async function readSourcePage(ctx: QueryCtx, repository: ConvexMemoryRepository, ids: string[], expand: boolean) {
  const { tenantId, memorySpaceId } = repository.scope;
  if (!ids.length || ids.length > SOURCE_PAGE_SIZE || new Set(ids).size !== ids.length)
    memoryError("INVALID_INPUT", "Invalid source page");
  const result = [];
  for (const sourceId of ids) {
    const source = await repository.getSource(sourceId, "canViewMemories").catch(async error => {
      if (!isMemoryResourceDenied(error)) throw error;
      await repository.recheckAuthority();
      return null;
    });
    // Windows represent original turns. Archived items and dependent copies
    // cannot inherit a conversation role when used as an anchor or neighbor.
    if (!source || source.lineage.role === "external"
      || await hasExternalEvidenceAncestry(ctx, source, source.lineage)) {
      result.push(null);
      continue;
    }
    const row = await readManagedSourceUniqueRow(ctx, tenantId, memorySpaceId, sourceId);
    const origin = row?.transcriptOrigin;
    const bridgeRows = origin ? await readManagedTranscriptBridgeRows(ctx, tenantId, memorySpaceId, origin.nativeMessageId) : [];
    const bridge = bridgeRows.length === 1 && bridgeRows[0]?.conversationId === origin?.conversationId ? bridgeRows[0] : undefined;
    if (origin && !bridge) { result.push(null); continue; }
    const turn: RecallSourceTurn = { id: sourceId, role: source.lineage.role, timestamp: source.createdAt,
      text: source.content, order: bridge?.order ?? 0, step: bridge?.stepOrder ?? 0 };
    const neighbors = expand && bridge ? (await adjacentTranscriptRows(ctx, bridge))
      .filter(other => other.approved && other.tombstonedAt === undefined).map(position) : [];
    result.push({ turn, bridge: bridge ? position(bridge) : null, source, neighbors });
  }
  await repository.recheckAuthority();
  return result;
}
type Loaded = Awaited<ReturnType<typeof readSourcePage>>[number];
type ReadPage = (ids: string[], expand: boolean) => Promise<Loaded[]>;

export async function sourceRecallWindows(ctx: QueryCtx, repository: ConvexMemoryRepository, items: readonly RecallItem[],
  lineages: ReadonlyMap<string, SourceLineage>, bindings: MemoryDeliveryBindings) {
  const { tenantId, memorySpaceId } = repository.scope;
  return assembleSourceWindows(items, lineages, bindings, benchmarkScope(tenantId, memorySpaceId),
    (ids, expand) => readSourcePage(ctx, repository, ids, expand), 1);
}

/** Page reads can finish in any order. Admission and merging always follow
 * the original ranked slate and share one byte budget and one neighbor cap. */
export async function assembleSourceWindows(items: readonly RecallItem[], lineages: ReadonlyMap<string, SourceLineage>,
  bindings: MemoryDeliveryBindings, trace: boolean, read: ReadPage, concurrency = 6) {
  let unresolved = 0, bounded = false, remainingBytes = MAX_CANDIDATE_BYTES, neighborReads = MAX_NEIGHBOR_READS;
  const cache = new Map<string, Loaded>();
  const candidateIds = new Set<string>();
  const witness: SourceRecallWitness | undefined = trace ? { hits: [], expanded: [], merged: [] } : undefined;
  async function fetchTurns(ids: string[], expand: boolean) {
    const stride = SOURCE_PAGE_SIZE * concurrency;
    for (let start = 0; start < ids.length; start += stride) {
      const pages: Promise<void>[] = [];
      for (let i = start; i < Math.min(start + stride, ids.length); i += SOURCE_PAGE_SIZE) {
        const page = ids.slice(i, i + SOURCE_PAGE_SIZE);
        pages.push(read(page, expand).then(rows => {
          if (rows.length !== page.length) memoryError("INVALID_STATE", "Incomplete source page");
          for (const [j, id] of page.entries()) {
            const row = rows[j];
            if (row === undefined || (row && (row.turn.id !== id || row.source.lineage.sourceId !== id)))
              memoryError("STALE_SOURCE", "Source page identity changed");
            cache.set(id, row);
          }
        }));
      }
      await Promise.all(pages);
    }
  }
  const ids = new Set<string>();
  for (const item of items) {
    const lineage = lineages.get(`${item.type}:${item.id}`);
    if (lineage) ids.add(lineage.sourceId);
  }
  await fetchTurns([...ids], true);

  function admit(loaded: NonNullable<Loaded>) {
    if (candidateIds.has(loaded.turn.id)) return true;
    const bytes = sourceRecallBytes(renderSourceRecallTurns([loaded.turn])) + 2;
    if (bytes > remainingBytes) { bounded = true; return false; }
    remainingBytes -= bytes;
    candidateIds.add(loaded.turn.id);
    return true;
  }

  const anchors = [];
  for (const [index, item] of items.entries()) {
    const hit: SourceRecallWitness["hits"][number] = { rank: index + 1, kind: item.type, id: item.id };
    witness?.hits.push(hit);
    const lineage = lineages.get(`${item.type}:${item.id}`);
    const anchor = lineage && cache.get(lineage.sourceId);
    if (!anchor || anchor.source.lineage.sourceEventId !== lineage?.sourceEventId
      || anchor.source.lineage.sourceRevision !== lineage.sourceRevision) { unresolved++; continue; }
    if (admit(anchor)) {
      hit.anchor = anchor.turn.id;
      anchors.push({ anchor, score: item.score });
    }
  }

  // Reserve the same unique neighbor prefix as the serial walk. An absent
  // or inaccessible turn still debits the work budget exactly once.
  const neighbors = new Set<string>();
  if (remainingBytes > 0) for (const { anchor } of anchors) {
    for (const row of anchor.neighbors) {
      if (!ids.has(row.sourceId) && neighbors.size < MAX_NEIGHBOR_READS) neighbors.add(row.sourceId);
    }
  }
  await fetchTurns([...neighbors], false);
  const seen = new Set(ids);
  const windows = [];
  const expanded = new Set<string>();
  for (const { anchor, score } of anchors) {
    if (expanded.has(anchor.turn.id)) continue;
    const turns = [anchor.turn];
    if (anchor.bridge && neighborReads > 0 && remainingBytes > 0) {
      for (const row of anchor.neighbors) {
        if (!seen.has(row.sourceId) && neighborReads-- <= 0) { bounded = true; break; }
        seen.add(row.sourceId);
        const adjacent = cache.get(row.sourceId);
        if (adjacent?.bridge?.id === row.id && adjacent.bridge.conversation === row.conversation
          && adjacent.bridge.order === row.order && adjacent.bridge.step === row.step && admit(adjacent)) turns.push(adjacent.turn);
      }
    } else if (anchor.bridge) bounded = true;
    expanded.add(anchor.turn.id);
    windows.push({ anchor: anchor.turn.id, score, turns });
    witness?.expanded.push({ anchor: anchor.turn.id, turns: turns.map(turn => turn.id) });
  }
  const candidates = mergeSourceRecallWindows(windows);
  if (bindings.version !== 2) bindings.version = 2;
  // Every surfaced turn (including trace-only witnesses) is checked in the
  // same independent final mutation as the original ranked source bindings.
  const exposed = witness ? candidateIds : new Set(candidates.flatMap(c => c.sourceWindow.turns.map(t => t.id)));
  for (const id of exposed) captureRecallSource(bindings, cache.get(id)!.source, "canViewMemories");
  if (witness) witness.merged = candidates.map(item => ({
    anchors: item.sourceWindow.anchors, turns: item.sourceWindow.turns.map(turn => turn.id),
  }));
  return { candidates, sourceRecall: { hits: items.length, unresolved, bounded, ...(witness ? { witness } : {}) } };
}

async function adjacentTranscriptRows(ctx: QueryCtx, anchor: Doc<"runtimeTranscriptMessages">) {
  // The same-order steps may contain several tool/assistant turns. Consume
  // those first, then top up from earlier/later message orders.
  const range = (q: IndexRangeBuilder<Doc<"runtimeTranscriptMessages">, DataModel["runtimeTranscriptMessages"]["indexes"]["by_conversation_position"]>) =>
    q.eq("tenantId", anchor.tenantId).eq("memorySpaceId", anchor.memorySpaceId).eq("conversationId", anchor.conversationId);
  const query = () => ctx.db.query("runtimeTranscriptMessages");
  const n = SOURCE_RECALL_NEIGHBORS;
  const [priorSteps, nextSteps] = await Promise.all([
    query().withIndex("by_conversation_position", q => range(q).eq("order", anchor.order).lt("stepOrder", anchor.stepOrder)).order("desc").take(n),
    query().withIndex("by_conversation_position", q => range(q).eq("order", anchor.order).gt("stepOrder", anchor.stepOrder)).take(n),
  ]);
  const [priorOrders, nextOrders] = await Promise.all([
    priorSteps.length === n ? [] : query().withIndex("by_conversation_position", q => range(q).lt("order", anchor.order)).order("desc").take(n - priorSteps.length),
    nextSteps.length === n ? [] : query().withIndex("by_conversation_position", q => range(q).gt("order", anchor.order)).take(n - nextSteps.length),
  ]);
  return [...priorSteps, ...priorOrders, ...nextSteps, ...nextOrders];
}
