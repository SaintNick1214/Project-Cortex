/** CURRENT atomic composition: actual product import, adapted unaffected outcome regressions.
 * Historical assertions remain byte-exact in gateway-dispatch.test.ts. Credential-free peers only.
 * Synthetic qualifications never enter the production bootstrap registry. */
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import type { LanguageModelV4, LanguageModelV4CallOptions, LanguageModelV4GenerateResult, LanguageModelV4StreamPart, EmbeddingModelV4 } from "@ai-sdk/provider";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { createOpenAI } from "@ai-sdk/openai";
import { generateText, jsonSchema, streamText } from "ai";
import type { GatewayBinding, GatewayComposition, GatewayLedgerPort, GatewayResolution } from "../../../convex-dev/runtimeGateway";
import { canonicalModelJson, resolveModelPolicy, validateModelRequest } from "../../../src/domain/model-policy";
import type { ModelCallRequest } from "../../../src/domain/model-policy";
import { AGENT_NATIVE_TOOLS, AGENT_TOOL_REGISTRY_VERSION, AGENT_NATIVE_TOOLS_V2, AGENT_TOOL_REGISTRY_VERSION_V2 } from "../../../src/domain/agent-tools";
import { parseAgentLanguageResult } from "../../../src/domain/agent-language";
import { DEFAULT_EMBEDDING_PROFILE } from "../../../src/domain/profile";
import type { Id } from "../../../convex-dev/_generated/dataModel";
import type { RuntimeAuthorityReference } from "../../../src/auth/verified";
const server = await import("convex/server");
const tokenLookup = jest.fn<() => Promise<string>>().mockRejectedValue(new Error("OFFLINE_TOKEN_PROHIBITED"));
jest.unstable_mockModule("convex/server", () => ({ ...server, getServiceToken: tokenLookup }));
const { conservativeUsdDecimal, createAgentGatewayCancellationBridge, createGovernedGatewayModel, governGatewayLanguageModel, governGatewayEmbeddingModel } = await import("../../../convex-dev/runtimeGateway");
const hash = "a".repeat(64);
const reference = { tenantId: "t", tenantEpoch: 1, memorySpaceId: "s", memorySpaceEpoch: 1, principalId: "p", principalVersion: 1, membershipId: "m", membershipVersion: 1, grantId: "g", grantVersion: 1 } as RuntimeAuthorityReference;
const binding: GatewayBinding = { reference, operationKey: "agent.respond", runBudgetId: "budget", semanticId: "stable-semantic", ordinal: 0 };
const pins = { promptVersion: "p1", schemaVersion: "s1", extractionVersion: "e1", toolRegistryVersion: "t1", priceRevision: "price1", boundRevision: "bound1" };
function resolution(embedding = false): GatewayResolution {
  const modelId = embedding ? DEFAULT_EMBEDDING_PROFILE.modelId : "openai/gpt-4o-mini";
  const nativeInterface = embedding ? "embedding" as const : "chat" as const;
  const limits = { inputTokens: 10000, contextTokens: 11000, outputTokens: 64, toolSteps: 4, timeoutMs: 1000, operationBudgetUnits: 100000, runBudgetUnits: 1000000, tenantBudgetUnits: 1000000, concurrency: 3 };
  const q = { receiptId: "fixture", modelId, nativeInterface, capabilities: embedding ? ["embedding" as const] : ["text" as const], allowedOptions: ["temperature" as const, "seed" as const], limits,
    costBound: { kind: "qualified-call-ceiling" as const, maximumCostUnits: 10000, provenance: "SYNTHETIC-OFFLINE-ONLY", coversAllProviderCharges: true as const }, priceRevision: "price1", boundRevision: "bound1" };
  const snapshot = resolveModelPolicy({ context: { scope: reference, operationKey: embedding ? "embedding.query" : "agent.respond", runBudgetId: "budget", authorizedOverrides: [], ...(embedding ? { semanticProfile: DEFAULT_EMBEDDING_PROFILE } : {}) },
    policies: [{ policyId: "d", version: 1, scope: "deployment", rules: { modelId, nativeInterface, allowedModels: [modelId], interfaces: [nativeInterface], capabilities: q.capabilities, allowedOptions: q.allowedOptions, allowedTools: [], fallbackModels: [], limits, pins } }], qualifications: [q] });
  return { snapshot, storageLimits: { canonicalBytes: 180000, privateResultBytes: 60000, embeddingValuesPerCall: 1 }, dispatchEvidence: {
    receiptId: "fixture", modelId, nativeInterface, evidenceHash: hash, providerVersion: "0.2.1", priceRevision: "price1", boundRevision: "bound1", checkedAt: 0, expiresAt: 100000,
    terminalCost: "gateway-aggregate-usd-v1", terminalProof: "provider-terminal-v1", supportsStream: true,
    inputBound: { ruleId: embedding ? "default-embedding-utf8-v1" : "plain-chat-cookbook-utf8-v1", featureEnvelope: embedding ? "default-embedding-v1" : "plain-chat-v1", revision: 1, proofHash: hash, documentHash: hash, nativeTransformHash: hash },
    resultBound: { maximumPrivateResultBytes: 60000, maximumOutputTokens: 64, maximumEmbeddingValues: 1, proofHash: hash } } };
}
const params = (): LanguageModelV4CallOptions => ({ prompt: [{ role: "user", content: [{ type: "text", text: " hello\r\n " }] }], maxOutputTokens: 16 });
function raw(text = "answer", cost: unknown = "0.0005") { return { id: "convex-receipt", model: "openai/gpt-4o-mini", choices: [{ finish_reason: "stop", message: { content: text } }], usage: { prompt_tokens: 8, completion_tokens: 2, total_tokens: 10, cost } }; }
function generated(text = "answer", body = raw(text)): LanguageModelV4GenerateResult {
  return { content: [{ type: "text", text }, { type: "reasoning", text: "SECRET_REASONING" }], finishReason: { unified: "stop", raw: "stop" }, usage: { inputTokens: { total: 8, noCache: 8, cacheRead: 0, cacheWrite: undefined }, outputTokens: { total: 2, text: 2, reasoning: 0 } }, response: { body }, warnings: [] };
}
function fixture(embedding = false) {
  const r = resolution(embedding); const b = { ...binding, operationKey: embedding ? "embedding.query" as const : "agent.respond" as const };
  const events: string[] = []; const receipts: string[] = []; const admissions: (GatewayBinding & { requestCanonical: string })[] = []; let disposition: "reserved" | "uncertain" | "inflight" | "replay" = "reserved";
  const nativeCalls: LanguageModelV4CallOptions[] = []; let nativeCount = 0; let revoked = false; let captureFails = false; let changedPermit = false; let changedAdmit = false; let ledgerSettled = false;
  const accounting = { settledUnits: 0, uncertainUnits: 10000, activeSlots: 1, attached: undefined as string | undefined, outputVisible: false }; const attachments: Parameters<GatewayLedgerPort["attachTerminalResult"]>[0][] = [];
  const ledger: GatewayLedgerPort = {
    resolve: async () => { events.push("resolve"); if (revoked) throw new Error("revoked"); return r; },
    admit: async (args) => {
      events.push("admit"); admissions.push(args);
      if (disposition !== "reserved") return disposition === "replay" ? { status: "replay", operationId: "op" as Id<"runtimeModelOperations">, resultCanonical: canonicalModelJson({ text: "saved" }) }
        : { status: disposition, operationId: "op" as Id<"runtimeModelOperations">, attemptId: "attempt" as Id<"runtimeModelAttempts"> };
      const input = JSON.parse(args.requestCanonical) as ModelCallRequest;
      const request = { ...input, childCallId: "server-child", ...(changedAdmit ? { texts: ["tampered"], messages: [{ role: "user" as const, parts: [{ type: "text" as const, text: "tampered" }] }] } : {}) };
      validateModelRequest(r.snapshot, request);
      return { status: "reserved", operationId: "op" as Id<"runtimeModelOperations">, attemptId: "attempt" as Id<"runtimeModelAttempts">, snapshot: r.snapshot, requestCanonical: canonicalModelJson(request) };
    },
    checkpoint: async (args) => { events.push("checkpoint"); disposition = "uncertain"; return { dispatchPermit: true, dispatchIdentity: "dispatch", snapshot: r.snapshot, requestCanonical: changedPermit ? "{}" : args.requestCanonical }; },
    markVisible: async (args) => { events.push(args.outputVisible ? "visible" : "current"); if (ledgerSettled) throw new Error("B visibility requires pending state"); if (revoked) throw new Error("revoked"); return { recorded: true }; },
    attachTerminalResult: async (args) => { events.push("attach"); attachments.push(args);
      if (revoked || !ledgerSettled) return { attached: false, resultWithheld: true };
      accounting.attached = args.privateResultCanonical; accounting.outputVisible = true;
      return { attached: true, resultWithheld: false }; },
  };
  const composition: GatewayComposition = { ledger, now: () => 1000, terminalSink: { capture: async (e) => { events.push("capture"); if (captureFails) throw new Error("sink unavailable"); receipts.push(e.receiptCanonical); const receipt = JSON.parse(e.receiptCanonical) as { costSource: string; aggregateCostUsd?: string };
      ledgerSettled = receipt.costSource !== "unavailable"; accounting.activeSlots = 0;
      accounting.uncertainUnits = ledgerSettled ? 0 : 10000; accounting.settledUnits = ledgerSettled ? Math.ceil(Number(receipt.aggregateCostUsd) * 1e6) : 0;
      return { evidenceId: "durable-evidence" }; } } };
  const model: LanguageModelV4 = { specificationVersion: "v4", modelId: r.snapshot.modelId, provider: "convexGateway.chat", supportedUrls: {},
    doGenerate: async (input) => { events.push("native"); nativeCount++; nativeCalls.push(input); return generated(); },
    doStream: async (input) => { events.push("native"); nativeCount++; nativeCalls.push(input); return { stream: streamParts() }; } };
  function streamParts(parts?: LanguageModelV4StreamPart[]) { const items: LanguageModelV4StreamPart[] = parts ?? [
    { type: "reasoning-delta", id: "r", delta: "SECRET_REASONING" }, { type: "text-delta", id: "t", delta: "answer" },
    { type: "raw", rawValue: { id: "convex-receipt", model: r.snapshot.modelId, choices: [{ finish_reason: "stop" }] } },
    { type: "raw", rawValue: { id: "convex-receipt", model: r.snapshot.modelId, choices: [], usage: raw().usage } },
    { type: "finish", finishReason: { unified: "stop", raw: "stop" }, usage: generated().usage } ];
    return new ReadableStream<LanguageModelV4StreamPart>({ start(c) { items.forEach((x) => c.enqueue(x)); c.close(); } });
  }
  return { r, b, events, receipts, accounting, attachments, admissions, nativeCalls, model, composition, streamParts, count: () => nativeCount,
    disposition: (x: typeof disposition) => { disposition = x; }, revoke: () => { revoked = true; }, captureFail: () => { captureFails = true; }, captureResume: () => { captureFails = false; }, changedPermit: () => { changedPermit = true; }, changedAdmit: () => { changedAdmit = true; } };
}
beforeEach(() => { tokenLookup.mockClear(); });

