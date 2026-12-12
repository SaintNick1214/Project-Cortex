import { afterEach, beforeEach, describe, expect, jest, test } from "@jest/globals";
import type { RuntimeAuthorityReference } from "../../../src/auth/verified";
import type { AttributedFact, SourceContent } from "../../../src/domain/contracts";
import { canonicalModelJson } from "../../../src/domain/model-policy";
import { planBeliefs } from "../../../src/domain/belief-plan";
import { issueAssertionSpan, projectAssertion } from "../../../convex-dev/lib/factAssertions";
import type { AssertionDraft } from "../../../convex-dev/runtimeFactAssertionSchema";
import { beliefs, ingestion, ingestionFixture, installIngestionMockRoot } from "../runtimeIngestion/fixture";
const { ConvexMemoryRepository } = await import("../../../convex-dev/runtimeMemoryRepository");
const assertions = await import("../../../convex-dev/runtimeFactAssertions");

type Fixture = Awaited<ReturnType<typeof ingestionFixture>>;
type Base = { kind: "create" } | { kind: "revise"; assertionId: string; expectedRevision: number };
type Receipt = { assertionId: string; revision: number; created: boolean };
type View = { assertionId: string; revision: number; assertion: AssertionDraft; projection: ReturnType<typeof projectAssertion> };
const owner = { kind: "owner" } as const;
const create = { kind: "create" } as const;
const shadowToggle = "CORTEX_FACT_ASSERTION_SHADOW";
const originalToggle = process.env[shadowToggle];

function write(f: Fixture, base: Base, assertion: AssertionDraft, reference: RuntimeAuthorityReference = f.reference) {
  return f.call<Receipt>(assertions.commit, { reference, base, assertion });
}
function read(f: Fixture, assertionId: string, revision?: number) {
  return f.call<View | null>(assertions.get, { reference: f.reference, assertionId, ...(revision === undefined ? {} : { revision }) });
}
function list(f: Fixture, subject: AssertionDraft["subject"], predicate: string, limit = 10) {
  return f.call<{ items: View[]; complete: boolean }>(assertions.candidates, { reference: f.reference, subject, predicate, limit });
}
async function whole(source: SourceContent) {
  return await issueAssertionSpan(source, 0, Array.from(source.content).length);
}
async function part(source: SourceContent, exact: string) {
  const start = source.content.indexOf(exact);
  if (start < 0) throw new Error("Missing synthetic evidence span");
  const points = Array.from(source.content.slice(0, start)).length;
  return await issueAssertionSpan(source, points, points + Array.from(exact).length);
}
async function trip(f: Fixture) {
  const source = await f.source("I’m planning a trip to Copperleaf Cove. Do you have tips for packing light for a four-day trip?", "trip-plan");
  const claim = await part(source, "I’m planning a trip to Copperleaf Cove");
  const duration = await part(source, "four-day trip");
  const assertion: AssertionDraft = {
    subject: owner, predicate: "plans_trip", value: { kind: "entity", id: "copperleaf", label: "Copperleaf Cove" },
    factType: "event", status: "planned", measurement: { metric: "duration", amount: 4, unit: "days" },
    evidence: [{ field: "claim", spans: [claim] }, { field: "status", spans: [claim] },
      { field: "measurement", spans: [claim, duration] }],
  };
  return { source, assertion };
}

async function stockWrite(f: Fixture, source: SourceContent, object: string, mergedFact?: string) {
  const { eventId } = await ingestion.enqueueSourceEvent(f.ctx, f.reference, source);
  await f.extraction(eventId, [{
    fact: "User plans a trip to " + object, subject: "User", predicate: "plans_trip", object,
    factType: "event", confidence: 0.9, tags: [], entities: [], relations: [],
  }]);
  const owned = await f.claim(eventId, "facts");
  const lease = { reference: f.reference, eventId, stage: "facts" as const, attempt: Number(owned.attempt), leaseVersion: Number(owned.leaseVersion) };
  const { event } = await ingestion.requireStageLease(f.ctx, lease);
  const extraction = f.db.table("runtimeIngestionStages").find(row => row.eventId === eventId && row.stage === "extract")!;
  const prior = await new ConvexMemoryRepository(f.ctx, f.reference, "read").listFacts({ limit: 100 });
  const plan = await planBeliefs({ eventId, sequence: event.sequence, source, existing: prior,
    candidates: JSON.parse(extraction.payloadCanonical as string) as AttributedFact[],
    resolve: async (_candidate, matches) => {
      if (!mergedFact || matches.length !== 1) throw new Error("Unexpected legacy match");
      return { action: "UPDATE", targetFactId: matches[0].factId, mergedFact, reason: "Add start date to the existing trip" };
    },
  });
  await f.call(beliefs.commit, { ...lease, planCanonical: canonicalModelJson(plan) });
}

