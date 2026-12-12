/** Host-owned reranking. The model scores opaque handles and never supplies evidence. */
export type RecallRerankOption = boolean | { readonly candidateLimit: number };

export interface RecallRerankCandidate {
  readonly id: string;
  readonly text: string;
  readonly timestamp?: string;
  readonly role?: string;
}

export type RecallReranker = (request: {
  readonly query: string;
  readonly asOf?: string;
  readonly candidates: readonly RecallRerankCandidate[];
  readonly signal: AbortSignal;
}) => Promise<readonly { readonly id: string; readonly score: number }[]>;

export interface RecallRerankTrace {
  readonly status: "applied" | "fallback" | "skipped";
  readonly candidates: number;
  readonly selected: number;
}

export const RECALL_RERANK_DEFAULTS = Object.freeze({ candidateLimit: 50, limit: 15, timeoutMs: 5000 });
export const MAX_RECALL_RERANK_CANDIDATES = 100;

export function recallRerankPlan(option: unknown, limit: number = RECALL_RERANK_DEFAULTS.limit) {
  if (option === undefined || option === false) return undefined;
  if (option !== true && (!option || typeof option !== "object" || Array.isArray(option)
    || Reflect.ownKeys(option).length !== 1)) {
    throw new RangeError("Invalid recall rerank option");
  }
  const candidateLimit: unknown = option === true ? Math.max(RECALL_RERANK_DEFAULTS.candidateLimit, limit)
    : Object.getOwnPropertyDescriptor(option, "candidateLimit")?.value;
  if (typeof candidateLimit !== "number" || !Number.isSafeInteger(candidateLimit) || candidateLimit < 1 || candidateLimit > MAX_RECALL_RERANK_CANDIDATES
    || !Number.isSafeInteger(limit) || limit < 0 || limit > MAX_RECALL_RERANK_CANDIDATES) {
    throw new RangeError("Recall reranking supports 1–100 candidates and 0–100 results");
  }
  return { candidateLimit, limit };
}

/** Dates go into the scoring request as metadata. The original result stays untouched. */
export function recallEvidenceTimestamp(value: unknown): string | undefined {
  if (typeof value !== "number" || !Number.isFinite(value) || Math.abs(value) > 86_400_000_000_000) return undefined;
  return new Date(value).toISOString();
}

export async function rerankRecallCandidates<T>(
  candidates: readonly T[],
  query: string,
  plan: { candidateLimit: number; limit: number },
  reranker: RecallReranker,
  describe: (item: T) => Omit<RecallRerankCandidate, "id">,
  asOf?: string,
): Promise<{ items: T[]; trace: RecallRerankTrace }> {
  const pool = candidates.slice(0, plan.candidateLimit);
  const baseline = pool.slice(0, plan.limit);
  const result = (items: T[], status: RecallRerankTrace["status"]) =>
    ({ items, trace: { status, candidates: pool.length, selected: items.length } });
  if (pool.length <= plan.limit || plan.limit === 0) return result(baseline, "skipped");

  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const entries = pool.map((item, index) => ({ ...describe(item), id: `h${String(index + 1).padStart(3, "0")}` }));
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        controller.abort();
        reject(new Error("Recall reranker deadline expired"));
      }, RECALL_RERANK_DEFAULTS.timeoutMs);
    });
    const scores = await Promise.race([reranker({ query, candidates: entries, asOf, signal: controller.signal }), timeout]);
    if (!Array.isArray(scores) || scores.length !== entries.length) return result(baseline, "fallback");
    const byId = new Map<string, number>();
    for (const row of scores as unknown[]) {
      if (!row || typeof row !== "object" || !("id" in row) || typeof row.id !== "string"
        || !("score" in row) || typeof row.score !== "number" || !Number.isFinite(row.score) || byId.has(row.id)) {
        return result(baseline, "fallback");
      }
      byId.set(row.id, row.score);
    }
    if (entries.some(entry => !byId.has(entry.id))) return result(baseline, "fallback");

    // Scores select membership. The evaluated prompt retained native presentation order.
    const selected = new Set(entries.map((entry, index) => ({ index, score: byId.get(entry.id)! }))
      .sort((a, b) => b.score - a.score || a.index - b.index)
      .slice(0, plan.limit).map(entry => entry.index));
    return result(pool.filter((_, index) => selected.has(index)), "applied");
  } catch {
    return result(baseline, "fallback");
  } finally {
    clearTimeout(timer);
  }
}
