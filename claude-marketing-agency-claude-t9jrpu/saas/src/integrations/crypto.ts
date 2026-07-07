import { createCipheriv, createDecipheriv, randomBytes, createHash } from "node:crypto";

// AES-256-GCM encryption for OAuth refresh tokens at rest. The key comes from
// CONNECTION_ENC_KEY (any string; hashed to 32 bytes). Rotating the key
// invalidates stored tokens — users just reconnect.

function key(): Buffer {
  const secret = process.env.CONNECTION_ENC_KEY;
  if (!secret) {
    throw new Error("CONNECTION_ENC_KEY is not set — required to store account credentials");
  }
  return createHash("sha256").update(secret).digest();
}

// Returns iv:tag:ciphertext, all hex.
export function encryptSecret(plain: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const enc = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("hex")}:${tag.toString("hex")}:${enc.toString("hex")}`;
}

export function decryptSecret(payload: string): string {
  const [ivHex, tagHex, dataHex] = payload.split(":");
  if (!ivHex || !tagHex || !dataHex) throw new Error("malformed encrypted secret");
  const decipher = createDecipheriv("aes-256-gcm", key(), Buffer.from(ivHex, "hex"));
  decipher.setAuthTag(Buffer.from(tagHex, "hex"));
  return Buffer.concat([decipher.update(Buffer.from(dataHex, "hex")), decipher.final()]).toString("utf8");
}

export function encryptionConfigured(): boolean {
  return Boolean(process.env.CONNECTION_ENC_KEY);
}
