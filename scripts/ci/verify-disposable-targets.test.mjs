import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { verifyDisposableCiTargets } from "./verify-disposable-targets.mjs";

const valid = () => ({
  CORTEX_CI_DISPOSABLE_DEPLOYMENTS: JSON.stringify(["owned-sdk-123", "owned-cli-456"]),
  CONVEX_DEPLOY_KEY: "dev:owned-sdk-123|synthetic-secret",
  CONVEX_URL: "https://owned-sdk-123.convex.cloud",
  CONVEX_DEPLOY_KEY_CLI: "dev:owned-cli-456|synthetic-secret",
  CONVEX_URL_CLI: "https://owned-cli-456.convex.cloud",
});

test("accepts separately approved development selectors without returning keys", () => {
  const result = verifyDisposableCiTargets(valid());
  assert.equal(result.length, 2);
  assert.equal(result.every(target => target.deploymentType === "dev"), true);
  assert.equal(JSON.stringify(result).includes("synthetic-secret"), false);
});

for (const key of ["prod:owned-sdk-123|synthetic-secret", "preview:owned-sdk-123|synthetic-secret", "project:team:project|synthetic-secret", "untyped-legacy-secret", "dev:owned-sdk-123|", "dev:owned-sdk-123|one|two"]) {
  test(`rejects unsafe deployment key class ${key.split(":")[0]}`, () => {
    const env = valid(); env.CONVEX_DEPLOY_KEY = key;
    assert.throws(() => verifyDisposableCiTargets(env), error => error.message === "CI_REQUIRES_DEVELOPMENT_DEPLOYMENT_KEY" && !error.message.includes("synthetic-secret"));
  });
}

test("rejects either production target before any SDK deployment can begin", () => {
  const env = valid(); env.CONVEX_DEPLOY_KEY_CLI = "prod:owned-cli-456|synthetic-secret";
  assert.throws(() => verifyDisposableCiTargets(env), /CI_REQUIRES_DEVELOPMENT_DEPLOYMENT_KEY/);
});
test("requires an explicit administrator supplied disposable allowlist", () => {
  const env = valid(); delete env.CORTEX_CI_DISPOSABLE_DEPLOYMENTS;
  assert.throws(() => verifyDisposableCiTargets(env), /CI_DISPOSABLE_TARGET_ALLOWLIST_REQUIRED/);
});
test("rejects a valid dev key for another target", () => {
  const env = valid(); env.CONVEX_DEPLOY_KEY = "dev:another-project-789|synthetic-secret";
  assert.throws(() => verifyDisposableCiTargets(env), /CI_TARGET_NOT_APPROVED_DISPOSABLE/);
});
test("rejects target URL substitution", () => {
  const env = valid(); env.CONVEX_URL = "https://another-project-789.convex.cloud";
  assert.throws(() => verifyDisposableCiTargets(env), /CI_DEPLOYMENT_URL_MISMATCH/);
});
test("requires isolated SDK and CLI targets", () => {
  const env = valid(); env.CONVEX_DEPLOY_KEY_CLI = env.CONVEX_DEPLOY_KEY; env.CONVEX_URL_CLI = env.CONVEX_URL;
  assert.throws(() => verifyDisposableCiTargets(env), /CI_REQUIRES_ISOLATED_SDK_AND_CLI_TARGETS/);
});

const runGuard = env => spawnSync(process.execPath, [
  fileURLToPath(new URL("./verify-disposable-targets.mjs", import.meta.url)),
], { env, encoding: "utf8", timeout: 10000, windowsHide: true });

