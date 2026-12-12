import { describe, expect, it, jest } from "@jest/globals";
import type { ConvexClient } from "convex/browser";
import { getFunctionName } from "convex/server";
import { enableDeploymentOperator } from "../../../../src/common/deploymentOperator.js";
import { MemoryAPI } from "../../../../src/memory/index.js";
import { MemorySpacesAPI } from "../../../../src/memorySpaces/index.js";
import { UsersAPI } from "../../../../src/users/index.js";
import { AgentsAPI } from "../../../../src/agents/index.js";
import { recallRerankPlan, rerankRecallCandidates } from "../../../../src/domain/recall-reranking.js";
import type { RecallReranker } from "../../../../src/domain/recall-reranking.js";
import { createOpenAIDecisionsReranker } from "../../../../src/reranking/openai-decisions.js";

const now = 1700000000000;
const candidateRows = ["first", "second", "third"].map((content, index) => ({
  content, memoryId: `id-${index}`, memorySpaceId: "test-space", sourceType: "conversation",
  createdAt: now, updatedAt: now, version: 1, importance: 50, accessCount: 0, messageRole: "user", tags: [],
}));
const byRelevance: RecallReranker = async ({ candidates }) => candidates.map(({ id }, index) => ({ id, score: index ? 3 : 0 }));

describe("System One recall packing", () => {
  it("chooses membership using scores, preserves original identity and presentation, and rejects out-of-slate IDs", async () => {
    const plan = recallRerankPlan({ candidateLimit: 3 }, 2)!;
    const describe = ({ content }: typeof candidateRows[number]) => ({ text: content });
    const score = jest.fn(byRelevance);
    const applied = await rerankRecallCandidates(candidateRows, "question", plan, score, describe);
    expect(applied.items).toEqual(candidateRows.slice(1));
    expect(applied.items[0]).toBe(candidateRows[1]);
    expect(applied.trace).toEqual({ status: "applied", candidates: 3, selected: 2 });
    expect(score).toHaveBeenCalledTimes(1);

    const invalidRank: RecallReranker = async ({ candidates }) =>
      candidates.map(({ id }, index) => ({ id: index === 0 ? "made-up" : id, score: 3 }));
    const fallback = await rerankRecallCandidates(candidateRows, "question", plan, invalidRank, describe);
    expect(fallback.items).toEqual(candidateRows.slice(0, 2));
    expect(fallback.trace.status).toBe("fallback");
  });

  it("calls the official Decisions wire once and keeps application keys and source metadata outside returned evidence", async () => {
    const transport = jest.fn<typeof globalThis.fetch>().mockImplementation(async (url, options) => {
      expect(url).toBe("https://api.openai.com/v1/decisions");
      expect(options).toMatchObject({ redirect: "error", headers: { Authorization: "Bearer host-key" } });
      const body = JSON.parse(options!.body as string);
      expect(body.model).toBe("gpt-6-luna");
      expect(body.questions.map((q: { name: string }) => q.name)).toEqual(["h001", "h002", "h003"]);
      expect(JSON.parse(body.input).hits).toEqual(candidateRows.map(({ content }, i) => ({ id: `h00${i + 1}`, text: content })));
      expect(body.input).not.toContain("test-space");
      return new Response(JSON.stringify({
        model: "gpt-6-luna",
        answers: [3, 1, 2].map(i => ({ name: `h00${i}`, type: "score", score: i === 1 ? 0 : 3 })),
      }));
    });
    const ranker = createOpenAIDecisionsReranker({ apiKey: "host-key", fetch: transport });
    const { items, trace } = await rerankRecallCandidates(candidateRows, "question", recallRerankPlan(true, 2)!,
      ranker, ({ content }) => ({ text: content }));
    expect(transport).toHaveBeenCalledTimes(1);
    expect(items).toEqual(candidateRows.slice(1));
    expect(trace.status).toBe("applied");
  });

  it("through operator recall, widens the opted-in candidate slate and formats only the chosen items", async () => {
    const action = jest.fn(async (ref: Parameters<typeof getFunctionName>[0], args: { limit: number }) => {
      expect(getFunctionName(ref)).toBe("cliOperator/memories:search");
      return candidateRows.slice(0, args.limit);
    });
    const client = { action } as unknown as ConvexClient;
    enableDeploymentOperator(client);
    const ranker = jest.fn(byRelevance);
    const memory = new MemoryAPI(client, undefined, undefined, {
      memorySpaces: new MemorySpacesAPI(client),
      users: new UsersAPI(client),
      agents: new AgentsAPI(client),
      recallReranker: ranker,
    });
    const request = { memorySpaceId: "test-space", query: "question", sources: { facts: false }, includeConversation: false,
      limits: { total: 2 } };
    const stock = await memory.recall({ ...request, rerank: false });
    expect(stock.rerank).toBeUndefined();
    expect(ranker).not.toHaveBeenCalled();
    const selected = await memory.recall({ ...request, rerank: { candidateLimit: 3 } });
    expect(action).toHaveBeenLastCalledWith(expect.anything(), expect.objectContaining({ limit: expect.any(Number) }));
    expect(ranker.mock.calls[0][0].candidates).toHaveLength(3);
    expect(selected.items.map(item => item.content)).toEqual(["second", "third"]);
    expect(selected.context).not.toContain("first");
    expect(selected.context).toContain("third");
  });
});