describe("bounded governed Gateway middleware", () => {
  it("requires a durable server sink before model construction/resolution", async () => {
    const f = fixture(); const composition = { ...f.composition, terminalSink: undefined } as unknown as GatewayComposition;
    await expect(createGovernedGatewayModel(composition, f.b)).rejects.toMatchObject({ code: "DURABLE_TERMINAL_SINK_REQUIRED" }); expect(f.events).toEqual([]); expect(tokenLookup).not.toHaveBeenCalled();
  });
  it("denies actual official Gateway quota before private token lookup", async () => {
    const f = fixture(); f.composition.ledger.admit = async () => { throw new Error("quota"); };
    const h = await createGovernedGatewayModel(f.composition, f.b);
    await expect((h.model as LanguageModelV4).doGenerate(params())).rejects.toThrow("quota"); expect(tokenLookup).not.toHaveBeenCalled();
  });
  it("dispatches detached normalized values after exact admission+checkpoint; sanitizes reasoning", async () => {
    const f = fixture(); const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r); const original = params();
    const admitted = f.composition.ledger.admit; f.composition.ledger.admit = async (args) => { (original.prompt[0]!.content as { text: string }[])[0]!.text = "MUTATED"; return admitted(args); };
    const result = await h.model.doGenerate(original); expect(f.events).toEqual(["admit", "checkpoint", "native", "capture", "attach"]);
    expect(f.nativeCalls[0]!.prompt).toEqual([{ role: "user", content: [{ type: "text", text: "hello" }] }]); expect(result.content).toEqual([{ type: "text", text: "answer" }]);
    expect(JSON.stringify(result)).not.toContain("SECRET_REASONING"); expect(JSON.parse(f.admissions[0]!.requestCanonical)).toMatchObject({ semanticId: "stable-semantic", inputTokens: 15, outputTokens: 16, reservationUnits: 10000, options: { maxRetries: 0 } }); expect(f.receipts[0]).not.toContain("SECRET_REASONING"); expect(JSON.parse(f.receipts[0]!).aggregateCostUsd).toBe("0.0005");
    expect(JSON.parse(f.receipts[0]!)).not.toHaveProperty("privateResultCanonical"); await h.lifecycle.complete();
  });
  it.each(["uncertain", "inflight", "replay"] as const)("%s disposition makes zero native/token calls", async (status) => {
    const f = fixture(); f.disposition(status); const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r);
    await expect(h.model.doGenerate(params())).rejects.toMatchObject({ code: status === "replay" ? "REPLAY_AVAILABLE" : "UNCERTAIN_OR_INFLIGHT" }); expect(f.count()).toBe(0); expect(tokenLookup).not.toHaveBeenCalled();
    expect(await h.lifecycle.consumeReplay()).toEqual(status === "replay" ? { text: "saved" } : undefined);
  });
  it.each([503, 429, undefined, 700])("retains only numeric status for diagnostic use, with no retry or settlement (%s)", async status => {
    const { diagnosticForInterruption } = await import("../../../convex-dev/runtimeGateway");
    const f = fixture();
    f.model.doGenerate = async () => {
      f.events.push("native");
      throw Object.assign(new Error("PRIVATE_BODY"), { name: "AI_APICallError", statusCode: status, responseBody: "PRIVATE_BODY" });
    };
    const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r);
    const error = await h.model.doGenerate(params()).then(() => undefined, e => e);
    expect(error).toMatchObject({ code: "MODEL_INTERRUPTED" });
    expect(diagnosticForInterruption(error)).toBe(status && status < 600 ? "HTTP_" + status : "NO_STATUS");
    expect(JSON.stringify(error)).not.toContain("PRIVATE");
    expect(f.events).toEqual(["admit", "checkpoint", "native"]);
    await expect(h.model.doGenerate(params())).rejects.toMatchObject({ code: "UNCERTAIN_OR_INFLIGHT" });
    expect(f.events.filter(event => event === "native")).toHaveLength(1);
    expect(f.receipts).toHaveLength(0);
  });
  it("same wrapper invocation after ambiguous first failure cannot create a fresh ordinal/permit", async () => {
    const f = fixture(); f.model.doGenerate = async () => { f.events.push("native"); throw new Error("lost response"); }; const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r);
    await expect(h.model.doGenerate(params())).rejects.toMatchObject({ code: "MODEL_INTERRUPTED" }); await expect(h.model.doGenerate(params())).rejects.toMatchObject({ code: "UNCERTAIN_OR_INFLIGHT" });
    expect(f.admissions.map((a) => a.ordinal)).toEqual([0, 0]); expect(f.admissions[0]!.requestCanonical).toBe(f.admissions[1]!.requestCanonical); expect(f.events.filter((x) => x === "native")).toHaveLength(1); expect(f.events.filter((x) => x === "checkpoint")).toHaveLength(1); expect(f.receipts).toEqual([]);
  });
  it.each(["admit", "checkpoint"])("%s tampering denies the native closure", async (phase) => {
    const f = fixture(); if (phase === "admit") f.changedAdmit(); else f.changedPermit(); const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r);
    await expect(h.model.doGenerate(params())).rejects.toMatchObject({ code: phase === "admit" ? "ADMITTED_REQUEST_MISMATCH" : "CHECKPOINT_MISMATCH" }); expect(f.count()).toBe(0);
  });
  it.each(["headers", "providerOptions", "tools", "toolChoice", "reasoning", "topK", "presencePenalty", "frequencyPenalty", "includeRawChunks"])("denies defined %s", async (key) => {
    const f = fixture(); const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r); const input = Object.assign(params(), { [key]: key === "headers" ? { Authorization: "fake" } : {} });
    await expect(h.model.doGenerate(input)).rejects.toMatchObject({ code: "UNSUPPORTED_NATIVE_FIELD" }); expect(f.events).toEqual([]); expect(f.count()).toBe(0);
  });
  it.each(["generate", "stream"] as const)("denies newer-provider reasoning max before %s admission, mint or native effect", async (method) => {
    const f = fixture(); const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r); const input = params();
    // Model wire inputs can carry a newer provider's value even when the local
    // declaration omits it. The runtime boundary must still reject that field.
    Object.defineProperty(input, "reasoning", { value: "max", enumerable: true });
    try {
      await expect(method === "generate" ? h.model.doGenerate(input) : h.model.doStream(input)).rejects.toMatchObject({ code: "UNSUPPORTED_NATIVE_FIELD" });
      expect(f.events).toEqual([]); expect(f.admissions).toEqual([]); expect(f.receipts).toEqual([]);
      expect(f.attachments).toEqual([]); expect(f.count()).toBe(0); expect(tokenLookup).not.toHaveBeenCalled();
    } finally { await h.lifecycle.complete(); }
  });
  it.each(["getter", "symbol", "nonenumerable", "sparse", "iterator", "surrogate", "partOptions", "schema", "multipart"])("descriptor/native %s denial has no side effects", async (kind) => {
    const f = fixture(); const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r); const input = params(); let calls = 0;
    if (kind === "getter") Object.defineProperty(input, "temperature", { enumerable: true, get() { calls++; return 1; } });
    if (kind === "symbol") Object.defineProperty(input, Symbol("x"), { enumerable: true, value: 1 });
    if (kind === "nonenumerable") Object.defineProperty(input, "temperature", { enumerable: false, value: 1 });
    if (kind === "sparse") delete input.prompt[0];
    if (kind === "iterator") Object.defineProperty(input.prompt, Symbol.iterator, { value: () => { calls++; return [][Symbol.iterator](); } });
    if (kind === "surrogate") (input.prompt[0]!.content as { text: string }[])[0]!.text = "\ud800";
    if (kind === "partOptions") Object.assign((input.prompt[0]!.content as object[])[0]!, { providerOptions: { openai: { user: "x" } } });
    if (kind === "schema") input.responseFormat = { type: "json", schema: { type: "object" } };
    if (kind === "multipart") (input.prompt[0]!.content as { type: "text"; text: string }[]).push({ type: "text", text: "second" });
    await expect(h.model.doGenerate(input)).rejects.toBeInstanceOf(Error); expect(calls).toBe(0); expect(f.events).toEqual([]); expect(f.count()).toBe(0);
  });
  it("accepts SDK optional undefined fields but denies unknown own __proto__ before projection", async () => {
    const f = fixture(); const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r); const input = params(); Object.assign(input, { headers: undefined, tools: undefined, temperature: undefined });
    await h.model.doGenerate(input); expect(f.count()).toBe(1);
    const other = fixture(); const o = governGatewayLanguageModel(other.model, other.composition, other.b, other.r);
    const hostile = params(); Object.defineProperty(hostile, "__proto__", { value: { hidden: true }, enumerable: true });
    await expect(o.model.doGenerate(hostile)).rejects.toBeInstanceOf(Error); expect(other.count()).toBe(0);
  });
  it("supports allowed scalar settings while rejecting output/context bounds", async () => {
    const f = fixture(); const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r);
    await h.model.doGenerate({ ...params(), temperature: 0.2, seed: 3 }); expect(f.nativeCalls[0]).toMatchObject({ temperature: 0.2, seed: 3 });
    const n = fixture(); const nh = governGatewayLanguageModel(n.model, n.composition, n.b, n.r); await expect(nh.model.doGenerate({ ...params(), maxOutputTokens: 65 })).rejects.toMatchObject({ code: "OUTPUT_BOUND_EXCEEDED" }); expect(n.count()).toBe(0);
  });
  it("unsupported Responses evidence, wrong profile, expired proof and alternate provider deny before closure", () => {
    const f = fixture(); const responses = structuredClone(f.r); (responses.snapshot as unknown as { nativeInterface: string }).nativeInterface = "responses";
    expect(() => governGatewayLanguageModel(f.model, f.composition, f.b, responses)).toThrow();
    const stale = structuredClone(f.r); stale.dispatchEvidence = { ...stale.dispatchEvidence, expiresAt: 1 }; expect(() => governGatewayLanguageModel(f.model, f.composition, f.b, stale)).toThrow();
    expect(() => governGatewayLanguageModel({ ...f.model, provider: "openai.responses" }, f.composition, f.b, f.r)).toThrow(); expect(f.events).toEqual([]);
  });
  it("captures known charge durably before revocation withholds current attachment", async () => {
    const f = fixture(); const capture = f.composition.terminalSink.capture; f.composition.terminalSink.capture = async (e) => { const result = await capture(e); f.revoke(); return result; };
    const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r); await expect(h.model.doGenerate(params())).rejects.toMatchObject({ code: "TERMINAL_RESULT_WITHHELD" }); expect(f.receipts).toHaveLength(1); expect(f.events).toEqual(["admit", "checkpoint", "native", "capture", "attach"]);
  });
  it("missing durable capture withholds output, retains checkpoint and never assumes admin recovery", async () => {
    const f = fixture(); f.captureFail(); const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r);
    await expect(h.model.doGenerate(params())).rejects.toMatchObject({ code: "TERMINAL_CAPTURE_PENDING" }); expect(f.events).toEqual(["admit", "checkpoint", "native", "capture"]); expect(f.receipts).toEqual([]);
    await expect(h.model.doGenerate(params())).rejects.toMatchObject({ code: "UNCERTAIN_OR_INFLIGHT" });
  });
  it.each([undefined, -1, "Infinity", "not-money"])("unqualified cost %s is unavailable, never zero", async (cost) => {
    const f = fixture(); const body = raw(); if (cost === undefined) { delete (body.usage as { cost?: unknown }).cost; } else { body.usage.cost = cost; } f.model.doGenerate = async () => generated("answer", body); const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r);
    await expect(h.model.doGenerate(params())).rejects.toMatchObject({ code: "TERMINAL_RESULT_WITHHELD" }); const receipt = JSON.parse(f.receipts[0]!); expect(receipt.costSource).toBe("unavailable"); expect(receipt).not.toHaveProperty("aggregateCostUsd");
  });
  it("root currency/aggregate rule unavailable retains cost even with a numeric field", async () => {
    const f = fixture(); f.r.dispatchEvidence = { ...f.r.dispatchEvidence, terminalCost: "unavailable" }; const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r); await expect(h.model.doGenerate(params())).rejects.toMatchObject({ code: "TERMINAL_RESULT_WITHHELD" }); expect(JSON.parse(f.receipts[0]!).costSource).toBe("unavailable");
  });
  it("decimal/outward IEEE conversion cannot underestimate or accept exponent/NaN", () => {
    expect(conservativeUsdDecimal("0.0000001")).toBe("0.0000001"); expect(conservativeUsdDecimal(0.0005)).toBe("0.000501"); expect(conservativeUsdDecimal(Number.MIN_VALUE)).toBe("0.000001");
    expect(conservativeUsdDecimal("1e-6")).toBeUndefined(); expect(conservativeUsdDecimal(NaN)).toBeUndefined(); expect(conservativeUsdDecimal(-0)).toBeUndefined(); expect(conservativeUsdDecimal(Number.MAX_VALUE)).toBeUndefined();
  });
  it("single owned stream drains raw terminal and strips raw/reasoning, visibility precedes delivery", async () => {
    const f = fixture(); const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r); const result = await h.model.doStream(params()); const reader = result.stream.getReader(); const parts: LanguageModelV4StreamPart[] = [];
    for (;;) { const item = await reader.read(); if (item.done) break; parts.push(item.value); if (item.value.type === "text-delta") expect(f.events).toContain("visible"); }
    await h.lifecycle.complete(); expect(parts.map((x) => x.type)).toEqual(["text-start", "text-delta", "text-end", "finish"]); expect(JSON.stringify(parts)).not.toContain("SECRET"); expect(f.nativeCalls[0]!.includeRawChunks).toBe(true); expect(f.receipts).toHaveLength(1);
  });
  it("synthetic finish/EOF without raw provider terminal never records a receipt", async () => {
    const f = fixture(); f.model.doStream = async () => ({ stream: f.streamParts([{ type: "finish", finishReason: { unified: "stop", raw: "stop" }, usage: generated().usage }]) });
    const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r); const result = await h.model.doStream(params()); await expect(result.stream.getReader().read()).rejects.toMatchObject({ code: "UNQUALIFIED_TERMINAL" }); await expect(h.lifecycle.complete()).rejects.toMatchObject({ code: "UNQUALIFIED_TERMINAL" }); expect(f.receipts).toEqual([]);
  });
  it("observer unsubscribe still drains and durably captures once", async () => {
    const f = fixture(); const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r); const result = await h.model.doStream(params()); await result.stream.cancel(); await h.lifecycle.complete(); expect(f.receipts).toHaveLength(1);
  });
  it("delivery revocation still drains to a known terminal and preserves charge", async () => {
    const f = fixture(); f.revoke(); const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r); const result = await h.model.doStream(params()); await expect(result.stream.getReader().read()).rejects.toMatchObject({ code: "DELIVERY_AUTHORITY_REVOKED" });
    await expect(h.lifecycle.complete()).rejects.toBeInstanceOf(Error); expect(f.receipts.length).toBeGreaterThan(0); expect(f.receipts.every((r) => !r.includes("SECRET_REASONING"))).toBe(true);
  });
  it("owner cancellation before call denies native dispatch", async () => {
    const f = fixture(); const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r); h.lifecycle.cancel(); await expect(h.model.doGenerate(params())).rejects.toMatchObject({ code: "RUN_CANCELLED" }); expect(f.count()).toBe(0); expect(f.events).toEqual([]);
  });
  it("owned cancellation after connection has honest unknown liability without fake terminal", async () => {
    const f = fixture(); f.model.doStream = async (input) => ({ stream: new ReadableStream({ start(c) { input.abortSignal!.addEventListener("abort", () => c.error(new Error("abort")), { once: true }); } }) });
    const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r); const result = await h.model.doStream(params()); const observation = result.stream.getReader().read(); h.lifecycle.cancel(); await expect(observation).rejects.toMatchObject({ code: "STREAM_INTERRUPTED" }); await expect(h.lifecycle.complete()).rejects.toMatchObject({ code: "STREAM_INTERRUPTED" }); expect(f.receipts).toEqual([]);
  });
  it("single embedding value preserves profile/range and rejects batch/options/dimensions before dispatch", async () => {
    const f = fixture(true); let count = 0; const calls: string[][] = []; const vector = Array.from({ length: 1536 }, () => 0.25);
    const model: EmbeddingModelV4 = { specificationVersion: "v4", modelId: DEFAULT_EMBEDDING_PROFILE.modelId, provider: "convexGateway.embedding", maxEmbeddingsPerCall: 512, supportsParallelCalls: true,
      doEmbed: async (input) => { count++; calls.push(input.values); return { embeddings: [vector], warnings: [], response: { body: { id: "embed-receipt", model: DEFAULT_EMBEDDING_PROFILE.modelId, data: [{ embedding: vector }], usage: { prompt_tokens: 1, cost: "0.000001" } } } }; } };
    const h = governGatewayEmbeddingModel(model, f.composition, { ...f.b, ordinal: 7 }, f.r); expect(h.model.maxEmbeddingsPerCall).toBe(1); const result = await h.model.doEmbed({ values: [" e\u0301\r\n "] }); expect(calls).toEqual([["é"]]); expect(result.embeddings[0]).toHaveLength(1536); expect(f.receipts).toHaveLength(1);
    const other = fixture(true); const o = governGatewayEmbeddingModel(model, other.composition, other.b, other.r); await expect(o.model.doEmbed({ values: ["a", "b"] })).rejects.toMatchObject({ code: "EMBEDDING_VALUE_BOUND" });
    await expect(o.model.doEmbed({ values: ["a"], providerOptions: { openaiCompatible: { dimensions: 10 } } })).rejects.toMatchObject({ code: "UNSUPPORTED_NATIVE_FIELD" }); expect(count).toBe(1);
    const wrong = structuredClone(other.r); (wrong.snapshot.semanticProfile as { dimensions: number }).dimensions = 3; expect(() => governGatewayEmbeddingModel(model, other.composition, other.b, wrong)).toThrow();
  });
  it("official compatible provider injected-fetch fixture preserves admitted body and output limit", async () => {
    const f = fixture(); const bodies: unknown[] = [];
    const provider = createOpenAICompatible({ name: "convexGateway", baseURL: "https://offline.invalid/v1", fetch: async (_url, init) => { bodies.push(JSON.parse(init!.body as string)); return new Response(JSON.stringify(raw()), { status: 200, headers: { "content-type": "application/json" } }); } });
    const h = governGatewayLanguageModel(provider(f.r.snapshot.modelId), f.composition, f.b, f.r); await h.model.doGenerate(params()); expect(bodies).toHaveLength(1); expect(bodies[0]).toMatchObject({ model: f.r.snapshot.modelId, messages: [{ role: "user", content: "hello" }], max_tokens: 16 }); expect(tokenLookup).not.toHaveBeenCalled();
  });
  it("official Responses injected-fetch fixture documents separate store:false/output mapping without governed readiness", async () => {
    const bodies: unknown[] = []; const provider = createOpenAI({ apiKey: "offline-placeholder", baseURL: "https://offline.invalid/v1", fetch: async (_u, init) => { bodies.push(JSON.parse(init!.body as string)); return new Response(JSON.stringify({ id: "response", object: "response", created_at: 1, model: "gpt-4o-mini", output: [], usage: { input_tokens: 1, output_tokens: 0, total_tokens: 1 } }), { status: 200, headers: { "content-type": "application/json" } }); } });
    await provider.responses("gpt-4o-mini").doGenerate({ ...params(), providerOptions: { openai: { store: false } } }); expect(bodies[0]).toMatchObject({ store: false, max_output_tokens: 16 }); expect(tokenLookup).not.toHaveBeenCalled();
  });
  it.each([true, false])("official compatible SSE terminal=%s distinguishes genuine raw terminal from EOF flush", async (hasTerminal) => {
    const f = fixture(); const bodies: unknown[] = [];
    const chunks = [{ id: "convex-receipt", model: f.r.snapshot.modelId, choices: [{ index: 0, delta: { content: "answer" }, finish_reason: null }] },
      ...(hasTerminal ? [{ id: "convex-receipt", model: f.r.snapshot.modelId, choices: [{ index: 0, delta: {}, finish_reason: "stop" }], usage: raw().usage }] : [])];
    const provider = createOpenAICompatible({ name: "convexGateway", baseURL: "https://offline.invalid/v1", fetch: async (_u, init) => {
      bodies.push(JSON.parse(init!.body as string)); return new Response(chunks.map((c) => `data: ${JSON.stringify(c)}\n\n`).join("") + "data: [DONE]\n\n", { headers: { "content-type": "text/event-stream" } });
    } });
    const h = governGatewayLanguageModel(provider(f.r.snapshot.modelId), f.composition, f.b, f.r); const result = await h.model.doStream(params()); const reader = result.stream.getReader();
    const collect = async () => { const parts = []; for (;;) { const item = await reader.read(); if (item.done) return parts; parts.push(item.value); } };
    if (hasTerminal) { expect((await collect()).map((p) => p.type)).toEqual(["text-start", "text-delta", "text-end", "finish"]); await h.lifecycle.complete(); expect(f.receipts).toHaveLength(1); }
    else { await expect(collect()).rejects.toMatchObject({ code: "UNQUALIFIED_TERMINAL" }); await expect(h.lifecycle.complete()).rejects.toMatchObject({ code: "UNQUALIFIED_TERMINAL" }); expect(f.receipts).toEqual([]); }
    expect(bodies[0]).toMatchObject({ stream: true, max_tokens: 16 }); expect(tokenLookup).not.toHaveBeenCalled();
  });
  it("official compatible embedding transforms a single normalized default-profile child", async () => {
    const f = fixture(true); const bodies: unknown[] = []; const vector = Array.from({ length: 1536 }, () => 0.25);
    const provider = createOpenAICompatible({ name: "convexGateway", baseURL: "https://offline.invalid/v1", fetch: async (_u, init) => {
      bodies.push(JSON.parse(init!.body as string)); return new Response(JSON.stringify({ id: "embed-receipt", model: DEFAULT_EMBEDDING_PROFILE.modelId, data: [{ index: 0, embedding: vector }], usage: { prompt_tokens: 1, total_tokens: 1, cost: "0.000001" } }), { headers: { "content-type": "application/json" } });
    } });
    const h = governGatewayEmbeddingModel(provider.embeddingModel(DEFAULT_EMBEDDING_PROFILE.modelId), f.composition, f.b, f.r);
    const result = await h.model.doEmbed({ values: [" e\u0301 "] }); expect(result.embeddings[0]).toHaveLength(1536); expect(bodies[0]).toMatchObject({ model: DEFAULT_EMBEDDING_PROFILE.modelId, input: ["é"] }); expect(f.receipts).toHaveLength(1); expect(tokenLookup).not.toHaveBeenCalled();
  });
  it("stream terminal capture failure remains pending and cannot trigger another native invocation", async () => {
    const f = fixture(); f.captureFail(); const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r); const result = await h.model.doStream(params());
    const reader = result.stream.getReader(); const consume = async () => { for (;;) { const item = await reader.read(); if (item.done) return; } };
    await expect(consume()).rejects.toMatchObject({ code: "TERMINAL_CAPTURE_PENDING" }); await expect(h.lifecycle.complete()).rejects.toMatchObject({ code: "TERMINAL_CAPTURE_PENDING" });
    await expect(h.model.doStream(params())).rejects.toMatchObject({ code: "UNCERTAIN_OR_INFLIGHT" }); expect(f.count()).toBe(1); expect(f.events.filter((e) => e === "capture")).toHaveLength(1); expect(f.events).not.toContain("settle");
  });

  it.each(["model", "input", "output"])("native %s qualification overrun preserves complete charge and withholds result", async (kind) => {
    const f = fixture(); const body = raw(); if (kind === "model") body.model = "openai/unqualified-model";
    if (kind === "input") body.usage.prompt_tokens = 100; if (kind === "output") body.usage.completion_tokens = 100;
    f.model.doGenerate = async () => generated("answer", body); const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r);
    await expect(h.model.doGenerate(params())).rejects.toMatchObject({ code: "QUALIFICATION_OVERRUN" }); expect(f.receipts).toHaveLength(1); expect(JSON.parse(f.receipts[0]!).aggregateCostUsd).toBe("0.0005"); expect(f.events).not.toContain("attach"); expect(f.events).not.toContain("visible");
  });

  it("owner retries retained sanitized terminal persistence without inference or unauthorized settlement", async () => {
    const f = fixture(); f.captureFail(); const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r);
    await expect(h.model.doGenerate(params())).rejects.toMatchObject({ code: "TERMINAL_CAPTURE_PENDING" }); await expect(h.lifecycle.complete()).rejects.toMatchObject({ code: "TERMINAL_CAPTURE_PENDING" });
    f.revoke(); f.captureResume(); expect(await h.lifecycle.retryPendingTerminalEvidence()).toBe(true); expect(await h.lifecycle.retryPendingTerminalEvidence()).toBe(false);
    expect(f.receipts).toHaveLength(1); expect(f.count()).toBe(1); expect(f.events).not.toContain("settle"); expect(f.receipts[0]).not.toContain("SECRET_REASONING"); await h.lifecycle.complete();
  });

  it("owned stream deadline covers initial connection, not just reader draining", async () => {
    const f = fixture(); f.model.doStream = async (input) => new Promise((_resolve, reject) => {
      input.abortSignal!.addEventListener("abort", () => reject(new Error("offline connection deadline")), { once: true });
    });
    const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r); await expect(h.model.doStream(params())).rejects.toMatchObject({ code: "MODEL_INTERRUPTED" });
    expect(f.receipts).toEqual([]); expect(f.events.filter((e) => e === "checkpoint")).toHaveLength(1);
    await expect(h.model.doStream(params())).rejects.toMatchObject({ code: "RUN_CANCELLED" });
  });

});

