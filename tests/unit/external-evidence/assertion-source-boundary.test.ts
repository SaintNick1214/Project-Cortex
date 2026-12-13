import { afterEach, beforeEach, describe, expect, jest, test } from "@jest/globals";
import type { SourceContent } from "../../../src/domain/contracts";
import type { RuntimeExternalIngestResult } from "../../../src/client-runtime/external";
import type { AssertionDraft } from "../../../convex-dev/runtimeFactAssertionSchema";
import { issueAssertionSpan } from "../../../convex-dev/lib/factAssertions";
import { prepareSourceContent } from "../../../src/domain/sources";
import { ingestionFixture, installIngestionMockRoot } from "../runtimeIngestion/fixture";

const sources = await import("../../../convex-dev/runtimeExternalSources");
const assertions = await import("../../../convex-dev/runtimeFactAssertions");
const { readSourcePage } = await import("../../../convex-dev/runtimeSourceRecall");
const { ConvexMemoryRepository, memoryScope } = await import("../../../convex-dev/runtimeMemoryRepository");
const { serverToolSourceLineage } = await import("../../../convex-dev/runtimeAgentTools");

const text = "I play the viola.";
const original = process.env.CORTEX_FACT_ASSERTION_SHADOW;
beforeEach(() => { installIngestionMockRoot(); process.env.CORTEX_FACT_ASSERTION_SHADOW = "1"; });
afterEach(() => {
  if (original === undefined) delete process.env.CORTEX_FACT_ASSERTION_SHADOW;
  else process.env.CORTEX_FACT_ASSERTION_SHADOW = original;
  jest.restoreAllMocks();
});

async function setup() {
  const f = await ingestionFixture();
  const { receipt } = await f.call<RuntimeExternalIngestResult>(sources.ingest, {
    requestId: "archive-request", input: {
      provider: "archive", externalSourceId: "entry", externalEventId: "capture", externalRevision: 1,
      originalText: text, author: { id: "a-third-party" }, observedAt: 12, provenance: {},
      attribution: "unverified_external", extraction: "none",
    },
  });
  const writer = new ConvexMemoryRepository(f.ctx, f.reference, "write", f.ctx.db);
  const reader = new ConvexMemoryRepository(f.ctx, f.reference, "read");
  const external = (await writer.getSource(receipt.reference.sourceId))!;
  const scope = memoryScope(f.reference);
  const tool = async (id: string, parent?: SourceContent) => {
    const { source } = await prepareSourceContent(scope, serverToolSourceLineage(scope, id), text, { now: () => 42 });
    const witnesses = parent ? [{ sourceId: parent.lineage.sourceId, sourceEventId: parent.lineage.sourceEventId,
      sourceRevision: parent.lineage.sourceRevision, contentHash: parent.contentHash }] : [];
    return (await writer.putSource({ ...source, contextSourceWitnesses: witnesses })).source;
  };
  const derived = await tool("derived", external);
  const descendant = await tool("descendant", derived);
  return { f, reader, external, derived, descendant, independent: await tool("independent"),
    authored: await f.source(text, "authored") };
}
async function draft(source: SourceContent): Promise<AssertionDraft> {
  return { subject: { kind: "owner" }, predicate: "plays", value: { kind: "text", text: "viola" },
    factType: "observation", evidence: [{ field: "claim", spans: [await issueAssertionSpan(source, 0, text.length)] }] };
}

describe("external archives and v0.50 source boundaries", () => {
  test.each(["external", "derived", "descendant"] as const)("%s cannot support a typed owner assertion", async kind => {
    const data = await setup(), { f } = data;
    await expect(f.call(assertions.commit, { reference: f.reference, base: { kind: "create" },
      assertion: await draft(data[kind]) })).rejects.toMatchObject({ data: { code: "STALE_ASSERTION_EVIDENCE" } });
    expect(f.db.table("runtimeFactAssertionVersions")).toEqual([]);
    expect(f.db.table("runtimeFactAssertionHeads")).toEqual([]);
  });

  test.each(["authored", "independent"] as const)("%s retains its own evidence even when bytes match", async kind => {
    const data = await setup(), { f } = data;
    const assertion = await draft(data[kind]);
    const { assertionId } = await f.call<{ assertionId: string }>(assertions.commit,
      { reference: f.reference, base: { kind: "create" }, assertion });
    expect(await f.call(assertions.get, { reference: f.reference, assertionId })).toMatchObject({ assertion });
    const row = f.db.table("runtimeFactAssertionVersions")[0]!;
    for (const changed of [data.external, data.derived, data.descendant]) {
      row.assertion = await draft(changed);
      expect(await f.call(assertions.get, { reference: f.reference, assertionId })).toBeNull();
      expect(await f.call(assertions.candidates, { reference: f.reference, subject: assertion.subject,
        predicate: assertion.predicate, limit: 10 })).toMatchObject({ items: [] });
    }
  });

  test("archive roots and dependent copies do not impersonate source-first turns", async () => {
    const { f, reader, external, derived, descendant, authored, independent } = await setup();
    const rows = await readSourcePage(f.ctx, reader,
      [external, derived, authored, descendant, independent].map(source => source.lineage.sourceId), true);
    expect(rows.map(row => row?.turn.role ?? null)).toEqual([null, null, "user", null, "tool"]);
    expect(await reader.getSource(external.lineage.sourceId)).toMatchObject({ content: text, lineage: { role: "external" } });
  });
});

describe("legacy graph queue respects external lineage", () => {
  test.each(["independent", "external", "derived", "descendant"] as const)("%s evidence", async kind => {
    const data = await setup(), { f } = data;
    f.grant.capabilities = [...f.grant.capabilities as string[], "tool"];
    const { lineage } = data[kind];
    const fact = { factId: "stored-fact", tenantId: "tenant-a", memorySpaceId: "space-a", ownerPrincipalId: f.reference.principalId,
      lineage, extractionPolicyVersion: "fixture", fact: "I play the viola.", factType: "knowledge", confidence: 100,
      sourceType: kind === "external" ? "manual" : "tool", tags: [], version: 1, createdAt: 2000, updatedAt: 2000 };
    f.db.seed("facts", fact);
    const graph = await import("../../../convex-dev/graphSync");
    const { sourceId, sourceEventId, sourceRevision } = lineage;
    const queue = () => f.call(graph.queueForSync, { authority: f.reference, entityId: fact.factId, table: "facts",
      expectedVersion: 1, operation: "insert", source: { sourceId, sourceEventId, sourceRevision } });
    if (kind === "independent") {
      await queue();
      expect(f.db.table("graphSyncQueue")).toHaveLength(1);
    } else {
      await expect(queue()).rejects.toMatchObject({ data: { code: "FORBIDDEN" } });
      expect(f.db.table("graphSyncQueue")).toHaveLength(0);
    }
  });
});
