import { afterEach, beforeEach, expect, it, jest } from "@jest/globals";
import type { ActionCtx, MutationCtx } from "../../../convex-dev/_generated/server";
import type { LanguageModelV4, LanguageModelV4CallOptions } from "@ai-sdk/provider";
import { getFunctionName } from "convex/server";
import { CortexRuntimeClient } from "../../../src/client-runtime/client";
import type { RuntimeClientPort } from "../../../src/client-runtime/client";
import type { SourceContent } from "../../../src/domain/contracts";
import type { AssertionDraft } from "../../../convex-dev/runtimeFactAssertionSchema";
import { spanMatchesSource } from "../../../convex-dev/lib/factAssertions";

const measured: LanguageModelV4CallOptions[] = [];
const defaultFields = { fact: "User owns 3 bicycles", factType: "observation", subject: "User", predicate: "owns",
  object: "3 bicycles", confidence: 1, tags: [], entities: [], relations: [] };
let fields = defaultFields;
jest.unstable_mockModule("@convex-dev/ai-sdk-provider", () => ({ convexGateway: (modelId: string): LanguageModelV4 => ({
  specificationVersion: "v4", provider: "convexGateway.chat", modelId, supportedUrls: {},
  async doGenerate(input) {
    measured.push(input);
    return { content: [{ type: "text", text: JSON.stringify({ facts: [fields] }) }],
      finishReason: { unified: "stop", raw: "stop" }, usage: {
        inputTokens: { total: 2, noCache: 2, cacheRead: 0, cacheWrite: undefined },
        outputTokens: { total: 1, text: 1, reasoning: 0 },
      }, warnings: [], response: { body: { id: "offline-typed-fact", model: modelId,
        choices: [{ finish_reason: "stop" }], usage: { prompt_tokens: 2, completion_tokens: 1 } } } };
  },
  async doStream() { throw Error("Unexpected stream"); },
}) }));

const { transcriptFixture, installIngestionMockRoot, installMockRoot, currentMockRootSelection, invoke, ledger } = await import("../runtimeTranscript/fixture");
const capture = await import("../../../convex-dev/runtimeMemoryCapture");
const clientModule = await import("../../../convex-dev/runtimeClient");
const ingestion = await import("../../../convex-dev/runtimeIngestion");
const beliefs = await import("../../../convex-dev/runtimeBeliefs");
const assertions = await import("../../../convex-dev/runtimeFactAssertions");
const memory = await import("../../../convex-dev/runtimeMemory");
const context = await import("../../../convex-dev/runtimeMemoryContext");

const sandbox = "https://isolated-assertion-fixture.convex.cloud";
const envKeys = ["CORTEX_BENCH_ASSERTION_DEPLOYMENT", "CORTEX_FACT_ASSERTION_SHADOW", "CONVEX_CLOUD_URL"] as const;
let oldEnv: (string | undefined)[];
beforeEach(() => {
  installMockRoot(); measured.length = 0; fields = defaultFields;
  oldEnv = envKeys.map(key => process.env[key]);
  process.env.CORTEX_BENCH_ASSERTION_DEPLOYMENT = sandbox;
  process.env.CORTEX_FACT_ASSERTION_SHADOW = "1";
  process.env.CONVEX_CLOUD_URL = sandbox;
});
afterEach(() => {
  envKeys.forEach((key, index) => { const prior = oldEnv[index]; if (prior === undefined) delete process.env[key]; else process.env[key] = prior; });
  jest.restoreAllMocks();
});