function gate<T>() {
  let resolve!: (value: T) => void; let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}
const pause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
async function collectParts(stream: ReadableStream<LanguageModelV4StreamPart>) {
  const parts: LanguageModelV4StreamPart[] = []; const reader = stream.getReader();
  try { for (;;) { const item = await reader.read(); if (item.done) break; parts.push(item.value); } } catch { /* Typed failure is checked independently via owner complete. */ }
  finally { reader.releaseLock(); }
  return parts;
}

describe("C2 owned cancellation and finite RPC lifetime", () => {
  it("cancel during paused visibility suppresses every subsequent part while buffered terminal charge is captured", async () => {
    const f = fixture(); const entered = gate<void>(); const release = gate<void>(); const prior = f.composition.ledger.markVisible;
    f.composition.ledger.markVisible = async (args) => { await prior(args); entered.resolve(); await release.promise; return { recorded: true }; };
    const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r); const result = await h.model.doStream(params());
    await entered.promise; h.lifecycle.cancel(); release.resolve();
    const parts = await collectParts(result.stream); await h.lifecycle.complete().catch(() => undefined);
    expect(parts).toEqual([]); expect(f.receipts).toHaveLength(1); expect(f.count()).toBe(1); expect(JSON.parse(f.receipts[0]!).aggregateCostUsd).toBe("0.0005");
  });
  it("deadline bounds an unreleased authority RPC; late completion cannot reopen the observer", async () => {
    jest.useFakeTimers();
    try {
    const f = fixture(); f.composition.ownedTiming = shortOwnedTiming;
    f.r.snapshot = { ...f.r.snapshot, limits: { ...f.r.snapshot.limits, timeoutMs: 20 } };
    const entered = gate<void>(); const release = gate<void>(); f.composition.ledger.markVisible = async () => { entered.resolve(); await release.promise; return { recorded: true }; };
    const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r); const result = await h.model.doStream(params()); await entered.promise;
    let completed = false; const completion = h.lifecycle.complete().then(() => { completed = true; }, () => { completed = true; });
    await jest.advanceTimersByTimeAsync(70); const finishedAtDeadline = completed; release.resolve(); const parts = await collectParts(result.stream); await completion;
    expect(h.lifecycle.signal.aborted).toBe(true); expect({ finishedAtDeadline, parts }).toEqual({ finishedAtDeadline: true, parts: [] });
    expect(f.receipts).toHaveLength(1); expect(f.count()).toBe(1);
    } finally { jest.useRealTimers(); }
  });
});

