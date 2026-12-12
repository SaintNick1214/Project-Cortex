import type { MutationCtx } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import type { RuntimeAuthorityReference } from "../src/auth/verified";
import type { DerivedFact, SourceContent } from "../src/domain/contracts";
import { readManagedTranscriptBridgeRows } from "./runtimeAuth";
import { commitFactAssertion } from "./runtimeFactAssertions";
import type { AssertionDraft } from "./runtimeFactAssertionSchema";
import { issueAssertionSpan, validAssertion } from "./lib/factAssertions";

export function benchmarkScope(tenantId: string, spaceId: string): boolean {
  const scope = /^windows-lme-([a-f0-9]{22})$/.exec(tenantId);
  const target = process.env.CORTEX_BENCH_ASSERTION_DEPLOYMENT;
  return process.env.CORTEX_FACT_ASSERTION_SHADOW === "1" && !!scope && spaceId === "memory-" + scope[1]
    && !!target && /^https:\/\/[a-z0-9-]+\.convex\.cloud$/.test(target) && target === process.env.CONVEX_CLOUD_URL;
}

function firstPersonVerb(verb: string): string {
  if (verb === "has") return "have";
  if (verb === "is") return "am";
  if (verb === "was") return "was";
  if (verb === "does") return "do";
  if (verb.endsWith("ies")) return verb.slice(0, -3) + "y";
  return verb.replace(/(?:ches|shes|sses|xes|zzes|oes)$|s$/, ending => ending.endsWith("es") ? ending.slice(0, -2) : "");
}

/** Compare possessive pronouns without changing the retained source text. */
function thirdPersonPossessives(text: string): string {
  return text.replace(/\bmy\b/g, "their").replace(/\bmine\b/g, "theirs");
}

/** The accepted triple identifies an exact first-person predicate and object.
 * The original clause supplies the entire value, including any qualifiers. */
function witnessedValue(quote: string, predicate: string, object: string, claim: string): string | undefined {
  const [verb, ...rest] = predicate.split(" ");
  if (!verb) return;
  const spokenVerb = firstPersonVerb(verb);
  const head = (start: string) => [start, ...rest].join(" ") + " ";
  const openings = [head("i " + spokenVerb)];
  if (spokenVerb === "am") openings.push(head("i'm"), head("i’m"));
  if (spokenVerb === "have") openings.push(head("i've"), head("i’ve"));
  if (spokenVerb === "will") openings.push(head("i'll"), head("i’ll"));
  const opening = openings.find(prefix => quote.toLowerCase().startsWith(prefix));
  if (!opening) return;
  const value = quote.slice(opening.length);
  const literal = value.toLowerCase();
  const objectText = object.toLowerCase();
  const expected = "user " + predicate + " ";
  const hasObject = (text: string) => text === objectText || text.startsWith(objectText + " ");
  if (!claim.startsWith(expected)) return;
  const complement = claim.slice(expected.length);
  const directObject = hasObject(literal) || hasObject(thirdPersonPossessives(literal));
  if (!hasObject(complement) || !directObject) {
    // A normalized object can sit inside a longer complement. Require an exact
    // whole-phrase match across the source and extracted assertion, a distinct
    // object on word boundaries, and keep the entire verbatim complement.
    if (literal !== complement && thirdPersonPossessives(literal) !== complement) return;
    if (!objectText.trim() || objectText.trim() !== objectText) return;
    const padded = " " + complement + " ";
    const needle = " " + objectText + " ";
    const offset = padded.indexOf(needle);
    if (offset < 0 || offset !== padded.lastIndexOf(needle)) return;
    return value;
  }
  if (literal === objectText) return object;
  return value;
}

/** Only a literal first-person statement can witness a projected benchmark
 * assertion. Wording beyond the anchored claim comes from the source. */
async function literalDraft(source: SourceContent, fact: DerivedFact): Promise<AssertionDraft | undefined> {
  const { predicate, object } = fact;
  if (fact.subject !== "User" || !predicate || !object || object.length > 400
    || fact.lineage.sourceEventId !== source.lineage.sourceEventId || fact.lineage.sourceRevision !== source.lineage.sourceRevision
    || source.content.length > 120_000 || /["“”]/u.test(source.content)) return;
  const predicateText = predicate.replaceAll("_", " ").toLowerCase();
  const claim = fact.fact.trim().replace(/[.!?]$/, "").toLowerCase().replace(/^the user /, "user ");
  const matches = [...source.content.matchAll(/(?:^|[.!?]\s+|\n)(I(?:\s+|['’][A-Za-z]+\s+)[^\n]+?)(?=[.!?](?:\s|$)|\n|$)/gu)]
    .flatMap(match => {
      const quote = match[1]!.trimEnd();
      const value = witnessedValue(quote, predicateText, object, claim);
      return value ? [{ match, quote, value }] : [];
    });
  if (matches.length !== 1) return;
  const { match, quote, value: spokenValue } = matches[0]!;
  if (spokenValue.length > 400) return;
  const offset = match.index + match[0].indexOf(quote);
  const start = Array.from(source.content.slice(0, offset)).length;
  const end = start + Array.from(quote).length;
  if (end - start > 2000) return;
  const span = await issueAssertionSpan(source, start, end);
  const quantity = /^(-?\d+(?:\.\d+)?) ([A-Za-z]{1,40})$/.exec(spokenValue);
  const value: AssertionDraft["value"] = quantity && Number.isFinite(Number(quantity[1]))
    ? { kind: "quantity", amount: Number(quantity[1]), unit: quantity[2]! }
    : { kind: "text", text: spokenValue };
  const draft: AssertionDraft = { subject: { kind: "owner" }, predicate, value, factType: fact.factType,
    evidence: [{ field: "claim", spans: [span] }] };
  return validAssertion(draft) ? draft : undefined;
}

export async function writeBenchmarkAssertions(ctx: MutationCtx, reference: RuntimeAuthorityReference,
  event: Doc<"runtimeIngestionEvents">, source: SourceContent, facts: readonly DerivedFact[]) {
  if (!benchmarkScope(reference.tenantId, source.memorySpaceId) || source.lineage.role !== "user" || !event.nativeMessageId) return 0;
  const capture = await ctx.db.query("runtimeMemoryCaptureMessages").withIndex("by_message", q => q.eq("tenantId", source.tenantId)
    .eq("memorySpaceId", source.memorySpaceId).eq("nativeMessageId", event.nativeMessageId!)).unique();
  if (!capture || capture.ownerPrincipalId !== reference.principalId || capture.role !== "user"
    || capture.sourceEventId !== source.lineage.sourceEventId || capture.sourceRevision !== source.lineage.sourceRevision) return 0;
  const [bridge, duplicate] = await readManagedTranscriptBridgeRows(ctx, source.tenantId, source.memorySpaceId, event.nativeMessageId);
  if (!bridge || duplicate || !bridge.approved || bridge.tombstonedAt !== undefined || bridge.conversationId !== capture.conversationId
    || bridge.sourceId !== source.lineage.sourceId || bridge.sourceEventId !== capture.sourceEventId
    || bridge.revision !== capture.sourceRevision || bridge.contentHash !== capture.contentHash
    || bridge.sourceContentHash !== source.contentHash) return 0;
  let created = 0;
  for (const fact of facts) {
    if (fact.supersededBy) continue;
    const assertion = await literalDraft(source, fact);
    if (assertion && (await commitFactAssertion(ctx, { reference, base: { kind: "create" }, assertion })).created) created++;
  }
  return created;
}
