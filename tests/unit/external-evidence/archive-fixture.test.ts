import { describe, expect, test } from "@jest/globals";
import { externalSourceInput } from "../../../src/client-runtime/external";
import { semanticHash } from "../../../src/domain/profile";

// Synthetic records only. Fixed byte digests cover CRLF, accents and astral characters.
const records = [
  { id: "post-1", author: "writer-A", at: 1000, replyTo: null,
    text: "The garden may open at 09:30.\r\nFirst draft.", hash: "a4816533d1b2985869a6c9e70614e822a3f83363f2ff8256b11c6d5b50bdb213" },
  { id: "post-2", author: "writer-A", at: 1801000, replyTo: "post-1",
    text: "Tentative only. Verify with the café desk.", hash: "1a642cdf8c21c2e48fa8c89f8aa4015adf1e727f25390d88e628fba6a9976f82" },
  { id: "post-3", author: "writer-B", at: 2001000, replyTo: "post-1",
    text: "Gates unlocked! 🌱", hash: "e8ca9e5fde72ab3824962a5afbecfb2d0e24c9142afc3eb6079ef208501eec39" },
  { id: "post-4", author: "writer-B", at: 2002000, replyTo: "post-3",
    text: "Correction — the gates are still locked.", hash: "4b3d48647dda1ba977b23dcdeb942fd92989c8e5c4c75052434affe0cc13eee5" },
];
const inputs = records.map(({ id, author, at, replyTo, text }) => externalSourceInput({
  provider: "archive", externalSourceId: `garden/${id}`, externalRevision: 1,
  externalEventId: `snapshot-a/${id}`, originalText: text, author: { id: author, name: author },
  authoredAt: at, observedAt: 3_000_000, provenance: { location: `archive://garden/${id}`, captureId: "snapshot-a" },
  metadata: { replyTo }, assetReferences: [], attribution: "unverified_external", extraction: "none",
}));

describe("attributed synthetic archive", () => {
  test("preserves exact original bytes, identities and separate observation times", async () => {
    for (const [index, input] of inputs.entries()) {
      const row = records[index]!;
      expect(await semanticHash(input.originalText)).toBe(row.hash);
      expect(input.externalSourceId).toBe(`garden/${row.id}`);
      expect(input.author.id).toBe(row.author);
      expect(input.authoredAt).toBeLessThan(input.observedAt);
      expect(input).toMatchObject({ attribution: "unverified_external", extraction: "none", assetReferences: [] });
    }
  });

  test("qualifications and corrections remain separate from the messages they reference", () => {
    expect(new Set(inputs.map(input => input.externalSourceId)).size).toBe(4);
    expect(inputs[1]!.metadata).toEqual({ replyTo: records[0]!.id });
    expect(inputs[1]!.author).toEqual(inputs[0]!.author);
    expect(inputs[1]!.authoredAt! - inputs[0]!.authoredAt!).toBeGreaterThan(20 * 60_000);
    expect(inputs[3]!.metadata).toEqual({ replyTo: records[2]!.id });
    expect(inputs[3]!.author).toEqual(inputs[2]!.author);
    expect(inputs[3]!.authoredAt).toBeGreaterThan(inputs[2]!.authoredAt!);
  });

  test("retains line endings and Unicode without a remote transport", () => {
    expect(inputs[0]!.originalText).toContain("\r\n");
    expect(inputs[2]!.originalText).toContain("🌱");
    expect(inputs.every(input => input.provenance.location?.startsWith("archive://"))).toBe(true);
    expect(JSON.stringify(inputs)).not.toMatch(/https?:\/\/|[?&](?:token|signature)=/i);
  });
});