test("guard CLI uses only fixed failure labels in deterministic validation order", () => {
  for (const [overrides, reason] of [
    [{ CORTEX_CI_DISPOSABLE_DEPLOYMENTS: "{" }, "CI_DISPOSABLE_TARGET_ALLOWLIST_REQUIRED"],
    [{ CORTEX_CI_DISPOSABLE_DEPLOYMENTS: "[]" }, "CI_DISPOSABLE_TARGET_ALLOWLIST_INVALID"],
    [{ CONVEX_DEPLOY_KEY: undefined }, "CI_REQUIRES_DEVELOPMENT_DEPLOYMENT_KEY SDK MISSING"],
    [{ CONVEX_DEPLOY_KEY: "" }, "CI_REQUIRES_DEVELOPMENT_DEPLOYMENT_KEY SDK MISSING"],
    [{ CONVEX_DEPLOY_KEY: valid().CONVEX_DEPLOY_KEY + " " }, "CI_REQUIRES_DEVELOPMENT_DEPLOYMENT_KEY SDK FORMAT WHITESPACE"],
    [{ CONVEX_DEPLOY_KEY_CLI: "" }, "CI_REQUIRES_DEVELOPMENT_DEPLOYMENT_KEY CLI MISSING"],
    [{ CONVEX_DEPLOY_KEY_CLI: "incomplete" }, "CI_REQUIRES_DEVELOPMENT_DEPLOYMENT_KEY CLI FORMAT TYPE"],
    [{ CONVEX_URL: valid().CONVEX_URL + "/", CONVEX_DEPLOY_KEY_CLI: "" }, "CI_DEPLOYMENT_URL_MISMATCH SDK"],
    [{ CONVEX_URL_CLI: valid().CONVEX_URL_CLI + "/" }, "CI_DEPLOYMENT_URL_MISMATCH CLI"],
    [{ CONVEX_DEPLOY_KEY: valid().CONVEX_DEPLOY_KEY.replace("owned", "unlisted") }, "CI_TARGET_NOT_APPROVED_DISPOSABLE SDK"],
    [{ CONVEX_DEPLOY_KEY_CLI: valid().CONVEX_DEPLOY_KEY, CONVEX_URL_CLI: valid().CONVEX_URL }, "CI_REQUIRES_ISOLATED_SDK_AND_CLI_TARGETS"],
  ]) {
    const child = runGuard({ ...valid(), ...overrides });
    assert.equal(child.status, 1);
    assert.equal(child.stdout, "");
    assert.equal(child.stderr.trim(), reason);
  }
});

test("rejected development keys report only fixed categories for both roles", () => {
  for (const [role, field] of [["SDK", "CONVEX_DEPLOY_KEY"], ["CLI", "CONVEX_DEPLOY_KEY_CLI"]]) {
    const key = valid()[field];
    for (const [value, detail] of [
      [key + "\r\n", "WHITESPACE"],
      ['"' + key + '"', "WRAPPER"],
      ["export CONVEX_DEPLOY_KEY=" + key, "WRAPPER"],
      [key.replace("dev:", "prod:"), "TYPE"],
      [key.replace("dev:", "preview:"), "TYPE"],
      [key.slice(4), "TYPE"],
      [key.replaceAll("|", ""), "DELIMITER"],
      [key + "|extra", "DELIMITER"],
      [key.replace("owned-", "bad_"), "DEPLOYMENT_NAME"],
      [key.replace("synthetic-secret", ""), "TOKEN_MISSING"],
    ]) {
      const env = { ...valid(), [field]: value };
      const code = "CI_REQUIRES_DEVELOPMENT_DEPLOYMENT_KEY";
      assert.throws(() => verifyDisposableCiTargets(env), error =>
        error.message === code && error.role === role && error.reason === "FORMAT" && error.detail === detail);
      const child = runGuard(env);
      assert.equal(child.status, 1);
      assert.equal(child.stdout, "");
      assert.equal(child.stderr.trim(), [code, role, "FORMAT", detail].join(" "));
    }
  }
});

test("guard CLI omits key-derived selectors on success", () => {
  const child = runGuard(valid());
  assert.equal(child.status, 0);
  assert.equal(child.stderr, "");
  assert.deepEqual(JSON.parse(child.stdout), {
    version: 1, status: "APPROVED_DEVELOPMENT_SELECTORS", liveServiceQualification: false,
  });
});