const shortOwnedTiming = { terminalObservationMs: 20, terminalPersistenceMs: 20, cleanupMs: 20 };
describe("C2 finite terminal persistence and retained RPC outcomes", () => {
  it("slow capture is bounded; persistence retry joins its original flight and a late ack causes no second capture or inference", async () => {
    const f = fixture(); f.composition.ownedTiming = shortOwnedTiming; const entered = gate<void>(); const release = gate<void>(); const prior = f.composition.terminalSink.capture; let calls = 0;
    f.composition.terminalSink.capture = async (e) => { calls++; entered.resolve(); await release.promise; return prior(e); };
    const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r); const operation = h.model.doGenerate(params()); const rejected = expect(operation).rejects.toMatchObject({ code: "TERMINAL_CAPTURE_PENDING" });
    await entered.promise; await rejected; expect(h.lifecycle.pendingWork().capture).toBe(1); expect(f.receipts).toEqual([]);
    await expect(h.lifecycle.retryPendingTerminalEvidence()).rejects.toMatchObject({ code: "TERMINAL_CAPTURE_PENDING" }); expect(calls).toBe(1);
    await expect(h.model.doGenerate(params())).rejects.toMatchObject({ code: "UNCERTAIN_OR_INFLIGHT" }); expect(f.count()).toBe(1);
    release.resolve(); await pause(0); expect(await h.lifecycle.retryPendingTerminalEvidence()).toBe(false); expect(await h.lifecycle.retryPendingTerminalEvidence()).toBe(false);
    expect(calls).toBe(1); expect(f.receipts).toHaveLength(1); expect(h.lifecycle.pendingWork().capture).toBe(0); expect(f.events).not.toContain("settle"); await h.lifecycle.complete();
  });
  it("late capture rejection is handled; exact idempotent retry does not duplicate persisted charge evidence", async () => {
    const f = fixture(); f.composition.ownedTiming = shortOwnedTiming; const entered = gate<void>(); const release = gate<void>(); const attempted: string[] = []; const stored = new Set<string>(); let calls = 0; const unhandled: unknown[] = [];
    const onUnhandled = (error: unknown) => { unhandled.push(error); }; process.on("unhandledRejection", onUnhandled);
    f.composition.terminalSink.capture = async (e) => {
      calls++; attempted.push(e.receiptCanonical); stored.add(e.receiptCanonical);
      if (calls === 1) { entered.resolve(); await release.promise; throw new Error("late private persistence detail"); }
      return { evidenceId: "same-evidence" };
    };
    try {
      const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r); const operation = h.model.doGenerate(params()); const rejected = expect(operation).rejects.toMatchObject({ code: "TERMINAL_CAPTURE_PENDING" });
      await entered.promise; await rejected; release.resolve(); await pause(0);
      expect(await h.lifecycle.retryPendingTerminalEvidence()).toBe(true); expect(attempted).toHaveLength(2); expect(attempted[0]).toBe(attempted[1]); expect(stored.size).toBe(1);
      expect(unhandled).toEqual([]); expect(f.count()).toBe(1); expect(f.events).not.toContain("settle"); await h.lifecycle.complete();
    } finally { process.off("unhandledRejection", onUnhandled); }
  });
  it("slow settlement is bounded after durable capture; late commit returns no output and is never automatically repeated", async () => {
    const f = fixture(); f.composition.ownedTiming = shortOwnedTiming; const entered = gate<void>(); const release = gate<void>(); const prior = f.composition.ledger.attachTerminalResult; let calls = 0; let outputs = 0;
    f.composition.ledger.attachTerminalResult = async (args) => { calls++; entered.resolve(); await release.promise; return prior(args); };
    const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r); const operation = h.model.doGenerate(params()).then((result) => { outputs++; return result; }); const rejected = expect(operation).rejects.toMatchObject({ code: "TERMINAL_RECONCILIATION_PENDING" });
    await entered.promise; await rejected; await expect(h.lifecycle.complete()).rejects.toMatchObject({ code: "CLEANUP_PENDING" });
    expect(f.receipts).toHaveLength(1); expect(h.lifecycle.pendingWork().settlement).toBe(1); release.resolve(); await pause(0);
    expect(outputs).toBe(0); expect(calls).toBe(1); expect(f.events.filter((x) => x === "attach")).toHaveLength(1); expect(await h.lifecycle.retryPendingTerminalEvidence()).toBe(false); await h.lifecycle.complete();
    await expect(h.model.doGenerate(params())).rejects.toMatchObject({ code: "UNCERTAIN_OR_INFLIGHT" }); expect(f.count()).toBe(1);
  });
  it("late settlement failure stays reconciliation pending with sanitized error and no unhandled rejection", async () => {
    const f = fixture(); f.composition.ownedTiming = shortOwnedTiming; const entered = gate<void>(); const release = gate<void>(); const unhandled: unknown[] = []; let calls = 0;
    const onUnhandled = (error: unknown) => { unhandled.push(error); }; process.on("unhandledRejection", onUnhandled);
    f.composition.ledger.attachTerminalResult = async () => { calls++; entered.resolve(); await release.promise; throw new Error("SECRET_REMOTE_SETTLEMENT"); };
    try {
      const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r); const operation = h.model.doGenerate(params()); const rejected = expect(operation).rejects.toMatchObject({ code: "TERMINAL_RECONCILIATION_PENDING", message: "Governed model call did not complete for delivery." });
      await entered.promise; await rejected; release.resolve(); await pause(0); await expect(h.lifecycle.complete()).rejects.toMatchObject({ code: "TERMINAL_RECONCILIATION_PENDING" });
      expect(unhandled).toEqual([]); expect(f.receipts).toHaveLength(1); expect(calls).toBe(1); expect(f.count()).toBe(1); expect(h.lifecycle.pendingWork().settlement).toBe(0);
    } finally { process.off("unhandledRejection", onUnhandled); }
  });
  it("cancel during capture retains full charge and never issues private attachment", async () => {
    const f = fixture(); const entered = gate<void>(); const release = gate<void>(); const prior = f.composition.terminalSink.capture;
    f.composition.terminalSink.capture = async (args) => { const result = await prior(args); entered.resolve(); await release.promise; return result; };
    const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r); const operation = h.model.doGenerate(params()); const rejected = expect(operation).rejects.toMatchObject({ code: "RUN_CANCELLED" });
    await entered.promise; h.lifecycle.cancel(); release.resolve(); await rejected;
    expect(f.accounting).toEqual({ settledUnits: 500, uncertainUnits: 0, activeSlots: 0, attached: undefined, outputVisible: false });
    expect(f.attachments).toEqual([]); expect(f.count()).toBe(1);
  });
  it("cancel while settlement is paused fences final output even when the issued current-authority RPC later succeeds", async () => {
    const f = fixture(); const entered = gate<void>(); const release = gate<void>(); const prior = f.composition.ledger.attachTerminalResult; let outputs = 0;
    f.composition.ledger.attachTerminalResult = async (args) => { const result = await prior(args); entered.resolve(); await release.promise; return result; };
    const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r); const operation = h.model.doGenerate(params()).then((result) => { outputs++; return result; }); const rejected = expect(operation).rejects.toMatchObject({ code: "RUN_CANCELLED" });
    await entered.promise; h.lifecycle.cancel(); release.resolve(); await rejected;
    expect(outputs).toBe(0); expect(f.receipts).toHaveLength(1); expect(f.events.filter((x) => x === "attach")).toHaveLength(1); expect(f.count()).toBe(1);
  });
  it("observed genuine terminal is captured when EOF and native cancel never finish; cleanup remains finite", async () => {
    // Keep the 100 ms bound independent of OS timer coalescing across
    // successive observation and cleanup deadlines on Windows.
    jest.useFakeTimers({ doNotFake: ["nextTick", "queueMicrotask", "setImmediate"] });
    try {
      const f = fixture(); f.composition.ownedTiming = shortOwnedTiming; f.r.snapshot = { ...f.r.snapshot, limits: { ...f.r.snapshot.limits, timeoutMs: 20 } }; const canceled = gate<void>();
      f.model.doStream = async () => ({ stream: new ReadableStream<LanguageModelV4StreamPart>({ start(c) {
        c.enqueue({ type: "raw", rawValue: { id: "convex-receipt", model: f.r.snapshot.modelId, choices: [{ finish_reason: "stop" }], usage: raw().usage } });
      }, cancel: () => canceled.promise }) });
      const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r); const result = await h.model.doStream(params()); let completed = false;
      const completion = h.lifecycle.complete().then(() => { completed = true; }, () => { completed = true; }); const collection = collectParts(result.stream);
      await jest.advanceTimersByTimeAsync(100); expect(completed).toBe(true); expect(await collection).toEqual([]); expect(f.receipts).toHaveLength(1); expect(JSON.parse(f.receipts[0]!).aggregateCostUsd).toBe("0.0005");
      expect(h.lifecycle.pendingWork().cleanup).toBe(1); canceled.resolve(); await completion; await jest.advanceTimersByTimeAsync(0); expect(h.lifecycle.pendingWork().cleanup).toBe(0);
    } finally { jest.useRealTimers(); }
  });
  it("late authority rejection after its deadline remains handled and cannot reopen stream delivery", async () => {
    const f = fixture(); f.r.snapshot = { ...f.r.snapshot, limits: { ...f.r.snapshot.limits, timeoutMs: 20 } }; const entered = gate<void>(); const release = gate<void>(); const unhandled: unknown[] = [];
    const onUnhandled = (error: unknown) => { unhandled.push(error); }; process.on("unhandledRejection", onUnhandled);
    f.composition.ledger.markVisible = async () => { entered.resolve(); await release.promise; throw new Error("LATE_AUTHORITY_FAILURE"); };
    try {
      const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r); const result = await h.model.doStream(params()); await entered.promise; const parts = collectParts(result.stream);
      await h.lifecycle.complete().catch(() => undefined); release.resolve(); await pause(0);
      expect(await parts).toEqual([]); expect(unhandled).toEqual([]); expect(f.receipts).toHaveLength(1); expect(h.lifecycle.pendingWork().authority).toBe(0);
    } finally { process.off("unhandledRejection", onUnhandled); }
  });
  it("server timing cannot create an unbounded observation, persistence or cleanup phase", () => {
    const f = fixture(); f.composition.ownedTiming = { ...shortOwnedTiming, terminalPersistenceMs: Infinity };
    expect(() => governGatewayLanguageModel(f.model, f.composition, f.b, f.r)).toThrow(); expect(f.events).toEqual([]); expect(f.count()).toBe(0);
  });
});

describe("C2 initial native hook ownership", () => {
  it("complete joins a native connection that ignores abort through its finite observation window", async () => {
    const f = fixture(); f.composition.ownedTiming = shortOwnedTiming; f.r.snapshot = { ...f.r.snapshot, limits: { ...f.r.snapshot.limits, timeoutMs: 20 } }; const entered = gate<void>(); const release = gate<void>();
    f.model.doStream = async () => { entered.resolve(); await release.promise; throw new Error("LATE_NATIVE_FAILURE"); };
    const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r); const operation = h.model.doStream(params()); const rejected = expect(operation).rejects.toMatchObject({ code: "MODEL_INTERRUPTED" }); await entered.promise;
    let completed = false; const completion = h.lifecycle.complete().then(() => { completed = true; }, () => { completed = true; });
    await pause(5); expect(completed).toBe(false); await rejected; await completion; expect(completed).toBe(true); expect(h.lifecycle.pendingWork().native).toBe(1); expect(f.receipts).toEqual([]);
    release.resolve(); await pause(0); expect(h.lifecycle.pendingWork().native).toBe(0);
  });
  it("complete joins a drain added after an already-owned native connection resolves", async () => {
    const f = fixture(); const entered = gate<void>(); const release = gate<void>(); const terminal = gate<void>();
    f.model.doStream = async () => { entered.resolve(); await release.promise; return { stream: new ReadableStream<LanguageModelV4StreamPart>({ async start(c) {
      await terminal.promise; c.enqueue({ type: "raw", rawValue: { id: "convex-receipt", model: f.r.snapshot.modelId, choices: [{ finish_reason: "stop" }], usage: raw().usage } }); c.close();
    } }) }; };
    const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r); const operation = h.model.doStream(params()); await entered.promise;
    let completed = false; const completion = h.lifecycle.complete().then(() => { completed = true; }, () => { completed = true; }); release.resolve(); const result = await operation;
    await pause(5); expect(completed).toBe(false); terminal.resolve(); await completion; await collectParts(result.stream); expect(completed).toBe(true); expect(f.receipts).toHaveLength(1);
  });
});