async function ingest(userMessage: string) {
  const f = await transcriptFixture({ benchmarkScope: "a".repeat(22) });
  installIngestionMockRoot();
  await f.call(ledger.installDeploymentPolicy, currentMockRootSelection());
  const query = f.ctx.runQuery;
  const mutation = f.ctx.runMutation;
  const modules = { runtimeIngestion: ingestion, runtimeBeliefs: beliefs, runtimeModelPolicy: ledger, runtimeMemory: memory, runtimeMemoryContext: context };
  function dispatch(ref: Parameters<typeof getFunctionName>[0]) {
    const path = (ref as Partial<Record<symbol, string>>)[Symbol.for("toReferencePath")];
    if (path) return undefined;
    const [module, method] = getFunctionName(ref).split(":");
    return (modules[module as keyof typeof modules] as Record<string, unknown> | undefined)?.[method!];
  }
  const errors: string[] = [];
  f.ctx.runQuery = (async (ref, args) => {
    const registration = dispatch(ref);
    if (!registration) return await query(ref, args);
    try { return await invoke(registration, f.ctx, args); }
    catch (error) { errors.push(getFunctionName(ref) + ": " + String(error)); throw error; }
  }) as MutationCtx["runQuery"];
  f.ctx.runMutation = (async (ref, args) => {
    const registration = dispatch(ref);
    if (!registration) return await mutation(ref, args);
    try { return await f.call(registration, args); }
    catch (error) { errors.push(getFunctionName(ref) + ": " + String(error)); throw error; }
  }) as MutationCtx["runMutation"];
  const port = { setAuth: (_: unknown, changed: (ok: boolean) => void) => changed(true), close: async () => {},
    mutation: async (ref: Parameters<typeof getFunctionName>[0], args: unknown) => {
      const name = getFunctionName(ref);
      if (name === "runtimeClient:session") return f.call(clientModule.session, args);
      if (name === "runtimeMemoryCapture:rememberExchange") return f.call(capture.rememberExchange, args);
      throw Error("Unexpected mutation " + name);
    } } as unknown as RuntimeClientPort;
  const client = new CortexRuntimeClient({ deploymentUrl: sandbox, client: port, fetchToken: async () => null });
  const input = { conversationId: "runner", requestId: "fresh-runner-turn", userId: "user-a", userMessage,
    agentResponse: "I own 8 bicycles.", metadata: { lmeSourceDate: "2023-01-05T00:00:00+00:00" } };
  try {
    const receipt = await client.remember(input);
    expect(receipt.stages.facts).toEqual(["pending", "skipped"]);
    const scheduled = f.scheduled.find(call => call.name === "runtimeIngestion:processStage"
      && (call.args as { stage: string }).stage === "extract")!;
    expect(scheduled).toBeDefined();
    const args = scheduled.args as Parameters<typeof ingestion.processStageHandler>[1];
    const ctx = f.ctx as unknown as ActionCtx;
    await ingestion.processStageHandler(ctx, args);
    await ingestion.processStageHandler(ctx, { ...args, stage: "facts" });
    const event = f.db.table("runtimeIngestionEvents").find(row => row.eventId === args.eventId)!;
    if (event.factsState !== "complete") throw Error("Facts worker did not finish " + JSON.stringify(errors));
    await client.remember(input);
    await ingestion.processStageHandler(ctx, { ...args, stage: "facts" });
    expect(measured).toHaveLength(1);
    return { ...f, receipt, event };
  } finally { await client.close(); }
}

it("writes a typed quantity with an exact user span through ordinary runner capture and the facts worker", async () => {
  const f = await ingest("I own 3 bicycles.");
  expect(f.db.table("facts")).toHaveLength(1);
  const versions = f.db.table("runtimeFactAssertionVersions");
  expect(versions).toHaveLength(1);
  const { assertion, assertionId } = versions[0] as unknown as { assertion: AssertionDraft; assertionId: string };
  expect(assertion).toMatchObject({ subject: { kind: "owner" }, predicate: "owns", factType: "observation",
    value: { kind: "quantity", amount: 3, unit: "bicycles" } });
  const span = assertion.evidence[0]!.spans[0]!;
  expect(span.sourceEventId).toBe(f.receipt.sourceEventIds[0]);
  const source = f.db.table("runtimeMemorySources").find(s => (s.lineage as SourceContent["lineage"]).sourceEventId === span.sourceEventId)! as unknown as SourceContent;
  expect(await spanMatchesSource(span, source)).toBe(true);
  expect(await f.call(assertions.get, { reference: f.reference, assertionId })).toMatchObject({ assertion });
});
it.each(["disabled", "wrong-deployment", "unsupported"] as const)("preserves ordinary facts while omitting shadow records when %s", async condition => {
  if (condition === "disabled") delete process.env.CORTEX_FACT_ASSERTION_SHADOW;
  if (condition === "wrong-deployment") process.env.CONVEX_CLOUD_URL = "https://different.convex.cloud";
  const f = await ingest(condition === "unsupported" ? "I do not own 3 bicycles." : "I own 3 bicycles.");
  expect(f.db.table("facts")).toHaveLength(1);
  expect(f.db.table("runtimeFactAssertionVersions")).toHaveLength(0);
});

