import { pathToFileURL } from "node:url";

// Only fixed codes and role labels may reach the CLI. Do not echo a selector.
class TargetCheckError extends Error {
  constructor(code, role, reason, detail) {
    super(code);
    this.role = role;
    this.reason = reason;
    this.detail = detail;
  }
}

// Classify only keys the development-key check already rejected. Never repair or echo input.
function rejectedKeyFormat(key) {
  if (typeof key !== "string") return undefined;
  if (/^(?:["'`]|(?:export\s+)?[A-Za-z_][A-Za-z0-9_]*\s*=)/.test(key)) return "WRAPPER";
  if (/\s/.test(key)) return "WHITESPACE";
  if (!key.startsWith("dev:")) return "TYPE";
  if (!key.includes("|") || key.indexOf("|") !== key.lastIndexOf("|")) return "DELIMITER";
  if (key.endsWith("|")) return "TOKEN_MISSING";
  return "DEPLOYMENT_NAME";
}

/** Fail before either deployment or purge. Never include credential values in errors. */
export function verifyDisposableCiTargets(env) {
  const deny = (code, role, reason, detail) => { throw new TargetCheckError(code, role, reason, detail); };
  let approved;
  try { approved = JSON.parse(env.CORTEX_CI_DISPOSABLE_DEPLOYMENTS ?? ""); }
  catch { deny("CI_DISPOSABLE_TARGET_ALLOWLIST_REQUIRED"); }
  if (!Array.isArray(approved) || approved.length < 2 || approved.length > 16
    || approved.some(name => typeof name !== "string" || !/^[a-z][a-z0-9-]{2,80}$/.test(name))
    || new Set(approved).size !== approved.length) deny("CI_DISPOSABLE_TARGET_ALLOWLIST_INVALID");
  const targets = [];
  for (const suffix of ["", "_CLI"]) {
    const role = suffix ? "CLI" : "SDK";
    const key = env[`CONVEX_DEPLOY_KEY${suffix}`];
    const match = typeof key === "string" && /^dev:([a-z][a-z0-9-]{2,80})\|([^\s|]+)$/.exec(key);
    if (!match) {
      const missing = key === undefined || key === null || key === "";
      deny("CI_REQUIRES_DEVELOPMENT_DEPLOYMENT_KEY", role, missing ? "MISSING" : "FORMAT",
        missing ? undefined : rejectedKeyFormat(key));
    }
    const name = match[1];
    if (!approved.includes(name)) deny("CI_TARGET_NOT_APPROVED_DISPOSABLE", role);
    if (env[`CONVEX_URL${suffix}`] !== `https://${name}.convex.cloud`) deny("CI_DEPLOYMENT_URL_MISMATCH", role);
    targets.push({ kind: suffix ? "cli" : "sdk", deploymentName: name, deploymentType: "dev" });
  }
  if (targets[0].deploymentName === targets[1].deploymentName) deny("CI_REQUIRES_ISOLATED_SDK_AND_CLI_TARGETS");
  return targets;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    verifyDisposableCiTargets(process.env);
    console.log(JSON.stringify({ version: 1, status: "APPROVED_DEVELOPMENT_SELECTORS", liveServiceQualification: false }));
  } catch (error) {
    console.error(error instanceof TargetCheckError
      ? [error.message, error.role, error.reason, error.detail].filter(Boolean).join(" ")
      : "CI_TARGET_VERIFICATION_FAILED");
    process.exitCode = 1;
  }
}