describe("original terminal capture and attachment share a single persistence deadline", () => {
  it("the default window accommodates capture retry latency plus attachment without another inference", async () => {
    const f = fixture(); f.r.snapshot = { ...f.r.snapshot, limits: { ...f.r.snapshot.limits, timeoutMs: 10000 } };
    const capture = f.composition.terminalSink.capture, attach = f.composition.ledger.attachTerminalResult;
    // Two transaction waits model the observed OCC capture retry. Their total
    // exceeds the former one-second window before attachment even begins.
    f.composition.terminalSink.capture = async args => { await pause(650); await pause(650); return capture(args); };
    f.composition.ledger.attachTerminalResult = async args => { await pause(300); return attach(args); };
    const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r);
    const result = await h.model.doGenerate(params()); await h.lifecycle.complete();
    expect(result.content).toEqual([{ type: "text", text: "answer" }]);
    expect(f.count()).toBe(1); expect(f.receipts).toHaveLength(1); expect(f.attachments).toHaveLength(1);
    expect(f.accounting).toMatchObject({ settledUnits: 500, uncertainUnits: 0, activeSlots: 0, outputVisible: true });
    expect(h.lifecycle.pendingWork()).toEqual({ authority: 0, capture: 0, settlement: 0, native: 0, reader: 0, cleanup: 0 });
  });
  it("the default total deadline is not restarted after slow capture; unresolved cleanup stays finite", async () => {
    jest.useFakeTimers({ now: 1000 });
    const f = fixture(); f.r.snapshot = { ...f.r.snapshot, limits: { ...f.r.snapshot.limits, timeoutMs: 10000 } };
    const entered = gate<void>(), release = gate<void>(), capture = f.composition.terminalSink.capture;
    let attachmentCalls = 0, outputs = 0;
    f.composition.terminalSink.capture = async args => { await pause(1200); return capture(args); };
    f.composition.ledger.attachTerminalResult = async () => { attachmentCalls++; entered.resolve(); await release.promise; return { attached: true, resultWithheld: false }; };
    const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r);
    try {
      const operation = h.model.doGenerate(params()).then(result => { outputs++; return result; });
      const rejected = expect(operation).rejects.toMatchObject({ code: "TERMINAL_RECONCILIATION_PENDING" });
      await jest.advanceTimersByTimeAsync(1200); await entered.promise;
      await jest.advanceTimersByTimeAsync(3799); expect(outputs).toBe(0); expect(h.lifecycle.pendingWork().settlement).toBe(1);
      await jest.advanceTimersByTimeAsync(1); await rejected;
      let completed = false;
      const completion = h.lifecycle.complete().finally(() => { completed = true; });
      const unresolved = expect(completion).rejects.toMatchObject({ code: "CLEANUP_PENDING" });
      await jest.advanceTimersByTimeAsync(99); expect(completed).toBe(false);
      await jest.advanceTimersByTimeAsync(1); await unresolved;
      expect(h.lifecycle.pendingWork().settlement).toBe(1); expect(f.accounting.settledUnits).toBe(500);
      expect(f.receipts).toHaveLength(1); expect(attachmentCalls).toBe(1); expect(f.count()).toBe(1);
      release.resolve(); await jest.advanceTimersByTimeAsync(0); await h.lifecycle.complete();
      expect(outputs).toBe(0); expect(h.lifecycle.pendingWork().settlement).toBe(0);
      expect(await h.lifecycle.retryPendingTerminalAttachment()).toBeUndefined();
    } finally { release.resolve(); jest.useRealTimers(); }
  });
  it("complete joins an issued attachment that resolves inside its cleanup reserve without reopening delivery", async () => {
    const f = fixture(); f.composition.ownedTiming = { ...shortOwnedTiming, cleanupMs: 80 };
    const entered = gate<void>(), release = gate<void>(), attach = f.composition.ledger.attachTerminalResult;
    let outputs = 0, completed = false;
    f.composition.ledger.attachTerminalResult = async args => { entered.resolve(); await release.promise; return attach(args); };
    const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r);
    const operation = h.model.doGenerate(params()).then(result => { outputs++; return result; });
    const rejected = expect(operation).rejects.toMatchObject({ code: "TERMINAL_RECONCILIATION_PENDING" });
    await entered.promise; await rejected;
    const completion = h.lifecycle.complete().then(() => { completed = true; });
    try {
      await pause(5); expect(completed).toBe(false); expect(h.lifecycle.pendingWork().settlement).toBe(1);
      release.resolve(); await completion;
      expect(completed).toBe(true); expect(outputs).toBe(0); expect(f.count()).toBe(1);
      expect(f.receipts).toHaveLength(1); expect(f.attachments).toHaveLength(1);
      expect(h.lifecycle.pendingWork().settlement).toBe(0); expect(await h.lifecycle.retryPendingTerminalAttachment()).toBeUndefined();
    } finally { release.resolve(); await completion; }
  });
  it.each([
    { terminalObservationMs: 1001 }, { cleanupMs: 1001 }, { terminalPersistenceMs: 10001 },
    { terminalPersistenceMs: Infinity }, { terminalPersistenceMs: 0 },
  ])("rejects an out-of-bound owned timing before admission: %j", timing => {
    const f = fixture(); f.composition.ownedTiming = { ...shortOwnedTiming, ...timing };
    expect(() => governGatewayLanguageModel(f.model, f.composition, f.b, f.r)).toThrow();
    expect(f.events).toEqual([]); expect(f.count()).toBe(0);
  });
  it("permits the finite persistence cap without widening observation or cleanup caps", async () => {
    const f = fixture(); f.composition.ownedTiming = { ...shortOwnedTiming, terminalPersistenceMs: 10000 };
    const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r);
    expect((await h.model.doGenerate(params())).content).toEqual([{ type: "text", text: "answer" }]);
    await h.lifecycle.complete(); expect(f.receipts).toHaveLength(1); expect(f.count()).toBe(1);
  });
  it("capture consumes the budget and attachment receives only the remaining time", async () => {
    const f = fixture(); f.composition.ownedTiming = { ...shortOwnedTiming, terminalPersistenceMs: 80 };
    const release = gate<void>(); const entered = gate<void>(); const prior = f.composition.terminalSink.capture;
    f.composition.terminalSink.capture = async (args) => { await pause(50); return prior(args); };
    f.composition.ledger.attachTerminalResult = async () => { entered.resolve(); await release.promise; return { attached: true, resultWithheld: false }; };
    const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r); const start = Date.now();
    const operation = h.model.doGenerate(params()); const rejected = expect(operation).rejects.toMatchObject({ code: "TERMINAL_RECONCILIATION_PENDING" });
    await entered.promise; await rejected; expect(Date.now() - start).toBeLessThan(125);
    expect(f.accounting.settledUnits).toBe(500); expect(h.lifecycle.pendingWork().settlement).toBe(1);
    release.resolve(); await pause(0); expect(await h.lifecycle.retryPendingTerminalAttachment()).toBeUndefined(); expect(f.count()).toBe(1);
  });
});

describe("C2 replay and final stream output eligibility", () => {
  it("local cancellation cannot revive a stored replay disposition", async () => {
    const f = fixture(); f.disposition("replay"); const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r);
    await expect(h.model.doGenerate(params())).rejects.toMatchObject({ code: "REPLAY_AVAILABLE" }); h.lifecycle.cancel();
    await expect(h.lifecycle.consumeReplay()).rejects.toMatchObject({ code: "RUN_CANCELLED" }); expect(f.events).not.toContain("resolve"); expect(f.count()).toBe(0); expect(tokenLookup).not.toHaveBeenCalled();
  });
  it.each(["cancel", "deadline"])("%s during replay current-authority resolution suppresses late payload return", async (kind) => {
    const f = fixture(); f.disposition("replay"); f.r.snapshot = { ...f.r.snapshot, limits: { ...f.r.snapshot.limits, timeoutMs: 20 } }; const entered = gate<void>(); const release = gate<void>();
    f.composition.ledger.resolve = async () => { entered.resolve(); await release.promise; return f.r; };
    const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r); await expect(h.model.doGenerate(params())).rejects.toMatchObject({ code: "REPLAY_AVAILABLE" }); let outputs = 0;
    const replay = h.lifecycle.consumeReplay().then((result) => { outputs++; return result; }); const rejected = expect(replay).rejects.toMatchObject({ code: "RUN_CANCELLED" }); await entered.promise;
    if (kind === "cancel") h.lifecycle.cancel(); await rejected; release.resolve(); await pause(0); expect(outputs).toBe(0); expect(f.count()).toBe(0); expect(h.lifecycle.pendingWork().authority).toBe(0); expect(tokenLookup).not.toHaveBeenCalled();
  });
  it("cancel during final settlement preserves earlier eligible text but suppresses text-end and finish", async () => {
    const f = fixture(); const entered = gate<void>(); const release = gate<void>(); const prior = f.composition.ledger.attachTerminalResult;
    f.composition.ledger.attachTerminalResult = async (args) => { const result = await prior(args); entered.resolve(); await release.promise; return result; };
    const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r); const result = await h.model.doStream(params()); const reader = result.stream.getReader();
    expect((await reader.read()).value?.type).toBe("text-start"); expect((await reader.read()).value?.type).toBe("text-delta"); await entered.promise;
    h.lifecycle.cancel(); release.resolve(); const later: LanguageModelV4StreamPart[] = [];
    try { for (;;) { const part = await reader.read(); if (part.done) break; later.push(part.value); } } catch { /* Local output is closed. */ }
    await h.lifecycle.complete().catch(() => undefined); expect(later).toEqual([]); expect(f.receipts).toHaveLength(1); expect(f.events.filter((x) => x === "attach")).toHaveLength(1); expect(f.count()).toBe(1);
  });
});

const sourceIdentity = () => ({ sourceId: "source", sourceEventId: "event", sourceRevision: 1, contentHash: hash });
describe("accepted 35 source boundary scenarios against current product", () => {
  it.each([0, Number.MAX_SAFE_INTEGER + 1, -1, 1.5, NaN])("revision denied %s before effects", (sourceRevision) => {
    const f = fixture(); expect(() => governGatewayLanguageModel(f.model, f.composition, { ...f.b, source: { ...sourceIdentity(), sourceRevision } }, f.r)).toThrow(); expect(f.events).toEqual([]); expect(f.count()).toBe(0);
  });
  it.each([1, Number.MAX_SAFE_INTEGER])("revision accepted %s and retained in admission", async (sourceRevision) => {
    const f = fixture(); const source = { ...sourceIdentity(), sourceRevision };
    const h = governGatewayLanguageModel(f.model, f.composition, { ...f.b, source }, f.r); await h.model.doGenerate(params()); expect(f.admissions[0]!.source).toEqual(source); expect(f.accounting.attached).toBe(canonicalModelJson({ text: "answer" }));
  });
  it("current matching revision1 reaches attach with exact original reference and no fabricated source argument", async () => {
    const f = fixture(); const h = governGatewayLanguageModel(f.model, f.composition, { ...f.b, source: sourceIdentity() }, f.r); await h.model.doGenerate(params());
    expect(f.attachments).toEqual([{ reference, attemptId: "attempt", evidenceId: "durable-evidence", privateResultCanonical: canonicalModelJson({ text: "answer" }) }]); expect(f.accounting.settledUnits).toBe(500);
  });
  for (const key of ["sourceId", "sourceEventId"] as const) {
    it.each(["", " ", " source", "source ", "x".repeat(257), "\ud800"])(`${key} rejects %p before effects`, (value) => {
      const f = fixture(); expect(() => governGatewayLanguageModel(f.model, f.composition, { ...f.b, source: { ...sourceIdentity(), [key]: value } }, f.r)).toThrow(); expect(f.events).toEqual([]); expect(f.count()).toBe(0);
    });
    it(`${key} accepts256 UTF16 codeunits`, async () => {
      const f = fixture(); const source = { ...sourceIdentity(), [key]: "😀".repeat(128) }; const h = governGatewayLanguageModel(f.model, f.composition, { ...f.b, source }, f.r);
      await h.model.doGenerate(params()); expect(f.admissions[0]!.source).toEqual(source); expect(f.attachments).toHaveLength(1);
    });
  }
  it("getter denied without execution or effects", () => {
    const f = fixture(); let getters = 0; const source = sourceIdentity(); Object.defineProperty(source, "sourceId", { enumerable: true, get() { getters++; return "source"; } });
    expect(() => governGatewayLanguageModel(f.model, f.composition, { ...f.b, source }, f.r)).toThrow(); expect(getters).toBe(0); expect(f.events).toEqual([]);
  });
  it.each(["symbol", "nonenumerable", "extra", "prototype", "null", "array"])("descriptor rejects %s", (kind) => {
    const f = fixture(); let source: unknown = sourceIdentity();
    if (kind === "symbol") Object.defineProperty(source, Symbol("x"), { enumerable: true, value: 1 });
    if (kind === "nonenumerable") Object.defineProperty(source, "sourceId", { enumerable: false, value: "source" });
    if (kind === "extra") Object.assign(source as object, { extra: 1 });
    if (kind === "prototype") Object.setPrototypeOf(source, { hidden: 1 });
    if (kind === "null") source = null; if (kind === "array") source = [];
    expect(() => governGatewayLanguageModel(f.model, f.composition, { ...f.b, source } as GatewayBinding, f.r)).toThrow(); expect(f.events).toEqual([]);
  });
  it("detachment preserves all identity after caller mutation", async () => {
    const f = fixture(); const source = sourceIdentity(); const h = governGatewayLanguageModel(f.model, f.composition, { ...f.b, source }, f.r);
    Object.assign(source, { sourceId: "changed", sourceEventId: "changed", sourceRevision: 2, contentHash: "b".repeat(64) }); await h.model.doGenerate(params()); expect(f.admissions[0]!.source).toEqual(sourceIdentity());
  });
  it("source absence stays omitted through resolution and admission", async () => {
    const f = fixture(); const resolve = f.composition.ledger.resolve; const calls: unknown[] = []; f.composition.ledger.resolve = async (args) => { calls.push(args); return resolve(args); };
    const h = await createGovernedGatewayModel(f.composition, f.b); f.disposition("replay"); await expect((h.model as LanguageModelV4).doGenerate(params())).rejects.toMatchObject({ code: "REPLAY_AVAILABLE" });
    expect(calls[0]).not.toHaveProperty("source"); expect(f.admissions[0]).not.toHaveProperty("source");
  });
  it.each(["A".repeat(64), "a".repeat(63), "a".repeat(65), "not-hash"])("hash denied %s", (contentHash) => {
    const f = fixture(); expect(() => governGatewayLanguageModel(f.model, f.composition, { ...f.b, source: { ...sourceIdentity(), contentHash } }, f.r)).toThrow(); expect(f.events).toEqual([]);
  });
});

