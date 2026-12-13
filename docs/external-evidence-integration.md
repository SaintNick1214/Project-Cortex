# Integrating external evidence v1

Use the [external evidence API](external-evidence.md) for attributed imports and durable changes. Both the client and the installed backend need to support the API. Check the authenticated capabilities before sending an archive.

## Installation and safe upgrades

Use a matching SDK and CLI build containing this feature. Inspect the selected SDK package in a clean project and run the installation plan before applying any backend changes.

```sh
npx --no-install cortex backend install . --sdk-path ./node_modules/@cortexmemory/sdk --plan
```

Review the dependencies, reserved tables and proposed changes. Back up the host project first. Apply the reviewed plan by running the command again without `--plan`. Existing managed files may need a manual merge. Preserve application edits, authentication settings, routes and unrelated tables. Replan to verify the result. Installation composes source files. Your normal deployment process is still required.

The new tables, indexes and optional markers are additive. There is no inferred migration of application-owned records into external lineage. Existing legacy user exports cannot back up these tables. Retain the original evidence and plan retention and recovery independently.

## Identity, grants and processing policy

A trusted deployment operator must configure the host's JWT issuer, JWKS, algorithm and audience in the composed Convex authentication configuration. The JWT subject must match a currently provisioned Cortex principal. JWT labels, external authors and tenant/space selectors do not grant access.

The existing protected operator registrations are the bootstrap boundary:

- `runtimeAuth:provision` binds a verified issuer/subject to a principal, tenant membership and a current scoped grant. Its first-owner setup is an operator action, not a public self-service endpoint.
- External intake needs current `read` and `write` authority because it delivers its receipt through a read fence. Asset-bearing intake and reads additionally require current `storage:read` for every referenced version. Asset references retain immutable bytes but confer no access rights.
- Choose `resourceAccess:"own"` for private importer evidence or an explicit `space` grant when authorized readers should consume another principal's evidence. External author IDs remain distinct from the importer principal.
- `runtimeModelPolicy:installDeploymentPolicy` installs an approved manifest compiled into the backend; qualifications and budgets must match the selected operation/profile. Do not fabricate a qualification or weaken policy to force indexing readiness.

```ts
import { CortexRuntimeClient } from "@cortexmemory/sdk/runtime";

const client = new CortexRuntimeClient({
  deploymentUrl: configuration.convexUrl,
  scope: { tenantId: configuration.tenantId, memorySpaceId: configuration.memorySpaceId },
  fetchToken: async ({ forceRefreshToken }) => identityProvider.getToken({ forceRefresh: forceRefreshToken }),
});

const capabilities = await client.capabilities();
if (capabilities.externalSources.version !== 1 || !capabilities.changes.durable) {
  throw new Error("External evidence v1 is unavailable on the selected backend");
}
```

Capability discovery must succeed on the authenticated backend. A missing registration or transport failure is not evidence of support. The application does not need to manufacture a conversation or assistant reply.

## Capture, revisions and exact citations

Map a provider message/document to a stable `provider` and `externalSourceId`. Allocate a stable positive `externalRevision` for source changes; it is independent of authored, edited, observed and server capture times. Preserve opaque provider revision labels separately. Preserve capture identity with `externalEventId`, not the batch's diagnostic `requestId`.

Ingest with `attribution:"unverified_external"` and `extraction:"none"`. The SDK does not turn community assertions, organizer-looking labels or model hypotheses into authoritative user facts. An application's authority/review classification can be stored as metadata without changing that guarantee.

The receipt confirms committed custody. Its outcome, IDs and timestamps are immutable; `sources.status(receiptId)` returns fresh processing readiness separately. A retained source can be available for exact text retrieval while vector indexing is pending or has failed. The 64,000-byte custody cap is not a promise that every source fits every qualified embedding envelope or processing payload limit. Index failures remain explicit and do not erase captured originals.

Retry uncertain or failed captures with the exact same `externalEventId` and observation payload. Batch schema/byte-limit failures occur before dispatch. Valid per-record server failures produce ordered partial outcomes. If authority, actor or a buffered receipt's deadline changes before aggregate delivery, the batch can instead throw an uncertain delivery error even though earlier writes committed; exact-ID replay recovers their original receipts. Never infer absence or roll back successful captures from a later batch failure.

A new capture of unchanged evidence preserves its provenance without re-embedding or emitting a semantic source event. A newly retained older revision does not move current content, but emits `source.revised` with `current:false`. Equal revision or event identity reused with conflicting payload fails explicitly. Treat the conflict as evidence to investigate; do not silently renumber merely to conceal it.

