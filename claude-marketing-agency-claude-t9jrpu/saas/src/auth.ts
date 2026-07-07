import type { Request, Response, NextFunction } from "express";
import { timingSafeEqual } from "node:crypto";

// Constant-time compare so a wrong token can't be recovered by timing the
// response. Returns false on any length mismatch (timingSafeEqual throws on
// unequal-length buffers).
function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ab.length !== bb.length) return false;
  return timingSafeEqual(ab, bb);
}

// Free/internal tier: one admin bearer token. Replace with real multi-user
// auth (sessions/JWT + per-client roles) before exposing to clients directly.
export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const token = process.env.ADMIN_TOKEN;
  if (!token) {
    res.status(500).json({ error: "ADMIN_TOKEN not configured on the server" });
    return;
  }
  const header = req.headers.authorization ?? "";
  if (!safeEqual(header, `Bearer ${token}`)) {
    res.status(401).json({ error: "unauthorized" });
    return;
  }
  next();
}