function hostileAck(kind: string, attach = false): unknown {
  let ack: unknown = attach ? { attached: true, resultWithheld: false } : { evidenceId: "evidence" };
  if (kind === "null") return null; if (kind === "array") return [];
  const key = attach ? "attached" : "evidenceId";
  if (kind === "getter") Object.defineProperty(ack, key, { enumerable: true, get() { throw new Error("GETTER_EXECUTED"); } });
  if (kind === "nonenumerable") Object.defineProperty(ack, key, { enumerable: false, value: attach ? true : "evidence" });
  if (kind === "symbol") Object.defineProperty(ack, Symbol("x"), { value: 1 });
  if (kind === "prototype") Object.setPrototypeOf(ack, { hidden: true });
  if (kind === "extra") Object.assign(ack as object, { extra: true });
  if (!attach) {
    if (kind === "unicode") ack = { evidenceId: "\ud800" }; if (kind === "overlength") ack = { evidenceId: "a".repeat(257) }; if (kind === "empty") ack = { evidenceId: "" }; if (kind === "whitespace") ack = { evidenceId: " evidence" };
    if (kind === "wrongtype") ack = { evidenceId: 1 };
    if (kind === "union") ack = { evidenceId: "e", state: "confirmed", overrun: false };
    if (kind === "cost") ack = { evidenceId: "e", state: "settled", overrun: false, settledCostUnits: Number.MAX_SAFE_INTEGER + 1 };
    if (kind === "undefined") ack = { evidenceId: "e", state: "settled", overrun: false, settledCostUnits: undefined };
    if (kind === "overrunType") ack = { evidenceId: "e", state: "settled", overrun: 0 };
  } else {
    if (kind === "wrongtype") ack = { attached: 1, resultWithheld: false };
    if (kind === "missing") ack = { attached: true };
    if (kind === "contradiction") ack = { attached: false, resultWithheld: false };
  }
  return ack;
}
describe("strict capture/attachment acknowledgment boundaries and persisted states", () => {
  it("required attach port fails before any resolve/native/token effect", async () => {
    const f = fixture(); const ledger = { ...f.composition.ledger, attachTerminalResult: undefined } as unknown as GatewayLedgerPort;
    await expect(createGovernedGatewayModel({ ...f.composition, ledger }, f.b)).rejects.toMatchObject({ code: "TERMINAL_ATTACHMENT_REQUIRED" }); expect(f.events).toEqual([]); expect(tokenLookup).not.toHaveBeenCalled();
  });
  it.each(["settled", "uncertain", "confirmed_rejected", "overrun"])("rich capture %s never guesses eligibility", async (kind) => {
    const f = fixture(); const prior = f.composition.terminalSink.capture;
    f.composition.terminalSink.capture = async (args) => { const ack = await prior(args); return { evidenceId: ack.evidenceId, state: kind === "overrun" ? "settled" : kind as "settled" | "uncertain" | "confirmed_rejected", overrun: kind === "overrun", settledCostUnits: 500 }; };
    const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r);
    if (kind === "settled") { expect((await h.model.doGenerate(params())).content).toEqual([{ type: "text", text: "answer" }]); expect(f.attachments).toHaveLength(1); }
    else { await expect(h.model.doGenerate(params())).rejects.toMatchObject({ code: kind === "overrun" ? "QUALIFICATION_OVERRUN" : "TERMINAL_RESULT_WITHHELD" }); expect(f.attachments).toEqual([]); }
    expect(f.accounting.settledUnits).toBe(500); expect(f.accounting.activeSlots).toBe(0);
  });
  it.each(["null", "array", "getter", "nonenumerable", "symbol", "prototype", "extra", "unicode", "overlength", "empty", "whitespace", "wrongtype", "union", "cost", "undefined", "overrunType"])("capture %s is retained for exact capture-only retry", async (kind) => {
    const f = fixture(); const tuples: unknown[] = []; let attempts = 0;
    f.composition.terminalSink.capture = async (args) => { tuples.push(args); attempts++; return hostileAck(kind) as { evidenceId: string }; };
    const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r); await expect(h.model.doGenerate(params())).rejects.toMatchObject({ code: "TERMINAL_CAPTURE_PENDING" });
    f.composition.terminalSink.capture = async (args) => { tuples.push(args); attempts++; return { evidenceId: "evidence" }; };
    // Capture is bound at construction; replacing the owner port does not change the retained adapter.
    await expect(h.lifecycle.retryPendingTerminalEvidence()).rejects.toMatchObject({ code: "TERMINAL_CAPTURE_PENDING" });
    expect(attempts).toBe(2); expect(tuples[0]).toEqual(tuples[1]); expect(f.attachments).toEqual([]); expect(await h.lifecycle.retryPendingTerminalAttachment()).toBeUndefined(); expect(f.count()).toBe(1);
  });
  it.each(["null", "array", "getter", "nonenumerable", "symbol", "prototype", "extra", "wrongtype", "missing", "contradiction"])("attachment %s remains exact retryable bookkeeping", async (kind) => {
    const f = fixture(); const tuples: unknown[] = []; f.composition.ledger.attachTerminalResult = async (args) => { tuples.push(args); return hostileAck(kind, true) as { attached: boolean; resultWithheld: boolean }; };
    const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r); await expect(h.model.doGenerate(params())).rejects.toMatchObject({ code: "TERMINAL_RECONCILIATION_PENDING" });
    await expect(h.lifecycle.complete()).rejects.toMatchObject({ code: "TERMINAL_RECONCILIATION_PENDING" });
    f.composition.ledger.attachTerminalResult = async (args) => { tuples.push(args); f.accounting.attached = args.privateResultCanonical; return { attached: true, resultWithheld: false }; };
    expect(await h.lifecycle.retryPendingTerminalAttachment()).toEqual({ attached: true, resultWithheld: false }); expect(tuples[0]).toEqual(tuples[1]); expect(await h.lifecycle.retryPendingTerminalAttachment()).toBeUndefined();
    expect(f.accounting.settledUnits).toBe(500); expect(f.receipts).toHaveLength(1); expect(f.count()).toBe(1); await h.lifecycle.complete();
  });
  it.each([{ attached: false, resultWithheld: true }, { attached: true, resultWithheld: true }])("definitive withheld %p permanently retires attachment retry", async (ack) => {
    const f = fixture(); let calls = 0; f.composition.ledger.attachTerminalResult = async () => { calls++; return ack; };
    const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r); await expect(h.model.doGenerate(params())).rejects.toMatchObject({ code: "TERMINAL_RESULT_WITHHELD" });
    expect(await h.lifecycle.retryPendingTerminalAttachment()).toBeUndefined(); expect(calls).toBe(1); expect(f.accounting.attached).toBeUndefined(); expect(f.accounting.settledUnits).toBe(500); await h.lifecycle.complete();
  });
});

describe("attachment owner retry, late outcomes and authoritative closure", () => {
  it("concurrent explicit retries join outstanding attachment and cannot revive failed output", async () => {
    const f = fixture(); f.composition.ownedTiming = shortOwnedTiming; const release = gate<void>(); const entered = gate<void>(); const prior = f.composition.ledger.attachTerminalResult; let calls = 0, outputs = 0;
    f.composition.ledger.attachTerminalResult = async (args) => { calls++; entered.resolve(); await release.promise; return prior(args); };
    const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r); const operation = h.model.doGenerate(params()).then((result) => { outputs++; return result; });
    const rejected = expect(operation).rejects.toMatchObject({ code: "TERMINAL_RECONCILIATION_PENDING" }); await entered.promise; await rejected;
    const a = h.lifecycle.retryPendingTerminalAttachment(); const b = h.lifecycle.retryPendingTerminalAttachment(); release.resolve();
    expect(await a).toEqual({ attached: true, resultWithheld: false }); expect(await b).toEqual({ attached: true, resultWithheld: false }); expect(calls).toBe(1); expect(outputs).toBe(0); expect(f.receipts).toHaveLength(1); expect(f.count()).toBe(1); expect(f.accounting.settledUnits).toBe(500); expect(await h.lifecycle.retryPendingTerminalAttachment()).toBeUndefined();
  });
  it("lost attachment response retries exact private bytes under current authority, then closes after revocation", async () => {
    const f = fixture(); const prior = f.composition.ledger.attachTerminalResult; const tuples: unknown[] = []; let calls = 0;
    f.composition.ledger.attachTerminalResult = async (args) => { calls++; tuples.push(args); const ack = await prior(args); if (calls === 1) throw new Error("LOST_PRIVATE_RESPONSE"); return ack; };
    const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r); await expect(h.model.doGenerate(params())).rejects.toMatchObject({ code: "TERMINAL_RECONCILIATION_PENDING" });
    expect(f.accounting.attached).toBe(canonicalModelJson({ text: "answer" })); f.revoke();
    expect(await h.lifecycle.retryPendingTerminalAttachment()).toEqual({ attached: false, resultWithheld: true }); expect(tuples[0]).toEqual(tuples[1]); expect(await h.lifecycle.retryPendingTerminalAttachment()).toBeUndefined(); expect(f.accounting.settledUnits).toBe(500); expect(f.count()).toBe(1);
  });
  it("definitive native attachment conflict is final and never retries", async () => {
    const { ConvexError } = await import("convex/values"); const f = fixture(); let calls = 0;
    f.composition.ledger.attachTerminalResult = async () => { calls++; throw new ConvexError({ version: 1, code: "IDEMPOTENCY_CONFLICT", message: "PRIVATE", retryable: false, outcome: "uncertain" }); };
    const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r); await expect(h.model.doGenerate(params())).rejects.toMatchObject({ code: "TERMINAL_RESULT_WITHHELD", message: "Governed model call did not complete for delivery." });
    expect(await h.lifecycle.retryPendingTerminalAttachment()).toBeUndefined(); expect(calls).toBe(1); expect(f.accounting.attached).toBeUndefined(); expect(f.accounting.settledUnits).toBe(500); await h.lifecycle.complete();
  });
  it.each(["source-deletion", "source-revision", "parent", "policy", "retirement"])("current %s denial between capture and attach leaves accounting intact", async () => {
    const f = fixture(); const prior = f.composition.terminalSink.capture; f.composition.terminalSink.capture = async (args) => { const ack = await prior(args); f.revoke(); return ack; };
    const h = governGatewayLanguageModel(f.model, f.composition, { ...f.b, source: sourceIdentity() }, f.r); await expect(h.model.doGenerate(params())).rejects.toMatchObject({ code: "TERMINAL_RESULT_WITHHELD" });
    expect(f.accounting).toEqual({ settledUnits: 500, uncertainUnits: 0, activeSlots: 0, attached: undefined, outputVisible: false }); expect(f.attachments).toHaveLength(1); expect(f.receipts).toHaveLength(1); expect(await h.lifecycle.retryPendingTerminalAttachment()).toBeUndefined(); expect(f.count()).toBe(1);
  });
  it("late hostile capture/attach acknowledgment never creates an unhandled rejection or output revival", async () => {
    const unhandled: unknown[] = []; const listen = (e: unknown) => unhandled.push(e); process.on("unhandledRejection", listen);
    try {
      for (const kind of ["capture", "attach"] as const) {
        const f = fixture(); f.composition.ownedTiming = shortOwnedTiming; const release = gate<void>(); const entered = gate<void>();
        if (kind === "capture") f.composition.terminalSink.capture = async () => { entered.resolve(); await release.promise; return null as unknown as { evidenceId: string }; };
        else f.composition.ledger.attachTerminalResult = async () => { entered.resolve(); await release.promise; return hostileAck("getter", true) as { attached: boolean; resultWithheld: boolean }; };
        const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r); let outputs = 0;
        const operation = h.model.doGenerate(params()).then((r) => { outputs++; return r; }); const rejected = expect(operation).rejects.toMatchObject({ code: kind === "capture" ? "TERMINAL_CAPTURE_PENDING" : "TERMINAL_RECONCILIATION_PENDING" });
        await entered.promise; await rejected; release.resolve(); await pause(0); expect(outputs).toBe(0); expect(h.lifecycle.pendingWork()[kind === "capture" ? "capture" : "settlement"]).toBe(0); expect(f.count()).toBe(1);
      }
      expect(unhandled).toEqual([]);
    } finally { process.off("unhandledRejection", listen); }
  });
  it("genuine terminal without money captures uncertain liability once and withholds private output", async () => {
    const f = fixture(); f.model.doStream = async () => ({ stream: f.streamParts([{ type: "raw", rawValue: { id: "receipt", model: f.r.snapshot.modelId, choices: [{ finish_reason: "stop" }] } }]) });
    const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r); const result = await h.model.doStream(params()); await expect(result.stream.getReader().read()).rejects.toMatchObject({ code: "TERMINAL_RESULT_WITHHELD" }); await expect(h.lifecycle.complete()).rejects.toMatchObject({ code: "TERMINAL_RESULT_WITHHELD" });
    expect(f.receipts).toHaveLength(1); expect(JSON.parse(f.receipts[0]!)).toMatchObject({ costSource: "unavailable", proof: "provider-terminal-v1" }); expect(f.accounting).toEqual({ settledUnits: 0, uncertainUnits: 10000, activeSlots: 0, attached: undefined, outputVisible: false }); expect(f.attachments).toEqual([]);
  });
  it("attachment persistence rollback remains retryable while capture accounting remains committed", async () => {
    const f = fixture(); const prior = f.composition.ledger.attachTerminalResult; let fail = true;
    f.composition.ledger.attachTerminalResult = async (args) => { if (fail) throw new Error("TRANSIENT_READ_ROLLBACK"); return prior(args); };
    const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r); await expect(h.model.doGenerate(params())).rejects.toMatchObject({ code: "TERMINAL_RECONCILIATION_PENDING" }); expect(f.accounting.attached).toBeUndefined(); expect(f.accounting.settledUnits).toBe(500);
    fail = false; expect(await h.lifecycle.retryPendingTerminalAttachment()).toEqual({ attached: true, resultWithheld: false }); expect(f.receipts).toHaveLength(1); expect(f.count()).toBe(1);
  });
});

