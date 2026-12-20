# Changelog

## CLI 0.51.2

- Fixed backend setup in `cortex templates init`, `install` and `update`.
  The CLI now uses the exact SDK version selected during publication.
  CLI 0.51.2 pairs with SDK 0.51.1 and templates 3.0.1.

## 0.51.1

- Direct OpenAI fact extraction and belief revision now default to `gpt-6-luna`.
  Explicit model settings still take precedence. Luna uses reasoning effort
  `none` and honors `maxTokens` as a completion limit.
- Catalog 3.0.1 includes Vercel AI quickstart 1.7.1. Its server-side
  `createMemoryAgent` and `chat` helpers use Luna. The canonical chat UI
  still uses the authenticated remote runtime and its separately qualified
  model policy. Package upgrades leave deployed policies unchanged.
- Gateway policy revision 22 renews the existing models and limits through
  December 27, 2026 at 00:00 UTC (exclusive). Managed CI checks the
  qualification window before deploying its disposable backends.

## 0.51.0

The TypeScript SDK, CLI and Vercel AI provider target 0.51.0.

- Import attributed archive records through `CortexRuntimeClient.sources`. Preserve
  original text and authorship, query immutable versions, check indexing status
  and replay changes from a saved cursor with `client.changes.list`.
- Imported evidence and tracked tool or assistant copies remain unverified.
  They cannot supply user facts, typed assertions or original conversation
  windows. A tombstone retains history. Policy erasure fences registered copies
  and invalidates affected cursors.
- Wide recall requests now load vector hits, fact matches and neighboring
  conversation turns in bounded queries. Results are ranked together before
  the final reader cutoff. The updated backend enables paging automatically.
- Install the matching backend before using these APIs. See the
  [integration guide](docs/external-evidence-integration.md) for permissions,
  capability discovery and retention. Legacy user export excludes the archive,
  change feed, dependency records, erasure fences and typed assertions.
- The backend installation plan and all three templates pin
  `@ai-sdk/provider@4.0.21` to match the language model types in `ai@7.0.127`.
- CLI 0.51 uses `@cortexmemory/templates@3.0.0` with Basic, Chat SDK and Vercel
  AI quickstart 1.7.0. The 2.x catalog remains available to CLI 0.50.
  Convex remains pinned to 1.51.2 in the CLI.

## 0.50.0

The TypeScript SDK, CLI and Vercel AI provider ship together at 0.50.0.

- Set `sourceFirst: true` on a runtime recall request to retrieve the original
  conversation turns behind matched evidence. Source windows keep their anchors
  and turn order. The response includes a trace of the selection.
- Configure a host reranker with `recallReranker` and opt in per request with
  `rerank: true` or a candidate limit. The SDK preserves the original evidence
  and reports whether scoring succeeded, fell back or was skipped.
- Update the SDK and CLI together. The CLI uses the independent
  `@cortexmemory/templates@2.0.0` catalog for Basic, Chat SDK and Vercel AI
  quickstart 1.6.0. Projects using CLI 0.39 stay on the 1.x catalog.
- The CLI pins Convex 1.51.2 in new and existing projects so the installed
  executable matches the CLI's native checks. The SDK keeps its compatible
  peer range. The web templates use Next.js 16.4.6, and the Basic app updates
  Hono and its Node adapter. The SDK and apps use Zod 4.6.7.
- The backend includes gated storage for evidence-backed fact assertions.
  Legacy user export excludes `runtimeFactAssertionHeads` and
  `runtimeFactAssertionVersions`. Schema checks classify these tables.
  Export and restore of assertions remain unqualified.

Installing packages leaves hosted backends unchanged. Review the backend schema
and deployment steps separately before enabling new runtime behavior.

## Ecosystem history

See the [Cortex changelog](https://docs.cortexmemory.dev/whats-new) for additional releases.

- **TypeScript SDK** (`@cortexmemory/sdk`)
- **Python SDK** (`cortex-sdk-python`, archived; historical releases only)
- **CLI** (`@cortexmemory/cli`)
- **Vercel AI Provider** (`@cortexmemory/vercel-ai-provider`)

The new changelog features:

- Visual timeline with monthly groupings
- Filter by package using tabs
- Progressive disclosure (highlights + expandable details)
- Unified view showing how packages evolve together

---

The canonical source is maintained in the cortexmemory.dev repository at `docs-site/docs/whats-new.mdx`.