For citations, persist `{sourceId,versionId,externalRevision}` from the receipt. Use `sources.get({sourceId,versionId})` when quoting evidence, and verify/display the exact original body's SHA-256 and external attribution. `get({sourceId})` selects the current custody version. Observation history preserves the separate capture provenance and observed time.

Literal search is a case-sensitive substring scan over original text. It preserves punctuation, Unicode and newline distinctions. A bounded page may contain no matches while `hasMore:true`; continue the opaque cursor. Only `completeThroughWatermark:true` means the scan reached its fixed boundary. A fresh scan considers later evidence. This path does not require fact extraction or a working vector provider.

## Wide recall requests

Use the usual `client.recall` call. The updated backend pages broad searches internally, including searches with very few vector matches. You do not need a cursor or a deployment flag for recall. Existing callers still receive one ranked result and one context.

The backend fixes the relevance order in a single scoped index search, then reloads and verifies the selected facts in groups of up to eight. It also loads up to eight vector hits or conversation sources per query. All pages contribute to one ranking. Source-first recall expands the ranked anchors with a shared budget of 240 neighboring turns and merges overlapping windows before packing. Imported records and tracked copies remain excluded from those windows.

Each page checks current access. A changed fact, revoked permission or failed final authorization can prevent delivery. A failed read does not establish that a provider call was skipped. Paging preserves the configured effort, context and result limits. The final authorization check still runs in one transaction.

## Durable application consumption

The v1 feed covers lifecycle and indexing changes of sources admitted through the external-source API. It does not emit existing chat, artifact/asset or fact changes. It is independent of an in-process listener. Event IDs are stable deduplication keys; events contain identifiers and sanitized state, never source bodies, authors or provenance.

```ts
const after = await applicationStore.loadCursor("evidence-importer");
const page = await client.changes.list({ after, limit: 100 });

await applicationStore.transaction(async transaction => {
  for (const event of page.events) {
    if (await transaction.hasProcessed(event.eventId)) continue;
    await transaction.recordEvidenceChange(event);
    await transaction.markProcessed(event.eventId);
  }
  await transaction.saveCursor("evidence-importer", page.nextCursor);
});
```

Persist the cursor atomically with deduplication/application effects. After a consumer restart, resume the saved opaque cursor with the same scope, principal, visibility and filter. Drain pages through their fixed watermark; a completed window's next call catches subsequent writes. Completeness means feed catch-up, not vector readiness. Own grants use owner-specific progress, so other owners' activity is not exposed through watermarks or `hasMore`.

Replaying a cursor rechecks current authority. Handle explicit cursor invalidation/expiry by reconciling current authorized application state and opening a fresh feed; never silently treat it as a complete history. Default retention is until policy erasure/invalidation, with no automatic time-based pruning. Keep application chain snapshots, review decisions, notification outbox/acknowledgements and notification intent in application-owned storage.

Safe pre-dispatch indexing failures can use the existing guarded `runtimeIngestion:retry` operator path, bounded by its attempt policy. Unknown dispatched work requires positive native reconciliation; capture replay is not permission to repeat a potentially billed operation. There is no v1 `sources.retry` client convenience method. Live provider/ANN qualification remains separate from source custody and exact search.

## Tombstone and erasure

Use `sources.tombstone` only with explicit deletion evidence and a strictly newer revision. It retires current indexing/search, retains authorized archive history, and cannot be undone by ordinary ingestion. Missing messages in a partial export are not deletion evidence.

Policy erasure is a distinct protected operator path: `runtimeExternalErasure:eraseSource`, with bounded continuation through `continueSource`. The authority cleanup paths use `retireAuthority`/`continueAuthority`. Erasure establishes a persistent resurrection fence before asynchronous cleanup, removes/redacts archived originals, observation provenance/canonical bodies and derived payloads, releases asset references, and invalidates affected replay cursors. It retains only permitted minimal fence and financial control data. An old version ID, observation ID, receipt or cursor cannot restore erased content.

Completion concerns supported SDK-managed copies registered to their declared external roots. The owning Workflow/component/storage work may require positive terminal or transport reconciliation before bounded cleanup completes; elapsed time is not evidence of physical erasure. Current external-dependent generation does not create native streaming deltas. Unsupported experimental retained native streams whose message identity/revision changed or disappeared before cleanup require explicit operator reconciliation; this candidate does not certify arbitrary experimental-row migration or cleanup. Platform backups/telemetry and upstream provider retention remain governed by their owning systems.