describe("malformed current RPCs and private payloads fail closed", () => {
  it.each(["admission-status", "checkpoint-truthy", "checkpoint-extra"])("%s prohibits the native closure", async (kind) => {
    const f = fixture();
    if (kind === "admission-status") f.composition.ledger.admit = async () => ({ status: "reserved", operationId: "op", attemptId: "attempt", snapshot: f.r.snapshot, requestCanonical: "{}", extra: true }) as unknown as Awaited<ReturnType<GatewayLedgerPort["admit"]>>;
    else f.composition.ledger.checkpoint = async () => ({ dispatchPermit: kind === "checkpoint-truthy" ? 1 : true, dispatchIdentity: "dispatch", snapshot: f.r.snapshot, requestCanonical: "{}", ...(kind === "checkpoint-extra" ? { extra: true } : {}) }) as unknown as Awaited<ReturnType<GatewayLedgerPort["checkpoint"]>>;
    const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r); await expect(h.model.doGenerate(params())).rejects.toBeInstanceOf(Error); expect(f.count()).toBe(0); expect(f.receipts).toEqual([]); expect(tokenLookup).not.toHaveBeenCalled();
  });
  it("private content getter is rejected without execution while genuine charge is captured", async () => {
    const f = fixture(); let getters = 0; const body = generated(); Object.defineProperty(body.content[0], "text", { enumerable: true, get() { getters++; return "SECRET"; } }); f.model.doGenerate = async () => body;
    const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r); await expect(h.model.doGenerate(params())).rejects.toMatchObject({ code: "TERMINAL_RESULT_WITHHELD" }); expect(getters).toBe(0); expect(f.accounting.settledUnits).toBe(500); expect(f.attachments).toEqual([]);
  });
  it.each(["dimension", "nonfinite", "sparse"])("invalid embedding %s captures charge but never submits a private result", async (kind) => {
    const f = fixture(true); const vector = Array.from({ length: kind === "dimension" ? 2 : 1536 }, () => 0.25); if (kind === "nonfinite") vector[0] = Infinity; if (kind === "sparse") delete vector[0];
    const model: EmbeddingModelV4 = { specificationVersion: "v4", modelId: DEFAULT_EMBEDDING_PROFILE.modelId, provider: "convexGateway.embedding", maxEmbeddingsPerCall: 1, supportsParallelCalls: false,
      doEmbed: async () => ({ embeddings: [vector], warnings: [], response: { body: { id: "embedding-receipt", model: DEFAULT_EMBEDDING_PROFILE.modelId, data: [{}], usage: { prompt_tokens: 1, cost: "0.000001" } } } }) };
    const h = governGatewayEmbeddingModel(model, f.composition, f.b, f.r); await expect(h.model.doEmbed({ values: ["a"] })).rejects.toMatchObject({ code: "TERMINAL_RESULT_WITHHELD" }); expect(f.accounting.settledUnits).toBe(1); expect(f.attachments).toEqual([]); expect(f.receipts).toHaveLength(1);
  });
});


/** Synthetic contract coverage only; real tool/stream promotion requires actual Gateway receipts. */
function agentFixture() {
  const f = fixture();
  f.r.snapshot = { ...f.r.snapshot, capabilities: ["text", "tools"], allowedTools: AGENT_NATIVE_TOOLS.map(tool => tool.name),
    pins: { ...f.r.snapshot.pins, toolRegistryVersion: AGENT_TOOL_REGISTRY_VERSION } };
  f.r.dispatchEvidence = { ...f.r.dispatchEvidence,
    inputBound: { ...f.r.dispatchEvidence.inputBound, ruleId: "agent-tools-chat-utf8-v1", featureEnvelope: "agent-tools-chat-v1" },
    toolContract: { registryVersion: AGENT_TOOL_REGISTRY_VERSION, toolsCanonical: canonicalModelJson(AGENT_NATIVE_TOOLS), maximumToolCalls: 4 } };
  return f;
}
function agentParams(): LanguageModelV4CallOptions {
  return { ...params(), tools: JSON.parse(JSON.stringify(AGENT_NATIVE_TOOLS)) as LanguageModelV4CallOptions["tools"], toolChoice: { type: "tool", toolName: "memory_recall" } };
}
const toolCall = { type: "tool-call" as const, toolCallId: "call-one", toolName: "memory_recall", input: '{"limit":2,"text":"hello"}' };
function toolResult(content: LanguageModelV4GenerateResult["content"] = [toolCall]): LanguageModelV4GenerateResult {
  const result = generated(); return { ...result, content, finishReason: { unified: "tool-calls", raw: "tool_calls" },
    response: { ...result.response, body: { ...raw(), choices: [{ finish_reason: "tool_calls", message: { tool_calls: [{ id: toolCall.toolCallId, type: "function", function: { name: toolCall.toolName, arguments: toolCall.input } }] } }] } } };
}
describe("governed Agent tool/stream contract", () => {
  it("denies unqualified streaming before ledger admission or native lookup", async () => {
    const f = fixture(); const { supportsStream: streamProof, ...withoutStream } = f.r.dispatchEvidence;
    expect(streamProof).toBe(true); f.r.dispatchEvidence = withoutStream;
    const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r);
    await expect(h.model.doStream(params())).rejects.toMatchObject({ code: "CAPABILITY_UNAVAILABLE" });
    expect(f.count()).toBe(0); expect(f.admissions).toHaveLength(0);
  });
  it("admits the exact catalog and returns only canonical server tool input after durable capture/attachment", async () => {
    const f = agentFixture(); f.model.doGenerate = async () => toolResult([{ ...toolCall, providerMetadata: { unsafe: { credential: "PRIVATE" } } }]);
    const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r); const result = await h.model.doGenerate(agentParams()); await h.lifecycle.complete();
    expect(result.content).toEqual([toolCall]); expect(f.events.indexOf("capture")).toBeLessThan(f.events.indexOf("attach"));
    expect(JSON.parse(f.accounting.attached!)).toEqual({ version: 1, kind: "language", content: [toolCall], finishReason: "tool-calls" });
    const request = JSON.parse(f.admissions[0]!.requestCanonical) as ModelCallRequest;
    expect(request.inputTokens).toBeGreaterThan(1024); expect(request.toolChoice).toEqual({ type: "tool", toolName: "memory_recall" });
    expect(request.tools.map(tool => tool.name)).toEqual(["memory_recall", "memory_remember"]);
    expect(JSON.stringify(result)).not.toContain("PRIVATE");
  });
  it("rejects modified tool schemas before admission", async () => {
    const f = agentFixture(); const request = agentParams(); request.tools = JSON.parse(JSON.stringify([{ ...AGENT_NATIVE_TOOLS[0], description: "modified" }, AGENT_NATIVE_TOOLS[1]])) as LanguageModelV4CallOptions["tools"];
    const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r);
    await expect(h.model.doGenerate(request)).rejects.toThrow(); expect(f.admissions).toHaveLength(0); expect(f.count()).toBe(0);
  });
  it.each(["provider-executed", "foreign-tool", "wrong-choice", "duplicate-call", "invalid-json"])("accounts complete terminal liability and withholds %s output", async kind => {
    const f = agentFixture(); let content: LanguageModelV4GenerateResult["content"] = [toolCall];
    if (kind === "provider-executed") content = [{ ...toolCall, providerExecuted: true }];
    if (kind === "foreign-tool") content = [{ ...toolCall, toolName: "foreign_tool" }];
    if (kind === "wrong-choice") content = [{ ...toolCall, toolName: "memory_remember" }];
    if (kind === "duplicate-call") content = [toolCall, toolCall];
    if (kind === "invalid-json") content = [{ ...toolCall, input: "[]" }];
    f.model.doGenerate = async () => toolResult(content);
    const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r);
    await expect(h.model.doGenerate(agentParams())).rejects.toMatchObject({ code: "TERMINAL_RESULT_WITHHELD" });
    await h.lifecycle.complete(); expect(f.receipts).toHaveLength(1); expect(f.accounting.activeSlots).toBe(0); expect(f.attachments).toHaveLength(0);
  });
  it("streams bounded tool input privately, strips metadata and attaches only the completed tool call", async () => {
    const f = agentFixture(); const parts: LanguageModelV4StreamPart[] = [
      { type: "tool-input-start", id: "call-one", toolName: "memory_recall", providerMetadata: { unsafe: { secret: "PRIVATE" } } },
      { type: "tool-input-delta", id: "call-one", delta: toolCall.input }, { type: "tool-input-end", id: "call-one" }, toolCall,
      { type: "raw", rawValue: { ...raw(), choices: [{ finish_reason: "tool_calls" }] } },
      { type: "finish", finishReason: { unified: "tool-calls", raw: "tool_calls" }, usage: generated().usage },
    ];
    f.model.doStream = async () => ({ stream: f.streamParts(parts) });
    const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r); const stream = await h.model.doStream(agentParams());
    const output: LanguageModelV4StreamPart[] = []; for await (const part of stream.stream) output.push(part); await h.lifecycle.complete();
    expect(output.map(part => part.type)).toEqual(["tool-input-start", "tool-input-delta", "tool-input-end", "tool-call", "finish"]);
    expect(JSON.stringify(output)).not.toContain("PRIVATE"); expect(JSON.parse(f.accounting.attached!).content).toEqual([toolCall]);
  });
  it("rejects mismatched streamed arguments yet preserves observed terminal charge", async () => {
    const f = agentFixture(); f.model.doStream = async () => ({ stream: f.streamParts([
      { type: "tool-input-start", id: "call-one", toolName: "memory_recall" }, { type: "tool-input-delta", id: "call-one", delta: '{"text":"changed","limit":2}' },
      { type: "tool-input-end", id: "call-one" }, toolCall, { type: "raw", rawValue: { ...raw(), choices: [{ finish_reason: "tool_calls" }] } },
    ]) });
    const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r); const stream = await h.model.doStream(agentParams());
    await expect((async () => { for await (const part of stream.stream) void part; })()).rejects.toThrow(); await expect(h.lifecycle.complete()).rejects.toThrow();
    expect(f.receipts).toHaveLength(1); expect(f.attachments).toHaveLength(0); expect(f.accounting.activeSlots).toBe(0);
  });
  it("requires resolved canonical tool history before another billable call", async () => {
    const f = agentFixture(); const request = agentParams(); request.prompt.push({ role: "assistant", content: [{ ...toolCall, input: { text: "hello", limit: 2 } }] });
    const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r);
    await expect(h.model.doGenerate(request)).rejects.toMatchObject({ code: "INVALID_TOOL_HISTORY" }); expect(f.admissions).toHaveLength(0);
  });
  it("never accepts provider metadata or malformed replay envelopes as stored output", () => {
    expect(parseAgentLanguageResult({ version: 1, kind: "language", content: [{ ...toolCall, providerMetadata: {} }], finishReason: "tool-calls" }, ["memory_recall"], 4)).toBeUndefined();
    expect(parseAgentLanguageResult({ version: 1, kind: "language", content: [toolCall], finishReason: "stop" }, ["memory_recall"], 4)).toBeUndefined();
  });
});

