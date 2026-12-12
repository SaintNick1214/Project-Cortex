import { defineTable } from "convex/server";
import { v } from "convex/values";
import type { Infer } from "convex/values";

export const assertionSubject = v.union(
  v.object({ kind: v.literal("owner") }),
  v.object({ kind: v.literal("entity"), id: v.string(), label: v.string() }),
);
export const assertionPredicate = v.string();
export const assertionValue = v.union(
  v.object({ kind: v.literal("text"), text: v.string() }),
  v.object({ kind: v.literal("entity"), id: v.string(), label: v.string() }),
  v.object({ kind: v.literal("quantity"), amount: v.number(), unit: v.string() }),
);
export const assertionSpan = v.object({
  sourceId: v.string(), sourceEventId: v.string(), sourceRevision: v.number(),
  contentHash: v.string(),
  // Half-open Unicode code-point offsets into Cortex's normalized source content.
  start: v.number(), end: v.number(), spanHash: v.string(),
});

const assertionField = v.union(v.literal("claim"), v.literal("status"), v.literal("certainty"),
  v.literal("eventTime"), v.literal("measurement"), v.literal("reporter"), v.literal("validFrom"), v.literal("validUntil"));
const support = v.object({ field: assertionField, spans: v.array(assertionSpan) });

export const assertionDraft = v.object({
  subject: assertionSubject,
  predicate: assertionPredicate,
  value: assertionValue,
  factType: v.union(v.literal("preference"), v.literal("identity"), v.literal("knowledge"),
    v.literal("relationship"), v.literal("event"), v.literal("observation"), v.literal("custom")),
  status: v.optional(v.union(v.literal("planned"), v.literal("ongoing"), v.literal("completed"), v.literal("cancelled"))),
  certainty: v.optional(v.union(v.literal("tentative"), v.literal("conditional"))),
  eventTime: v.optional(v.union(
    v.object({ kind: v.literal("literal"), text: v.string() }),
    v.object({ kind: v.literal("range"), start: v.number(), end: v.number() }),
  )),
  measurement: v.optional(v.object({ metric: v.string(), amount: v.number(), unit: v.string() })),
  reporter: v.optional(assertionSubject),
  validFrom: v.optional(v.number()),
  validUntil: v.optional(v.number()),
  // All spans in a group are required. Multiple groups for one field are independent supports.
  evidence: v.array(support),
});

export type AssertionSubject = Infer<typeof assertionSubject>;
export type AssertionValue = Infer<typeof assertionValue>;
export type AssertionSpan = Infer<typeof assertionSpan>;
export type AssertionDraft = Infer<typeof assertionDraft>;
export type AssertionField = Infer<typeof assertionField>;

const scope = { tenantId: v.string(), memorySpaceId: v.string(), ownerPrincipalId: v.string() };
export const runtimeFactAssertionTables = {
  runtimeFactAssertionHeads: defineTable({
    ...scope, assertionId: v.string(), familyKey: v.string(), revision: v.number(),
  }).index("by_assertion", ["tenantId", "memorySpaceId", "ownerPrincipalId", "assertionId"])
    .index("by_family", ["tenantId", "memorySpaceId", "ownerPrincipalId", "familyKey", "assertionId"]),
  runtimeFactAssertionVersions: defineTable({
    ...scope, assertionId: v.string(), revision: v.number(), writeTime: v.number(),
    schemaVersion: v.literal(1), assertion: assertionDraft,
  }).index("by_revision", ["tenantId", "memorySpaceId", "ownerPrincipalId", "assertionId", "revision"]),
};
