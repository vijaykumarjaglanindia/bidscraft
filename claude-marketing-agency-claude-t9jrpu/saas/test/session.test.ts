import { describe, it, expect, beforeEach, afterEach } from "vitest";
import {
  hashPassword,
  verifyPassword,
  signToken,
  verifyToken,
  type SessionClaims,
} from "../src/auth/session.js";

describe("session auth", () => {
  const original = process.env.JWT_SECRET;

  beforeEach(() => {
    process.env.JWT_SECRET = "test-jwt-secret-do-not-use-in-prod";
  });

  afterEach(() => {
    if (original === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = original;
  });

  it("hashes and verifies a password (correct vs wrong)", async () => {
    const hash = await hashPassword("hunter2");
    expect(hash).not.toBe("hunter2");
    expect(await verifyPassword("hunter2", hash)).toBe(true);
    expect(await verifyPassword("wrong-password", hash)).toBe(false);
  });

  it("round-trips a signed token", () => {
    const claims: SessionClaims = { userId: 7, accountId: 42, role: "owner" };
    const token = signToken(claims);
    const decoded = verifyToken(token);
    expect(decoded).toMatchObject(claims);
  });

  it("throws when verifying a bad token", () => {
    expect(() => verifyToken("not.a.jwt")).toThrow();
  });

  it("throws when verifying a token signed with a different secret", () => {
    const token = signToken({ userId: 1, accountId: 1, role: "owner" });
    process.env.JWT_SECRET = "a-completely-different-secret";
    expect(() => verifyToken(token)).toThrow();
  });
});