describe("governed V2 media-tool Gateway parity", () => {
  const mediaCall = { type: "tool-call" as const, toolCallId: "image-one", toolName: "media_image_generate", input: '{"prompt":"one plain blue square"}' };
  function mediaFixture() {
    const f = agentFixture();
    f.r.snapshot = { ...f.r.snapshot, allowedTools: AGENT_NATIVE_TOOLS_V2.map(tool => tool.name),
      limits: { ...f.r.snapshot.limits, inputTokens: 32768, contextTokens: 33768 },
      pins: { ...f.r.snapshot.pins, toolRegistryVersion: AGENT_TOOL_REGISTRY_VERSION_V2 } };
    f.r.dispatchEvidence = { ...f.r.dispatchEvidence,
      inputBound: { ...f.r.dispatchEvidence.inputBound, featureEnvelope: "agent-tools-chat-v2" },
      toolContract: { registryVersion: AGENT_TOOL_REGISTRY_VERSION_V2, toolsCanonical: canonicalModelJson(AGENT_NATIVE_TOOLS_V2), maximumToolCalls: 4 } };
    return f;
  }
  function mediaParams(): LanguageModelV4CallOptions {
    return { ...params(), tools: JSON.parse(JSON.stringify(AGENT_NATIVE_TOOLS_V2)) as LanguageModelV4CallOptions["tools"],
      toolChoice: { type: "tool", toolName: "media_image_generate" } };
  }
  function mediaResult(): LanguageModelV4GenerateResult {
    const result = toolResult([mediaCall]);
    return { ...result, response: { body: { ...raw(), choices: [{ finish_reason: "tool_calls", message: {
      tool_calls: [{ id: mediaCall.toolCallId, type: "function", function: { name: mediaCall.toolName, arguments: mediaCall.input } }] } }] } } };
  }
  it("captures and attaches a canonical media tool call under the exact V2 catalog", async () => {
    const f = mediaFixture(); f.model.doGenerate = async () => mediaResult();
    const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r);
    expect((await h.model.doGenerate(mediaParams())).content).toEqual([mediaCall]); await h.lifecycle.complete();
    expect(JSON.parse(f.accounting.attached!)).toEqual({ version: 1, kind: "language", content: [mediaCall], finishReason: "tool-calls" });
    expect(JSON.parse(f.admissions[0]!.requestCanonical).tools.map((tool: { name: string }) => tool.name)).toEqual(AGENT_NATIVE_TOOLS_V2.map(tool => tool.name));
    expect(f.events.indexOf("capture")).toBeLessThan(f.events.indexOf("attach"));
  });
  it("streams media input and publishes only its bounded canonical completed call", async () => {
    const f = mediaFixture(); f.model.doStream = async () => ({ stream: f.streamParts([
      { type: "tool-input-start", id: mediaCall.toolCallId, toolName: mediaCall.toolName },
      { type: "tool-input-delta", id: mediaCall.toolCallId, delta: mediaCall.input }, { type: "tool-input-end", id: mediaCall.toolCallId }, mediaCall,
      { type: "raw", rawValue: { ...raw(), choices: [{ finish_reason: "tool_calls" }] } },
      { type: "finish", finishReason: { unified: "tool-calls", raw: "tool_calls" }, usage: generated().usage },
    ]) });
    const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r), stream = await h.model.doStream(mediaParams());
    const output: LanguageModelV4StreamPart[] = []; for await (const part of stream.stream) output.push(part); await h.lifecycle.complete();
    expect(output.map(part => part.type)).toEqual(["tool-input-start", "tool-input-delta", "tool-input-end", "tool-call", "finish"]);
    expect(JSON.parse(f.accounting.attached!).content).toEqual([mediaCall]);
  });
  it.each([false, true])("validates V2 stored replay against the catalog; foreign=%s", async foreign => {
    const f = mediaFixture(), content = [{ ...mediaCall, ...(foreign ? { toolName: "unregistered_tool" } : {}) }];
    const saved = { version: 1, kind: "language", content, finishReason: "tool-calls" };
    f.composition.ledger.admit = async () => ({ status: "replay", operationId: "op" as Id<"runtimeModelOperations">, resultCanonical: canonicalModelJson(saved) });
    const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r);
    await expect(h.model.doGenerate(mediaParams())).rejects.toMatchObject({ code: "REPLAY_AVAILABLE" });
    if (foreign) await expect(h.lifecycle.consumeReplay()).rejects.toMatchObject({ code: "INVALID_REPLAY" });
    else expect(await h.lifecycle.consumeReplay()).toEqual(saved);
    expect(f.count()).toBe(0); expect(f.receipts).toHaveLength(0); await h.lifecycle.complete();
  });
  it.each(["wrong-catalog", "unknown-envelope"])("denies %s before admission or native dispatch", async mismatch => {
    const f = mediaFixture();
    f.r.dispatchEvidence = { ...f.r.dispatchEvidence, inputBound: { ...f.r.dispatchEvidence.inputBound,
      featureEnvelope: mismatch === "wrong-catalog" ? "agent-tools-chat-v1" : "agent-tools-chat-v3" as never } };
    expect(() => governGatewayLanguageModel(f.model, f.composition, f.b, f.r)).toThrow(expect.objectContaining({ code: "CAPABILITY_UNAVAILABLE" }));
    expect(f.admissions).toHaveLength(0); expect(f.count()).toBe(0); expect(f.receipts).toHaveLength(0);
  });
});

describe("trusted Agent cancellation bridge", () => {
  it("composes installed SDK7 generateText with the official provider and unchanged admitted body", async () => {
    const f = fixture(); const bodies: unknown[] = [];
    const provider = createOpenAICompatible({ name: "convexGateway", baseURL: "https://offline.invalid/v1", fetch: async (_url, init) => {
      bodies.push(JSON.parse(init!.body as string)); return new Response(JSON.stringify(raw()), { headers: { "content-type": "application/json" } });
    } });
    const h = governGatewayLanguageModel(provider(f.r.snapshot.modelId), f.composition, f.b, f.r);
    const bridge = createAgentGatewayCancellationBridge(h.model, h.lifecycle);
    try {
      const result = await generateText({ model: bridge.model, prompt: "hello", maxOutputTokens: 16, maxRetries: 0 });
      expect(result.text).toBe("answer"); expect(bodies).toHaveLength(1);
      expect(bodies[0]).toEqual({ model: f.r.snapshot.modelId, messages: [{ role: "user", content: "hello" }], max_tokens: 16 });
      expect(f.events).toEqual(["admit", "checkpoint", "capture", "attach"]);
      expect(JSON.parse(f.admissions[0]!.requestCanonical).options).toEqual({ maxRetries: 0 });
      expect(f.receipts).toHaveLength(1); expect(f.attachments).toHaveLength(1); expect(tokenLookup).not.toHaveBeenCalled();
    } finally { await h.lifecycle.complete(); bridge.dispose(); }
  });
  it("composes installed SDK7 nonstream artifact_read with the exact five-tool catalog", async () => {
    const f = agentFixture(); const bodies: unknown[] = [];
    f.r.snapshot = { ...f.r.snapshot, allowedTools: AGENT_NATIVE_TOOLS_V2.map(tool => tool.name),
      limits: { ...f.r.snapshot.limits, inputTokens: 32768, contextTokens: 33768 },
      pins: { ...f.r.snapshot.pins, toolRegistryVersion: AGENT_TOOL_REGISTRY_VERSION_V2 } };
    f.r.dispatchEvidence = { ...f.r.dispatchEvidence,
      inputBound: { ...f.r.dispatchEvidence.inputBound, featureEnvelope: "agent-tools-chat-v2" },
      toolContract: { registryVersion: AGENT_TOOL_REGISTRY_VERSION_V2, toolsCanonical: canonicalModelJson(AGENT_NATIVE_TOOLS_V2), maximumToolCalls: 4 } };
    const call = { id: "artifact-one", type: "function", function: { name: "artifact_read", arguments: '{"artifactId":"owned-tiny"}' } };
    const provider = createOpenAICompatible({ name: "convexGateway", baseURL: "https://offline.invalid/v1", fetch: async (_url, init) => {
      bodies.push(JSON.parse(init!.body as string)); return new Response(JSON.stringify({ ...raw(), choices: [{ finish_reason: "tool_calls", message: { tool_calls: [call] } }] }), { headers: { "content-type": "application/json" } });
    } });
    const h = governGatewayLanguageModel(provider(f.r.snapshot.modelId), f.composition, f.b, f.r), bridge = createAgentGatewayCancellationBridge(h.model, h.lifecycle);
    const tools = Object.fromEntries(AGENT_NATIVE_TOOLS_V2.map(tool => [tool.name, { description: tool.description,
      inputSchema: jsonSchema({ ...tool.inputSchema, required: [...tool.inputSchema.required] }) }]));
    try {
      const result = await generateText({ model: bridge.model, prompt: "Read the owned tiny artifact.", tools,
        toolChoice: { type: "tool", toolName: "artifact_read" }, maxOutputTokens: 16, maxRetries: 0 });
      expect(result.toolCalls).toMatchObject([{ toolCallId: "artifact-one", toolName: "artifact_read", input: { artifactId: "owned-tiny" } }]);
      expect(bodies).toHaveLength(1); expect(f.admissions).toHaveLength(1); expect(f.receipts).toHaveLength(1); expect(f.attachments).toHaveLength(1);
      expect(JSON.parse(f.admissions[0]!.requestCanonical).tools.map((tool: { name: string }) => tool.name)).toEqual(AGENT_NATIVE_TOOLS_V2.map(tool => tool.name));
      expect(JSON.parse(f.accounting.attached!).content).toEqual([{ type: "tool-call", toolCallId: "artifact-one", toolName: "artifact_read", input: call.function.arguments }]);
    } finally { await h.lifecycle.complete(); bridge.dispose(); }
  });
  it.each(["authorization", "changed-version", "extra", "getter", "prototype"])("rejects %s header at the trusted bridge before admission", async kind => {
    const f = fixture(), h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r), bridge = createAgentGatewayCancellationBridge(h.model, h.lifecycle);
    let reads = 0; const headers: Record<string, string> = { "user-agent": "ai/7.0.127" };
    if (kind === "authorization") headers.Authorization = "caller-secret";
    if (kind === "changed-version") headers["user-agent"] = "ai/7.0.128";
    if (kind === "extra") headers["x-caller"] = "caller";
    if (kind === "getter") Object.defineProperty(headers, "user-agent", { enumerable: true, get() { reads++; return "ai/7.0.127"; } });
    if (kind === "prototype") Object.setPrototypeOf(headers, { inherited: true });
    try {
      await expect(bridge.model.doGenerate({ ...params(), headers })).rejects.toBeInstanceOf(Error);
      expect(reads).toBe(0); expect(f.admissions).toHaveLength(0); expect(f.count()).toBe(0); expect(f.receipts).toHaveLength(0);
    } finally { await h.lifecycle.complete(); bridge.dispose(); }
  });
  it("composes the actual AI SDK7 streamText defaults and private raw observation", async () => {
    const f = fixture(); const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r);
    const bridge = createAgentGatewayCancellationBridge(h.model, h.lifecycle);
    const diagnostics: unknown[] = [];
    const observed = { ...bridge.model, doStream: async (params: LanguageModelV4CallOptions) => {
      diagnostics.push(Object.fromEntries(Object.entries(params).filter(([key, value]) => value !== undefined && !["prompt", "abortSignal"].includes(key))));
      return await bridge.model.doStream(params);
    } };
    const result = streamText({ model: observed, prompt: "hello", maxOutputTokens: 16, maxRetries: 0, onError: ({ error }) => { diagnostics.push(error); } });
    let text: string; try { text = await result.text; } catch { throw new Error(`AI SDK7 default request failed: ${JSON.stringify(diagnostics)}`); }
    expect(text).toBe("answer"); await h.lifecycle.complete(); bridge.dispose();
    expect(f.nativeCalls[0]!.includeRawChunks).toBe(true); expect(f.nativeCalls[0]!.abortSignal).toBe(h.lifecycle.signal);
    expect(f.receipts).toHaveLength(1); expect(f.attachments).toHaveLength(1);
  });
  it("forwards the exact governed signal and retires the Agent listener after owned completion", async () => {
    const f = fixture(); const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r); const external = new AbortController();
    const bridge = createAgentGatewayCancellationBridge(h.model, h.lifecycle);
    const result = await bridge.model.doGenerate({ ...params(), abortSignal: external.signal }); await h.lifecycle.complete(); bridge.dispose();
    expect(result.content).toEqual([{ type: "text", text: "answer" }]); expect(f.nativeCalls[0]!.abortSignal).toBe(h.lifecycle.signal);
    external.abort(); expect(h.lifecycle.signal.aborted).toBe(false);
    await expect(bridge.model.doGenerate(params())).rejects.toMatchObject({ code: "RUN_CANCELLED" });
  });
  it("refuses an already aborted Agent stream before paid admission", async () => {
    const f = fixture(); const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r); const external = new AbortController(); external.abort();
    const bridge = createAgentGatewayCancellationBridge(h.model, h.lifecycle);
    await expect(bridge.model.doStream({ ...params(), abortSignal: external.signal })).rejects.toMatchObject({ code: "RUN_CANCELLED" });
    await h.lifecycle.complete(); bridge.dispose(); expect(f.admissions).toHaveLength(0); expect(f.count()).toBe(0);
  });
  it("keeps Agent cancellation wired through the owned stream drain and observed charges", async () => {
    const f = fixture(); let producer: ReadableStreamDefaultController<LanguageModelV4StreamPart>;
    f.model.doStream = async () => ({ stream: new ReadableStream<LanguageModelV4StreamPart>({ start(c) { producer = c; c.enqueue({ type: "text-delta", id: "t", delta: "answer" }); } }) });
    const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r); const external = new AbortController();
    const bridge = createAgentGatewayCancellationBridge(h.model, h.lifecycle); const streamed = await bridge.model.doStream({ ...params(), abortSignal: external.signal });
    const reader = streamed.stream.getReader(); expect((await reader.read()).value?.type).toBe("text-start"); external.abort();
    producer!.enqueue({ type: "raw", rawValue: raw() }); producer!.close();
    await expect(reader.read()).rejects.toThrow(); await expect(h.lifecycle.complete()).rejects.toThrow(); bridge.dispose(); reader.releaseLock();
    expect(h.lifecycle.signal.aborted).toBe(true); expect(f.receipts).toHaveLength(1); expect(f.accounting.activeSlots).toBe(0); expect(f.attachments).toHaveLength(0);
  });
  it("does not accept a caller-shaped signal or weaken direct native identity enforcement", async () => {
    const f = fixture(); const h = governGatewayLanguageModel(f.model, f.composition, f.b, f.r); const bridge = createAgentGatewayCancellationBridge(h.model, h.lifecycle);
    await expect(bridge.model.doGenerate({ ...params(), abortSignal: { aborted: false } as AbortSignal })).rejects.toMatchObject({ code: "UNTRUSTED_ABORT_SIGNAL" });
    await expect(h.model.doGenerate({ ...params(), abortSignal: new AbortController().signal })).rejects.toMatchObject({ code: "UNTRUSTED_ABORT_SIGNAL" });
    bridge.dispose(); expect(f.admissions).toHaveLength(0); expect(f.count()).toBe(0);
  });
});
