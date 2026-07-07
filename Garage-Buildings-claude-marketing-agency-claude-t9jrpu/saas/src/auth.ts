import type { Request, Response, NextFunction } from "express";

// Free/internal tier: one admin bearer token. Replace with real multi-user
// auth (sessions/JWT + per-client roles) before exposing to clients directly.
export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const token = process.env.ADMIN_TOKEN;
  if (!token) {
    res.status(500).json({ error: "ADMIN_TOKEN not configured on the server" });
    return;
  }
  const header = req.headers.authorization ?? "";
  if (header !== `Bearer ${token}`) {
    res.status(401).json({ error: "unauthorized" });
    return;
  }
  next();
}
