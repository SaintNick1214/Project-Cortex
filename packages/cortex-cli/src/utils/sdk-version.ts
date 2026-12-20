import { createRequire } from "node:module";

// Read the CLI's own release manifest. The source workspace uses a caret
// dependency. Published CLIs pin the SDK selected by the release planner.
export function sdkVersionFromDependency(spec: unknown): string {
  const match = typeof spec === "string"
    ? /^\^?(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.exec(spec)
    : null;
  if (!match || match[0] !== spec || !match.slice(1).map(Number).every(Number.isSafeInteger))
    throw new Error("CLI manifest requires a stable SDK version");
  return match.slice(1).join(".");
}

const manifest = createRequire(import.meta.url)("../../package.json");
export const SDK_VERSION = sdkVersionFromDependency(manifest.dependencies?.["@cortexmemory/sdk"]);
