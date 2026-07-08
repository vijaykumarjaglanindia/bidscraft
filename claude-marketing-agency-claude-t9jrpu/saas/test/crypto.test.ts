import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { encryptSecret, decryptSecret, encryptionConfigured } from "../src/integrations/crypto.js";

describe("crypto", () => {
  const original = process.env.CONNECTION_ENC_KEY;

  beforeEach(() => {
    process.env.CONNECTION_ENC_KEY = "test-encryption-key-abc123";
  });

  afterEach(() => {
    if (original === undefined) delete process.env.CONNECTION_ENC_KEY;
    else process.env.CONNECTION_ENC_KEY = original;
  });

  it("round-trips encrypt → decrypt", () => {
    const secret = "refresh-token-4//abcDEF_-value";
    const payload = encryptSecret(secret);
    expect(payload).not.toContain(secret);
    expect(payload.split(":")).toHaveLength(3);
    expect(decryptSecret(payload)).toBe(secret);
  });

  it("throws when the payload is tampered with", () => {
    const payload = encryptSecret("sensitive");
    const [iv, tag, data] = payload.split(":");
    // Flip the last hex nibble of the ciphertext so the GCM auth tag fails.
    const flipped = data.slice(0, -1) + (data.endsWith("0") ? "1" : "0");
    expect(() => decryptSecret(`${iv}:${tag}:${flipped}`)).toThrow();
  });

  it("throws on a malformed payload", () => {
    expect(() => decryptSecret("not-a-valid-payload")).toThrow(/malformed/);
  });

  it("encryptionConfigured reflects the env var", () => {
    expect(encryptionConfigured()).toBe(true);
    delete process.env.CONNECTION_ENC_KEY;
    expect(encryptionConfigured()).toBe(false);
  });
});
