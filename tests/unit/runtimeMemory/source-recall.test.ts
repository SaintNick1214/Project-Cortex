import { describe, expect, it, jest } from "@jest/globals";
import type { Id } from "../../../convex-dev/_generated/dataModel";
import { packSourceRecall, sourceRecallBytes } from "../../../src/domain/source-first-recall";
import { getFunctionName } from "convex/server";
import type { MemoryModel, SourceLineage } from "../../../src/domain/contracts";
import { canonicalModelJson } from "../../../src/domain/model-policy";
import { DEFAULT_EMBEDDING_PROFILE as profile } from "../../../src/domain/profile";
const { installIngestionMockRoot, currentMockRootSelection, ledger } = await import("../runtimeTranscript/fixture");
const { assembleSourceWindows, readSourcePage } = await import("../../../convex-dev/runtimeSourceRecall");
const { ConvexMemoryRepository } = await import("../../../convex-dev/runtimeMemoryRepository");
const { finishPublicRecall, interleaveSourceSeeds, readRecallMatchesHandler } = await import("../../../convex-dev/runtimeMemoryQuery");
const { createActionMemoryRepository, memoryScope } = await import("../../../convex-dev/runtimeMemoryRepository");
const { publicRecallBudgetRequest, rememberMemory } = await import("../../../convex-dev/runtimeMemoryServices");
const { memoryFixture, registeredHandler } = await import("./fixture");

const embedding = Array.from({ length: profile.dimensions }, (_, index) => index ? 0 : 1);
const model: MemoryModel = {
  extract: async () => ({ facts: [{ fact: "Workshop planned", factType: "event", subject: "User", predicate: "planned",
    object: "workshop", confidence: 0.91, tags: [], entities: [], relations: [] }] }),
  resolve: async () => { throw Error("UNEXPECTED_RESOLVE"); },
  embed: async request => ({ profile: request.profile, vectors: request.texts.map(() => embedding) }),
};

async function fixture() {
  installIngestionMockRoot();
  const f = memoryFixture();
  await registeredHandler(ledger.installDeploymentPolicy)(f.ctx, currentMockRootSelection());
  const clock = { now: () => 1000 };
  const writer = createActionMemoryRepository(f.actionCtx, f.reference, "write");
  const scope = memoryScope(f.reference);
  const tenant = { tenantId: scope.tenantId, memorySpaceId: scope.memorySpaceId, ownerPrincipalId: scope.principalId };
  const conversation = { ...tenant, conversationId: "conversation", epoch: 1, participants: [scope.principalId] };
  f.db.seed("runtimeConversations", conversation);
  f.db.seed("runtimeConversations", { ...conversation, conversationId: "second" });
  const texts = ["I booked the April 4 workshop.", "The venue moved it to April 11.", "I attended the April 11 workshop.",
    "This turn requires approval.", "I attended the April 11 workshop."];
  for (const [index, text] of texts.entries()) {
    const id = `turn-${index}`;
    const lineage: SourceLineage = { sourceId: id, sourceEventId: id, sourceRevision: 1, role: "user", trust: "user_assertion" };
    if ([0, 4].includes(index)) await rememberMemory({ repository: writer, model, clock }, { text, lineage });
    const source = f.db.table("runtimeMemorySources").find(row => (row.lineage as SourceLineage).sourceId === id)
      ?? f.db.seed("runtimeMemorySources", { ...tenant, lineage, content: text, contentHash: `hash-${id}`, createdAt: 1000 + index });
    const conversationId = index === 4 ? "second" : "conversation";
    source.transcriptOrigin = { conversationId, conversationEpoch: 1, nativeMessageId: `native-${id}` };
    f.db.seed("runtimeTranscriptMessages", { ...tenant, conversationId, nativeMessageId: `native-${id}`,
      order: index < 2 ? 1 : index, stepOrder: index === 1 ? 1 : 0, sourceId: id, sourceEventId: id, revision: 1,
      role: "user", approved: index !== 3, sourceContentHash: source.contentHash });
  }
  // The first indexed anchor is available only through its extracted fact.
  f.db.rows.set("runtimeMemoryVectors", f.db.table("runtimeMemoryVectors").filter(row => row.sourceId !== "turn-0"));
  const input = { text: "When was the workshop?", requestId: "test-recall", limit: 10 };
  const budget = await registeredHandler<unknown, { runBudgetId: string }>(ledger.ensureBudget)(f.ctx, {
    reference: f.reference, operationKey: "embedding.query", requestId: input.requestId,
    requestCanonical: canonicalModelJson(publicRecallBudgetRequest(input.text, input.limit)),
  });
  const args = { reference: f.reference, runBudgetId: budget.runBudgetId, profile, input };
  return { ...f, args, clock, embedded: { profile, vectors: [embedding] } };
}

