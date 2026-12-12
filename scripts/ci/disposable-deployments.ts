/** A bare name retains its historical dev-only meaning. A prod slot requires
 * an explicit typed entry, even in a project dedicated entirely to CI. */
export function disposableDeployments(
  entries: unknown,
): ReadonlyMap<string, "dev" | "prod"> | undefined {
  if (!Array.isArray(entries) || entries.length < 2 || entries.length > 16) return;
  const targets = new Map<string, "dev" | "prod">();
  for (const entry of entries) {
    if (typeof entry !== "string") return;
    const match = /^(?:(dev|prod):)?([a-z][a-z0-9-]{2,80})$/.exec(entry);
    if (!match || targets.has(match[2])) return;
    targets.set(match[2], match[1] === "prod" ? "prod" : "dev");
  }
  return targets;
}

/** Consumer jobs receive no deploy keys. Match only exact canonical URLs. */
export function isDisposableUrl(entries: unknown, url: unknown): boolean {
  const targets = disposableDeployments(entries);
  if (!targets) return false;
  for (const name of targets.keys()) {
    if (url === `https://${name}.convex.cloud`) return true;
  }
  return false;
}
