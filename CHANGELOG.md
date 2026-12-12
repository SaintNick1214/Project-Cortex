# Changelog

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