describe("managed source-first recall", () => {
  it("expands exact fact links before packing, retains separate occurrences, and excludes restricted neighbors", async () => {
    const f = await fixture();
    const stock = await finishPublicRecall(f.actionCtx, f.args, f.embedded, f.clock);
    const source = await finishPublicRecall(f.actionCtx, { ...f.args, input: { ...f.args.input, sourceFirst: true } }, f.embedded, f.clock);
    expect(stock.context).toContain("Workshop planned");
    expect(stock.context).not.toContain("venue moved");
    expect(source.context).not.toContain("Workshop planned");
    expect(source.context).not.toContain("requires approval");
    expect(source.context).toContain("venue moved");
    expect(source.items.map(item => "sourceWindow" in item ? item.sourceWindow.turns.map(turn => turn.id) : []))
      .toEqual(expect.arrayContaining([["turn-0", "turn-1", "turn-2"], ["turn-4"]]));
    expect(source.context.match(/I attended the April 11 workshop\./g)).toHaveLength(2);
    expect(f.searches).toHaveLength(2);
    expect(f.searches[0]).toEqual(f.searches[1]);
  });

  it("expands source windows after paged hydration and rechecks them at delivery", async () => {
    const f = await fixture();
    const writer = createActionMemoryRepository(f.actionCtx, f.reference, "write");
    for (let index = 0; index < 8; index++) {
      const id = "unrelated-" + index;
      const lineage: SourceLineage = { sourceId: id, sourceEventId: id, sourceRevision: 1, role: "user", trust: "user_assertion" };
      await rememberMemory({ repository: writer, model: { ...model, extract: async () => ({ facts: [] }) },
        clock: f.clock }, { text: "Unrelated retained vector " + index, lineage });
    }
    const scope = memoryScope(f.reference);
    const tenant = { tenantId: scope.tenantId, memorySpaceId: scope.memorySpaceId, ownerPrincipalId: scope.principalId };
    const neighbor = "turn-5";
    const lineage: SourceLineage = { sourceId: neighbor, sourceEventId: neighbor, sourceRevision: 1,
      role: "user", trust: "user_assertion" };
    f.db.seed("runtimeMemorySources", { ...tenant, lineage, content: "The workshop ran past noon.",
      contentHash: "hash-turn-5", createdAt: 1005, transcriptOrigin: { conversationId: "second", conversationEpoch: 1, nativeMessageId: "native-turn-5" } });
    f.db.seed("runtimeTranscriptMessages", { ...tenant, conversationId: "second", nativeMessageId: "native-turn-5",
      order: 5, stepOrder: 0, sourceId: neighbor, sourceEventId: neighbor, revision: 1,
      role: "user", approved: true, sourceContentHash: "hash-turn-5" });
    const anchor = f.db.table("runtimeMemoryVectors").find(row => row.sourceId === "turn-4")!._id;
    const calls: string[] = [];
    const ctx = { ...f.actionCtx,
      vectorSearch: (async (...args: Parameters<typeof f.actionCtx.vectorSearch>) =>
        (await f.actionCtx.vectorSearch(...args)).map(hit => ({ ...hit, _score: hit._id === anchor ? 0.95 : 0.25 }))) as typeof f.actionCtx.vectorSearch,
      runQuery: (async (ref, args) => {
      const name = getFunctionName(ref);
      calls.push(name);
      const result = await f.actionCtx.runQuery(ref, args);
      if (name === "runtimeMemoryQuery:rankReadPhases") {
        expect(result).not.toHaveProperty("sourceFirst");
      }
      if (name === "runtimeMemoryQuery:readRecallSourcePage" && !(args as {expand:boolean}).expand) {
        const page = result as Awaited<ReturnType<typeof readSourcePage>>;
        if (page.some(row => row?.turn.id === neighbor))
          f.db.table("runtimeTranscriptMessages").find(row => row.sourceId === neighbor)!.approved = false;
      }
      return result;
    }) as typeof f.actionCtx.runQuery };
    const input = { ...f.args.input, sourceFirst: true as const, memory: { effort: "normal" as const } };
    await expect(finishPublicRecall(ctx, { ...f.args, input }, f.embedded, { now: Date.now }))
      .rejects.toMatchObject({ data: { code: "FORBIDDEN" } });
    expect(calls.filter(name => name === "runtimeMemoryQuery:readVectorPage")).toHaveLength(2);
    expect(calls).toContain("runtimeMemoryQuery:rankReadPhases");
    expect(calls.filter(name => name === "runtimeMemoryQuery:readRecallSourcePage").length).toBeGreaterThanOrEqual(2);
  });

  it("retains direct vector hits below a flat fact score and both channels' rank order", () => {
    const seed=(id:string,sourceId:string,score:number) => ({
      key:id, lineage:{sourceId,sourceEventId:sourceId,sourceRevision:1,role:"user" as const,trust:"user_assertion" as const},
      item:{id,type:"memory" as const,source:"vector" as const,score,content:id}
    });
    const vectors=[seed("v1","a",0.41),seed("v2","a",0.4),seed("v3","b",0.33),seed("irrelevant","f",0)];
    const facts=[seed("f1","c",0.7),seed("f2","d",0.7),seed("f3","b",0.7),seed("f4","e",0.7)];
    const ranked=interleaveSourceSeeds(vectors,facts);
    expect(ranked.map(r=>r.key)).toEqual(["v1","f1","f2","v3","f4","v2","f3"]);
    expect(ranked.every((r,i)=>i===0||r.item.score<ranked[i-1]!.item.score)).toBe(true);
    expect(vectors[0]!.item.score).toBe(0.41);
    expect(interleaveSourceSeeds([],facts).map(r=>r.key)).toEqual(facts.map(r=>r.key));
    expect(interleaveSourceSeeds(vectors,[]).map(r=>r.key)).toEqual(["v1","v3","v2"]);
  });

  it("assembles 100 ranked hits in global order, even with out-of-order page responses", async () => {
    const rows = Array.from({length: 300}, (_, i) => {
      const id = "turn-" + i;
      const lineage: SourceLineage = { sourceId:id,sourceEventId:id,sourceRevision:1,role:"user",trust:"user_assertion" };
      const turn = { id,role:"user" as const,timestamp:1000+i,order:i,step:0,text:"turn " + i };
      const source = { lineage, content:turn.text, ownerPrincipalId:"owner", contentHash:"hash-" + i };
      const bridge = { id:"bridge-" + i, conversation:"s", sourceId:id, order:i, step:0 };
      return { turn, source, bridge };
    });
    const hits = rows.filter((_, i) => i % 3 === 1).reverse();
    const items = hits.map(({turn}, i) => ({id:turn.id,type:"memory" as const,content:turn.text,score:1-i/101,source:"vector" as const}));
    const lineages = new Map(hits.map(r => ["memory:"+r.turn.id,r.source.lineage]));
    const requested: string[] = [];
    const bindings = { sources:[], facts:[], vectors:[] };
    const result = await assembleSourceWindows(items,lineages,bindings,true,async (ids,expand) => {
      expect(ids.length).toBeLessThanOrEqual(8);
      requested.push(...ids);
      if (ids[0] === hits[0]!.turn.id) await new Promise(resolve => setTimeout(resolve, 8));
      return ids.map(id => {
        const i = Number(id.slice(5)), row = rows[i]!;
        const neighbors = expand ? rows.slice(Math.max(0,i-3),i+4).filter(r => r!==row).map(r => r.bridge) : [];
        return {...row,neighbors};
      }) as Awaited<ReturnType<typeof readSourcePage>>;
    });
    expect(result.sourceRecall.witness!.hits.map(hit => hit.anchor)).toEqual(hits.map(h => h.turn.id));
    expect(result.sourceRecall.witness!.expanded[3]!.turns).toHaveLength(7);
    expect(result.sourceRecall.unresolved).toBe(0);
    expect(result.sourceRecall.bounded).toBe(false);
    expect(requested).toHaveLength(300);
    expect(new Set(requested).size).toBe(300);
    expect(bindings.sources).toHaveLength(300);
    const windows = result.candidates.map(item => item.sourceWindow);
    expect(windows[0]!.anchors[0]).toBe(hits[0]!.turn.id);
    expect(windows.flatMap(w => w.anchors)).toHaveLength(100);
    expect(windows.flatMap(w => w.turns)).toHaveLength(300);
    expect(windows.every(w => w.turns.length <= 14)).toBe(true);
  });

  async function wideRecallFixture(kind: "mixed" | "tools" | "disjoint") {
    installIngestionMockRoot();
    const f = memoryFixture();
    await registeredHandler(ledger.installDeploymentPolicy)(f.ctx, currentMockRootSelection());
    const repository = createActionMemoryRepository(f.actionCtx, f.reference, "write");
    const { tenantId, memorySpaceId, principalId } = memoryScope(f.reference);
    const owner = { tenantId, memorySpaceId, ownerPrincipalId: principalId };
    const clock = { now: () => 1000 };
    // One vector anchor per conversation. Four turns per conversation fill the
    // 240-neighbor budget. Tool sources also need a current operation check.
    for (let n = 0; n < (kind === "disjoint" ? 200 : 100); n++) {
      const conversationId = "visit-" + n;
      f.db.seed("runtimeConversations", { ...owner, conversationId, epoch: 1, participants: [principalId] });
      for (let k = 0; k < 4; k++) {
        const id = conversationId + "-" + k, text = "Planned visit " + n + " step " + k;
        const ref = { sourceId: id, sourceEventId: id, sourceRevision: 1 };
        const role = kind === "mixed" ? (n + k) % 3 : 2;
        const lineage: SourceLineage = role === 0 ? { ...ref, role: "user", trust: "user_assertion" }
          : role === 1 ? { ...ref, role: "assistant", trust: "assistant_claim" }
            : { ...ref, role: "tool", trust: "verified_tool_evidence", operationId: id };
        if (k === 1) await rememberMemory({ repository, clock, model: { ...model, extract: async () => ({
          facts: (kind === "disjoint" ? n >= 100 : n < (kind === "tools" ? 22 : 90)) ? [{ fact: "Planned visit " + n, factType: "event", subject: "Planner " + n, predicate: "planned",
            object: "visit " + n, confidence: 0.91, tags: [], entities: [], relations: [] }] : [],
        }) } }, { text, lineage });
        const source = f.db.table("runtimeMemorySources").find(row => (row.lineage as SourceLineage).sourceId === id)
          ?? f.db.seed("runtimeMemorySources", { ...owner, lineage, content: text, contentHash: "hash-" + id, createdAt: 1000 });
        source.transcriptOrigin = { conversationId, conversationEpoch: 1, nativeMessageId: "native-" + id };
        f.db.seed("runtimeTranscriptMessages", { ...owner, conversationId, nativeMessageId: "native-" + id,
          order: k + 1, stepOrder: 0, sourceId: id, sourceEventId: id, revision: 1, role: lineage.role, approved: true,
          sourceContentHash: source.contentHash });
      }
    }
    // Use an exact token in the disjoint case. The fake search index does not stem words or strip punctuation.
    const input = { text: kind === "disjoint" ? "Planned visit" : "Which visits were planned?", requestId: "visit-recall", limit: 100, sourceFirst: true as const,
      memory: { effort: "max" as const, maxEntries: 100 } };
    const budget = await registeredHandler<unknown, { runBudgetId: string }>(ledger.ensureBudget)(f.ctx, {
      reference: f.reference, operationKey: "embedding.query", requestId: input.requestId,
      requestCanonical: canonicalModelJson(publicRecallBudgetRequest(input.text, input.limit, input.memory, true)),
    });
    const args = { reference: f.reference, runBudgetId: budget.runBudgetId, profile, input };
    const hits = f.db.table("runtimeMemoryVectors").slice(0, 100).map(row => ({ id: row._id as Id<"runtimeMemoryVectors">, score: 0.9 }));
    expect(hits).toHaveLength(100);
    return { f, args, hits, tenantId, memorySpaceId };
  }

  it.each(["mixed", "tools"] as const)("keeps %s source windows within the conservative single-query read budget", async kind => {
    const { f, args, hits, tenantId, memorySpaceId } = await wideRecallFixture(kind);
    expect(f.db.table("facts")).toHaveLength(kind === "tools" ? 22 : 60);
    for (const archived of [false, true]) {
      if (archived) f.db.seed("runtimeSourceDependencies", { tenantId, memorySpaceId, identity: "edge", targetKind: "source",
        targetId: "visit-0-2", targetRevision: 1, upstreamSourceId: "archive", upstreamRevision: 1, createdAt: 1,
        witness: { sourceId: "archive", sourceEventId: "archive", sourceRevision: 1, contentHash: "archive-hash" } });
      const queries = jest.spyOn(f.db, "query"), gets = jest.spyOn(f.db, "get");
      try {
        const read = await readRecallMatchesHandler(f.ctx, { ...args, hits });
        if (!("sourceFirst" in read)) throw new Error("Missing source windows");
        const turns = read.sourceFirst.candidates.flatMap(item => item.sourceWindow.turns.map(turn => turn.id));
        expect(read.sourceFirst.candidates).toHaveLength(100);
        expect(turns).toHaveLength(archived ? 339 : 340);
        expect(turns.includes("visit-0-2")).toBe(!archived);
        // Count method calls conservatively. The native transaction may reuse ranges.
        expect(queries.mock.calls.length + gets.mock.calls.length).toBeLessThanOrEqual(4096);
      } finally { queries.mockRestore(); gets.mockRestore(); }
    }
  }, 30000);

  it("pages disjoint fact and vector matches before ranking and expanding the 240 neighbors", async () => {
    const { f, args, hits } = await wideRecallFixture("disjoint");
    const vectors = f.db.table("runtimeMemoryVectors").slice(0, 100);
    const facts = f.db.table("facts");
    expect(facts).toHaveLength(100);
    expect(facts.every(fact => !vectors.some(v => v.sourceId === (fact.lineage as SourceLineage).sourceId))).toBe(true);
    // The in-memory oracle can read all rows in one query. A native backend
    // reaches its 4,096-range limit during neighbor expansion on this input.
    const whole = await readRecallMatchesHandler(f.ctx, { ...args, hits });
    if (!("sourceFirst" in whole)) throw new Error("Missing source windows");
    const requests: string[] = [], sizes: number[] = [];
    const action = { ...f.actionCtx, runQuery: (async (ref, input) => {
      const name = getFunctionName(ref);
      requests.push(name);
      const page = input as { hits?: unknown[]; pins?: unknown[]; ids?: string[] };
      const rows = page.hits ?? page.pins ?? page.ids;
      if (rows) sizes.push(rows.length);
      return f.actionCtx.runQuery(ref, input);
    }) as typeof f.actionCtx.runQuery };
    const result = await finishPublicRecall(action, args, { profile, vectors: [embedding] });
    expect(requests).not.toContain("runtimeMemoryQuery:readMatches");
    expect(requests.filter(name => name === "runtimeMemoryQuery:readVectorPage")).toHaveLength(13);
    expect(requests.filter(name => name === "runtimeMemoryQuery:readFactPage")).toHaveLength(13);
    expect(requests.filter(name => name === "runtimeMemoryQuery:rankReadPhases")).toHaveLength(1);
    expect(requests.filter(name => name === "runtimeMemoryQuery:readRecallSourcePage")).toHaveLength(43);
    expect(Math.max(...sizes)).toBeLessThanOrEqual(8);
    expect(result.items).toEqual(whole.sourceFirst.candidates);
    expect(result.items).toHaveLength(100);
    expect(result.items.flatMap(item => "sourceWindow" in item ? item.sourceWindow.turns : [])).toHaveLength(340);
  }, 30000);

  it("rejects oversized and repeated source page requests before looking up sources", async () => {
    const f = await fixture();
    const repository = new ConvexMemoryRepository(f.ctx, f.reference, "read");
    for (const ids of [[], ["turn-0","turn-0"], Array.from({length:9},(_,i) => "turn-"+i)]) {
      await expect(readSourcePage(f.ctx,repository,ids,true)).rejects.toMatchObject({data:{code:"INVALID_INPUT"}});
    }
  });

  it("checks an expanded neighbor again at final delivery", async () => {
    const f = await fixture();
    let invalidated = false;
    const ctx = { ...f.actionCtx, runQuery: (async (ref, args) => {
      const result = await f.actionCtx.runQuery(ref, args);
      if (getFunctionName(ref) === "runtimeMemoryQuery:readMatches") {
        f.db.table("runtimeTranscriptMessages").find(row => row.sourceId === "turn-1")!.approved = false;
        invalidated = true;
      }
      return result;
    }) as typeof f.actionCtx.runQuery };
    await expect(finishPublicRecall(ctx, { ...f.args, input: { ...f.args.input, sourceFirst: true } }, f.embedded, f.clock))
      .rejects.toMatchObject({ data: { code: "FORBIDDEN" } });
    expect(invalidated).toBe(true);
  });
});

describe("source window packing under a byte budget", () => {
  it("admits anchors by rank and renders retained messages in transcript order", () => {
    const turns = ["a", "b"].map((id, order) => ({
      id, order, step: 0, role: "user" as const, text: "\u00e9".repeat(90),
      timestamp: Date.parse("2024-01-02T02:30:00.123+02:00"),
    }));
    const window = { id: "b", content: "", sourceWindow: { anchors: ["b", "a"], turns } };
    const tight = packSourceRecall([window], 300);
    expect(tight.items[0]!.sourceWindow.turns.map(turn => turn.id)).toEqual(["b"]);
    expect(tight.context).toContain("2024-01-02T00:30:00.123Z");
    expect(sourceRecallBytes(tight.context)).toBeLessThanOrEqual(300);
    const full = packSourceRecall([window], 1000);
    expect(full.items[0]!.sourceWindow.anchors).toEqual(["b", "a"]);
    expect(full.items[0]!.sourceWindow.turns.map(turn => turn.id)).toEqual(["a", "b"]);
    expect(window.sourceWindow.turns).toHaveLength(2);
  });
});
