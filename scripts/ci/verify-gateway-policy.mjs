import { pathToFileURL } from "node:url";
import { tsImport } from "tsx/esm/api";

// Installation alone allows historical manifests. Check the same compiled registry
// and half-open time window as dispatch before modifying either disposable target.
const { lookupDeploymentManifest, isTrustedDeploymentManifest } =
  await tsImport("../../convex-dev/runtimeModelPolicyBootstrap.ts", import.meta.url);

export function verifyGatewayPolicy(env, now = Date.now()) {
  const revision = env.CORTEX_CI_MODEL_MANIFEST_REVISION;
  const manifest = lookupDeploymentManifest(env.CORTEX_CI_MODEL_MANIFEST_ID, Number(revision));
  if (!manifest || String(manifest.revision) !== revision || !isTrustedDeploymentManifest(manifest)) {
    throw new Error("CI_GATEWAY_REVIEWED_MANIFEST_REQUIRED");
  }
  const proofs = new Map(manifest.dispatchEvidence.map(proof => [proof.receiptId, proof]));
  if (!manifest.qualifications.length || proofs.size !== manifest.qualifications.length ||
    proofs.size !== manifest.dispatchEvidence.length) throw new Error("CI_GATEWAY_EVIDENCE_INCOMPLETE");
  for (const { receiptId } of manifest.qualifications) {
    const proof = proofs.get(receiptId);
    if (!proof || !Number.isSafeInteger(now) || !Number.isSafeInteger(proof.checkedAt) ||
      !Number.isSafeInteger(proof.expiresAt) || proof.checkedAt > now) {
      throw new Error("CI_GATEWAY_EVIDENCE_INVALID");
    }
    if (now >= proof.expiresAt) {
      throw new Error(`CI_GATEWAY_EVIDENCE_EXPIRED revision ${revision} at ${new Date(proof.expiresAt).toISOString()}. Renew native observations before retrying.`);
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    verifyGatewayPolicy(process.env);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
