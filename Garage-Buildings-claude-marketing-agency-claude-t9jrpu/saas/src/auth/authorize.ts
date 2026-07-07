import type { Request, Response, NextFunction } from "express";
import { timingSafeEqual } from "node:crypto";
import { verifyToken } from "./session.js";

// Unified authorization for the /api surface. A request is authenticated as
// either the operator (the single ADMIN_TOKEN — full, unscoped access) or a
// customer (a user JWT — access scoped to that user's account). Routes read
// req.auth to decide what data the caller may see or change.

export type AuthCtx =
  | { mode: "admin" }
  | { mode: "user"; userId: number; accountId: number; role: string };

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      auth?: AuthCtx;
    }
  }
}

function constantEquals(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ab.length !== bb.length) return false;
  return timingSafeEqual(ab, bb);
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization ?? "";

  // Operator: exact admin-token match (constant-time).
  const adminToken = process.env.ADMIN_TOKEN;
  if (adminToken && constantEquals(header, `Bearer ${adminToken}`)) {
    req.auth = { mode: "admin" };
    next();
    return;
  }

  // Customer: a valid session JWT.
  const bearer = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (bearer && process.env.JWT_SECRET) {
    try {
      const claims = verifyToken(bearer);
      req.auth = {
        mode: "user",
        userId: claims.userId,
        accountId: claims.accountId,
        role: claims.role,
      };
      next();
      return;
    } catch {
      /* fall through to 401 */
    }
  }

  res.status(401).json({ error: "unauthorized" });
}

// Operator-only guard for routes that must never be reachable by a customer
// (e.g. the cron tick). Use after requireAuth.
export function adminOnly(req: Request, res: Response, next: NextFunction) {
  if (req.auth?.mode !== "admin") {
    res.status(403).json({ error: "operator access required" });
    return;
  }
  next();
}

// The account a request is limited to, or null for the operator (unrestricted).
export function accountScope(req: Request): number | null {
  return req.auth?.mode === "user" ? req.auth.accountId : null;
}
