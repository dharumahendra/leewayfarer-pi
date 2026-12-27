// Everything that depends on DATA_ENCRYPTION_KEY. Losing or changing that key makes stored amounts unreadable.
import { createCipheriv, createDecipheriv, createHmac, hkdfSync, randomBytes } from "node:crypto";

const IV_BYTES = 12;
const TAG_BYTES = 16;

/** A separate key for each purpose, so one use can never weaken the other. */
function deriveKey(purpose: "amounts" | "trial"): Buffer {
  const master = Buffer.from(process.env.DATA_ENCRYPTION_KEY ?? "", "base64");
  if (master.length !== 32) throw new Error("DATA_ENCRYPTION_KEY must be 32 random bytes in base64");
  return Buffer.from(hkdfSync("sha256", master, "", purpose, 32));
}

/** AES-256-GCM. `place` names the row and column, so a value copied to another place does not decrypt. */
export function encrypt(text: string, place: string): string {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv("aes-256-gcm", deriveKey("amounts"), iv).setAAD(Buffer.from(place));
  const data = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), data]).toString("base64");
}

/** Throws when the value was changed, moved, or encrypted with another key. */
export function decrypt(stored: string, place: string): string {
  const bytes = Buffer.from(stored, "base64");
  const tagEnd = IV_BYTES + TAG_BYTES;
  const decipher = createDecipheriv("aes-256-gcm", deriveKey("amounts"), bytes.subarray(0, IV_BYTES), {
    authTagLength: TAG_BYTES,
  });
  decipher.setAAD(Buffer.from(place)).setAuthTag(bytes.subarray(IV_BYTES, tagEnd));
  return Buffer.concat([decipher.update(bytes.subarray(tagEnd)), decipher.final()]).toString("utf8");
}

/** Recognises a Pi account that already had its trial, also after that account was deleted (D-24). */
export function trialFingerprint(piUid: string): string {
  return createHmac("sha256", deriveKey("trial")).update(piUid).digest("base64url");
}