it("retains the complete witnessed value when the extracted object omits a qualifier", async () => {
  fields = { ...defaultFields, fact: "User owns 3 bicycles for their commute." };
  const f = await ingest("I own 3 bicycles for my commute.");
  expect(f.db.table("runtimeFactAssertionVersions")).toHaveLength(1);
  const row = f.db.table("runtimeFactAssertionVersions")[0] as unknown as { assertion: AssertionDraft };
  expect(row.assertion.value).toEqual({ kind: "text", text: "3 bicycles for my commute" });
  const span = row.assertion.evidence[0]!.spans[0]!;
  expect(span).toMatchObject({ sourceEventId: f.receipt.sourceEventIds[0], start: 0, end: 31 });
});

it("uses the source qualifier when the extracted summary describes a different purpose", async () => {
  fields = { ...defaultFields, fact: "User owns 3 bicycles for their race." };
  const f = await ingest("I own 3 bicycles for my commute.");
  expect(f.db.table("facts")).toHaveLength(1);
  const rows = f.db.table("runtimeFactAssertionVersions") as unknown as { assertion: AssertionDraft }[];
  expect(rows).toHaveLength(1);
  expect(rows[0]!.assertion.value).toEqual({ kind: "text", text: "3 bicycles for my commute" });
});

it("does not project an extracted object that disagrees with the source", async () => {
  const f = await ingest("I own 4 bicycles for my commute.");
  expect(f.db.table("runtimeFactAssertionVersions")).toHaveLength(0);
});

it.each(["the", "an", "a"])("binds a noun phrase with the original %s article and qualifiers", async article => {
  const noun = article === "an" ? "umbrella" : "bicycle";
  fields = { ...defaultFields, fact: "User owns " + article + " " + noun + " for their commute.", object: noun };
  const content = "I own " + article + " " + noun + " for my commute.";
  const f = await ingest(content);
  const rows = f.db.table("runtimeFactAssertionVersions") as unknown as { assertion: AssertionDraft }[];
  expect(rows).toHaveLength(1);
  expect(rows[0]!.assertion.value).toEqual({ kind:"text", text:content.slice(6,-1) });
  expect(rows[0]!.assertion.evidence[0]!.spans[0]).toMatchObject({
    sourceEventId: f.receipt.sourceEventIds[0], start:0, end:content.length-1 });
  expect(measured).toHaveLength(1);
});

it.each(["I own a bicycle for my commute.", "I own the bicycle for my race.", "I own the bicycle stand.",
         "I do not own the bicycle for my commute.", "I might own the bicycle for my commute.",
         "We own the bicycle for our commute.", "I own the bicycle for my commute. I own the bicycle for my commute."])(
  "does not use an article to bridge mismatched or ambiguous claims (%s)", async content => {
    fields = { ...defaultFields, fact:"User owns the bicycle for their commute.", object:"bicycle" };
    const f = await ingest(content);
    expect(f.db.table("runtimeFactAssertionVersions")).toHaveLength(0);
    expect(f.db.table("facts")).toHaveLength(1);
  });

it("stores the whole witnessed complement when a normalized object sits inside it", async () => {
  fields = { ...defaultFields, fact:"User owns a photograph of a sailboat in their office.", object:"sailboat" };
  const f = await ingest("I own a photograph of a sailboat in my office.");
  const rows = f.db.table("runtimeFactAssertionVersions") as unknown as { assertion: AssertionDraft }[];
  expect(rows).toHaveLength(1);
  expect(rows[0]!.assertion.value).toEqual({ kind:"text", text:"a photograph of a sailboat in my office" });
  expect(rows[0]!.assertion.evidence[0]!.spans[0]).toMatchObject({
    sourceEventId: f.receipt.sourceEventIds[0], start:0, end:45 });
  expect(measured).toHaveLength(1);
});

it.each([["boat","a photograph of a sailboat","a photograph of a sailboat"],
         ["bike","a photo of my bike","a photo of their red bike"],
         ["bike","a bike or a bike in storage","a bike or a bike in storage"],
         ["bike","a photo of my bicycle","a photo of their bicycle"],
         ["bike","a photo of his bike","a photo of their bike"]])(
  "declines an unbound, ambiguous or mismatched phrase (%s, %s)", async (object,literal,claim) => {
    fields = { ...defaultFields, fact:"User owns "+claim+".", object };
    const f = await ingest("I own "+literal+".");
    expect(f.db.table("runtimeFactAssertionVersions")).toHaveLength(0);
    expect(f.db.table("facts")).toHaveLength(1);
  });