describe("versioned fact assertion storage replay", () => {
  beforeEach(() => { installIngestionMockRoot(); process.env[shadowToggle] = "1"; });
  afterEach(() => {
    if (originalToggle === undefined) delete process.env[shadowToggle];
    else process.env[shadowToggle] = originalToggle;
    jest.restoreAllMocks();
  });

  test("the same two turns show the legacy inconsistency and the unified stored revision", async () => {
    const f = await ingestionFixture();
    const { source, assertion } = await trip(f);
    const later = await f.source("The Copperleaf Cove trip starts on June 20.", "trip-date");
    const start = await write(f, create, assertion);
    const eventTime = await part(later, "The Copperleaf Cove trip starts on June 20");
    const updated: AssertionDraft = { ...assertion, eventTime: { kind: "literal", text: "June 20" },
      evidence: [...assertion.evidence, { field: "eventTime", spans: [eventTime] }] };
    const base = { kind: "revise" as const, assertionId: start.assertionId, expectedRevision: 1 };
    expect(await write(f, base, updated)).toEqual({ assertionId: start.assertionId, revision: 2, created: true });
    expect(await write(f, base, updated)).toEqual({ assertionId: start.assertionId, revision: 2, created: false });
    const newView = await read(f, start.assertionId);
    expect((await read(f, start.assertionId, 1))?.assertion).toEqual(assertion);
    expect(newView?.projection.fact).toContain("duration: 4 days");
    expect(newView?.projection.object).toContain("duration: 4 days");
    expect(newView?.projection.object).toContain("event time: June 20");
    expect(f.db.table("runtimeFactAssertionVersions")).toHaveLength(2);
    expect(f.db.table("facts")).toHaveLength(0);

    await stockWrite(f, source, "Copperleaf Cove for four days");
    await stockWrite(f, later, "Copperleaf Cove starting June 20", "User plans a four-day Copperleaf Cove trip starting on June 20.");
    const before = f.db.table("facts")[0];
    expect(before.fact).toContain("four-day");
    expect(before.object).toBe("Copperleaf Cove starting June 20");
    expect(before.lineage).toMatchObject({ sourceId: "trip-date" });
    expect(await read(f, start.assertionId)).toEqual(newView);
  });

  test("guards scoped span binding and supports redundant evidence without silently dropping a qualifier", async () => {
    const f = await ingestionFixture();
    const { source, assertion } = await trip(f);
    const repeated = await f.source("My Copperleaf Cove trip is four days long.", "trip-confirmation");
    const repeatSpan = await whole(repeated);
    const fallback = { ...assertion, evidence: [...assertion.evidence, { field: "measurement" as const, spans: [repeatSpan] }] };
    const { assertionId } = await write(f, create, fallback);
    const claim = await whole(source);
    const wrong = { ...assertion, evidence: [...assertion.evidence, { field: "claim" as const, spans: [{ ...claim, spanHash: "0".repeat(64) }] }] };
    await expect(write(f, create, wrong)).rejects.toMatchObject({ data: { code: "STALE_ASSERTION_EVIDENCE" } });
    const absent = { ...assertion, evidence: assertion.evidence.filter(group => group.field !== "measurement") };
    await expect(write(f, create, absent)).rejects.toMatchObject({ data: { code: "INVALID_ASSERTION" } });
    const reading = { ...fallback, evidence: fallback.evidence.filter(group => group.field !== "measurement") };
    delete reading.measurement;
    await expect(write(f, { kind: "revise", assertionId, expectedRevision: 1 }, reading))
      .rejects.toMatchObject({ data: { code: "INVALID_ASSERTION" } });
    await f.source("I may go to Boston.", repeated.lineage.sourceId, 2);
    const view = await read(f, assertionId);
    expect(view?.projection.object).toContain("duration: 4 days");
    expect(view?.assertion.evidence).toEqual(assertion.evidence);
    await f.source("I changed my plans.", source.lineage.sourceId, 2);
    expect(await read(f, assertionId)).toBeNull();
  });

  test("indexed family lookup keeps coexisting values and ends only the selected value", async () => {
    const f = await ingestionFixture();
    const original = await f.source("My siblings play violin and drums.", "both-instruments");
    const endTurn = await f.source("My siblings stopped playing violin.", "stop-violin");
    const actor = { kind: "entity", id: "siblings", label: "User’s siblings" } as const;
    const draft = (instrument: string, span: Awaited<ReturnType<typeof whole>>): AssertionDraft => ({
      subject: actor, predicate: "plays", value: { kind: "text", text: instrument }, factType: "observation",
      evidence: [{ field: "claim", spans: [span] }],
    });
    const span = await whole(original);
    const violin = draft("violin", span);
    const drums = draft("drums", span);
    const first = await write(f, create, violin);
    expect(await write(f, create, violin)).toEqual({ ...first, created: false });
    const second = await write(f, create, drums);
    expect(second.assertionId).not.toBe(first.assertionId);
    const labelAlias = { ...actor, label: "User's siblings" };
    expect((await list(f, labelAlias, "plays", 1)).complete).toBe(false);
    expect((await list(f, labelAlias, "plays")).items.map(i => i.projection.object).sort()).toEqual(["drums", "violin"]);
    await expect(write(f, { kind: "revise", assertionId: first.assertionId, expectedRevision: 1 }, drums))
      .rejects.toMatchObject({ data: { code: "INVALID_ASSERTION" } });
    const ended: AssertionDraft = { ...violin, validUntil: endTurn.createdAt,
      evidence: [...violin.evidence, { field: "validUntil", spans: [await whole(endTurn)] }] };
    await write(f, { kind: "revise", assertionId: first.assertionId, expectedRevision: 1 }, ended);
    expect((await list(f, actor, "plays")).items.map(i => i.projection.object)).toEqual(["drums"]);
    expect((await read(f, first.assertionId, 1))?.projection.object).toBe("violin");
    await expect(write(f, { kind: "revise", assertionId: first.assertionId, expectedRevision: 1 },
      { ...ended, validUntil: endTurn.createdAt + 1 })).rejects.toMatchObject({ data: { code: "ASSERTION_VERSION_CONFLICT" } });
  });

  test("reported and tentative facts keep their meaning in both projections", async () => {
    const f = await ingestionFixture();
    const source = await f.source("🏠 Sarah told me she might receive a better deal from Allianz.", "insurance");
    const proof = await part(source, "Sarah told me she might receive a better deal");
    const sarah = { kind: "entity", id: "sarah", label: "Sarah" } as const;
    const draft: AssertionDraft = {
      subject: sarah, predicate: "receive_deal", value: { kind: "text", text: "better deal from Allianz" }, factType: "observation",
      reporter: sarah, certainty: "tentative",
      evidence: [{ field: "claim", spans: [await whole(source)] }, { field: "reporter", spans: [proof] },
        { field: "certainty", spans: [proof] }],
    };
    expect(proof.start).toBe(2);
    const { assertionId } = await write(f, create, draft);
    const view = await read(f, assertionId);
    for (const text of [view?.projection.fact, view?.projection.object]) {
      expect(text).toContain("reported by Sarah");
      expect(text).toContain("certainty: tentative");
    }
  });

  test("two separately timed occurrences can share a source span and value", async () => {
    const f = await ingestionFixture();
    const source = await f.source("I ran five miles on Monday and Wednesday.", "two-runs");
    const span = await whole(source);
    const run = (date: string): AssertionDraft => ({
      subject: owner, predicate: "ran", value: { kind: "quantity", amount: 5, unit: "miles" }, factType: "event",
      eventTime: { kind: "literal", text: date }, evidence: [{ field: "claim", spans: [span] }, { field: "eventTime", spans: [span] }],
    });
    const monday = await write(f, create, run("Monday"));
    const wednesday = await write(f, create, run("Wednesday"));
    expect(wednesday.assertionId).not.toBe(monday.assertionId);
    expect((await list(f, owner, "ran")).items).toHaveLength(2);
  });

  test("disabled shadow, lost authorization, and failed native head write leave the data isolated", async () => {
    const f = await ingestionFixture();
    const { assertion } = await trip(f);
    delete process.env[shadowToggle];
    await expect(write(f, create, assertion)).rejects.toMatchObject({ data: { code: "FORBIDDEN" } });
    process.env[shadowToggle] = "1";
    const insert = f.db.insert.bind(f.db);
    const failing = jest.spyOn(f.db, "insert").mockImplementation(async (table, row) => {
      if (table === "runtimeFactAssertionHeads") throw new Error("Controlled head write failure");
      return insert(table, row);
    });
    await expect(write(f, create, assertion)).rejects.toThrow("Controlled head write failure");
    expect(f.db.table("runtimeFactAssertionVersions")).toHaveLength(0);
    failing.mockRestore();
    const { assertionId } = await write(f, create, assertion);
    await f.db.patch("runtimeAuthGrants", f.grant._id, { revokedAt: Date.now() });
    await expect(read(f, assertionId)).rejects.toBeDefined();
    await expect(write(f, create, assertion)).rejects.toBeDefined();
    expect(f.db.table("facts")).toHaveLength(0);
    expect(f.db.table("runtimeFactAssertionVersions")).toHaveLength(1);
  });
});
