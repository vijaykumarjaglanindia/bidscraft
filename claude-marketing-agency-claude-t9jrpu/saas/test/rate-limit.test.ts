import { describe, it, expect, vi } from "vitest";
import type { Request, Response } from "express";
import { rateLimit } from "../src/middleware/rateLimit.js";

// Minimal Express req/res doubles — enough to exercise the limiter's counting,
// 429 rejection, and per-key isolation without spinning up a server.
function mkReq(ip: string): Request {
  return { headers: {}, ip, socket: { remoteAddress: ip } } as unknown as Request;
}
function mkRes() {
  const res: Record<string, unknown> = {};
  res.statusCode = 200;
  res.headers = {} as Record<string, string>;
  res.setHeader = vi.fn((k: string, v: string) => {
    (res.headers as Record<string, string>)[k] = v;
  });
  res.status = vi.fn((c: number) => {
    res.statusCode = c;
    return res;
  });
  res.json = vi.fn(() => res);
  return res as unknown as Response & { statusCode: number };
}

describe("rateLimit", () => {
  it("allows up to `max` requests then rejects with 429", () => {
    const mw = rateLimit({ name: "t", windowMs: 60_000, max: 3 });
    const req = mkReq("1.1.1.1");
    let allowed = 0;
    for (let i = 0; i < 5; i++) {
      const res = mkRes();
      const next = vi.fn();
      mw(req, res, next);
      if (next.mock.calls.length) allowed++;
      else expect(res.statusCode).toBe(429);
    }
    expect(allowed).toBe(3);
  });

  it("counts each key independently", () => {
    const mw = rateLimit({ name: "t", windowMs: 60_000, max: 1 });
    const a = mkRes();
    const b = mkRes();
    const nextA = vi.fn();
    const nextB = vi.fn();
    mw(mkReq("2.2.2.2"), a, nextA);
    mw(mkReq("3.3.3.3"), b, nextB);
    expect(nextA).toHaveBeenCalled();
    expect(nextB).toHaveBeenCalled();
  });

  it("sets a Retry-After header when limited", () => {
    const mw = rateLimit({ name: "t", windowMs: 60_000, max: 1 });
    const req = mkReq("4.4.4.4");
    mw(req, mkRes(), vi.fn()); // consume the one allowed
    const res = mkRes();
    mw(req, res, vi.fn());
    expect(res.statusCode).toBe(429);
    expect((res as unknown as { headers: Record<string, string> }).headers["Retry-After"]).toBeDefined();
  });

  it("honours a custom keyOf so one key's limit doesn't affect another", () => {
    const mw = rateLimit({
      name: "t",
      windowMs: 60_000,
      max: 1,
      keyOf: (r) => String((r as unknown as { acct: string }).acct),
    });
    const r1 = { headers: {}, acct: "A" } as unknown as Request;
    const r2 = { headers: {}, acct: "B" } as unknown as Request;
    const n1 = vi.fn();
    const n2 = vi.fn();
    mw(r1, mkRes(), n1);
    mw(r2, mkRes(), n2);
    expect(n1).toHaveBeenCalled();
    expect(n2).toHaveBeenCalled();
  });
});
