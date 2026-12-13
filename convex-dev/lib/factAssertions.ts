import type { SourceContent } from "../../src/domain/contracts";
import { isFactExtractionEligible } from "../../src/domain/sources";
import { semanticHash } from "../../src/domain/profile";
import { canonicalModelJson } from "../../src/domain/model-policy";
import type { AssertionDraft, AssertionField, AssertionSpan, AssertionSubject, AssertionValue } from "../runtimeFactAssertionSchema";

const MAX_EVIDENCE_GROUPS = 16;
const MAX_SPANS_PER_GROUP = 4;
const MAX_SPAN_LENGTH = 2000;
const maxTime = 8.64e15;
const sha256 = /^[0-9a-f]{64}$/;
const id = /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/;
const namedKey = /^[a-z][a-z0-9_]{0,63}$/;
const qualifierFields = ["status", "certainty", "eventTime", "measurement", "reporter", "validFrom", "validUntil"] as const;

function text(value: string, limit: number): boolean {
  return value.length > 0 && value.length <= limit && value === value.normalize("NFC").trim()
    && !/[\u0000-\u001f\u007f]/u.test(value);
}
function timestamp(value: number): boolean {
  return Number.isSafeInteger(value) && value >= 0 && value <= maxTime;
}
function validSubject(subject: AssertionSubject): boolean {
  return subject.kind === "owner" || id.test(subject.id) && text(subject.label, 160);
}
const subjectKey = (subject: AssertionSubject) => subject.kind === "owner" ? ["owner"] : ["entity", subject.id];
const subjectLabel = (subject: AssertionSubject) => subject.kind === "owner" ? "User" : subject.label;

export function validateFamily(subject: AssertionSubject, predicate: string): boolean {
  return validSubject(subject) && namedKey.test(predicate);
}
export function familyKey(subject: AssertionSubject, predicate: string): string {
  return canonicalModelJson([subjectKey(subject), predicate]);
}
export function assertionValueKey(value: AssertionValue): string {
  if (value.kind === "entity") return canonicalModelJson([value.kind, value.id]);
  if (value.kind === "quantity") return canonicalModelJson([value.kind, value.amount, value.unit]);
  return canonicalModelJson([value.kind, value.text]);
}

export function assertedFields(draft: AssertionDraft): AssertionField[] {
  return ["claim", ...qualifierFields.filter(field => draft[field] !== undefined)];
}
function validSpan(span: AssertionSpan): boolean {
  return text(span.sourceId, 1024) && text(span.sourceEventId, 1024)
    && Number.isSafeInteger(span.sourceRevision) && span.sourceRevision >= 1
    && sha256.test(span.contentHash) && sha256.test(span.spanHash)
    && Number.isSafeInteger(span.start) && Number.isSafeInteger(span.end)
    && span.start >= 0 && span.end > span.start && span.end - span.start <= MAX_SPAN_LENGTH;
}
function validEvidence(draft: AssertionDraft): boolean {
  if (!draft.evidence.length || draft.evidence.length > MAX_EVIDENCE_GROUPS) return false;
  const fields = new Set(assertedFields(draft));
  const covered = new Set<AssertionField>();
  const groups = new Set<string>();
  for (const group of draft.evidence) {
    if (!fields.has(group.field) || !group.spans.length || group.spans.length > MAX_SPANS_PER_GROUP
      || !group.spans.every(validSpan)) return false;
    const spans = group.spans.map(span => canonicalModelJson(span)).sort();
    const key = canonicalModelJson([group.field, spans]);
    if (new Set(spans).size !== spans.length || groups.has(key)) return false;
    groups.add(key);
    covered.add(group.field);
  }
  return covered.size === fields.size;
}

/** Shape checks and field-level evidence presence. Entailment is evaluated by the producer. */
export function validAssertion(draft: AssertionDraft): boolean {
  if (!validateFamily(draft.subject, draft.predicate)) return false;
  const value = draft.value;
  if (value.kind === "text" && !text(value.text, 400)
    || value.kind === "entity" && !validSubject(value)
    || value.kind === "quantity" && (!Number.isFinite(value.amount) || !text(value.unit, 40))) return false;
  const { reporter, eventTime, measurement, validFrom, validUntil } = draft;
  if (reporter && !validSubject(reporter)) return false;
  if (eventTime?.kind === "literal" && !text(eventTime.text, 160)
    || eventTime?.kind === "range" && (!timestamp(eventTime.start) || !timestamp(eventTime.end) || eventTime.end <= eventTime.start)) return false;
  if (measurement && (!namedKey.test(measurement.metric) || !Number.isFinite(measurement.amount)
    || !text(measurement.unit, 40))) return false;
  if (validFrom !== undefined && !timestamp(validFrom)
    || validUntil !== undefined && !timestamp(validUntil)
    || validFrom !== undefined && validUntil !== undefined && validFrom >= validUntil) return false;
  return validEvidence(draft);
}

/** Generate the witness from Cortex-owned source bytes rather than taking an excerpt on trust. */
export async function issueAssertionSpan(source: SourceContent, start: number, end: number): Promise<AssertionSpan> {
  const { sourceId, sourceEventId, sourceRevision } = source.lineage;
  const points = Array.from(source.content);
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || end > points.length
    || end <= start || end - start > MAX_SPAN_LENGTH) throw new RangeError("Invalid assertion span");
  return { sourceId, sourceEventId, sourceRevision, contentHash: source.contentHash, start, end,
    spanHash: await semanticHash(points.slice(start, end).join("")) };
}

export async function spanMatchesSource(span: AssertionSpan, source: SourceContent): Promise<boolean> {
  if (!validSpan(span) || !isFactExtractionEligible(source.lineage) || source.tombstonedAt !== undefined
    || source.lineage.sourceId !== span.sourceId || source.lineage.sourceEventId !== span.sourceEventId
    || source.lineage.sourceRevision !== span.sourceRevision || source.contentHash !== span.contentHash) return false;
  const points = Array.from(source.content);
  if (span.end > points.length) return false;
  const excerpt = points.slice(span.start, span.end).join("");
  return Boolean(excerpt.trim()) && await semanticHash(excerpt) === span.spanHash;
}

/** The existing sentence/triple view is derived. The typed assertion remains authoritative. */
export function projectAssertion(draft: AssertionDraft) {
  const { eventTime, measurement, reporter, status, certainty, validFrom, validUntil, value } = draft;
  const qualifiers: string[] = [];
  if (status) qualifiers.push("status: " + status);
  if (certainty) qualifiers.push("certainty: " + certainty);
  if (reporter) qualifiers.push("reported by " + subjectLabel(reporter));
  if (eventTime) qualifiers.push("event time: " + (eventTime.kind === "literal" ? eventTime.text
    : new Date(eventTime.start).toISOString() + " to " + new Date(eventTime.end).toISOString()));
  if (measurement) qualifiers.push(measurement.metric.replaceAll("_", " ") + ": " + measurement.amount + " " + measurement.unit);
  if (validFrom !== undefined) qualifiers.push("effective from: " + new Date(validFrom).toISOString());
  if (validUntil !== undefined) qualifiers.push("effective until: " + new Date(validUntil).toISOString());
  const subject = subjectLabel(draft.subject);
  const predicate = draft.predicate;
  const objectValue = value.kind === "text" ? value.text : value.kind === "entity" ? value.label : value.amount + " " + value.unit;
  const object = objectValue + (qualifiers.length ? " (" + qualifiers.join(", ") + ")" : "");
  return { fact: subject + " — " + predicate.replaceAll("_", " ") + " — " + object, subject, predicate, object, factType: draft.factType };
}
