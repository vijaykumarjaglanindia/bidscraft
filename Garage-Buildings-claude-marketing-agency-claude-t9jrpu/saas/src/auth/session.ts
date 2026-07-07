import type { Request, Response, NextFunction } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

// Multi-tenant user auth (email + password, JWT sessions). This is separate
// from the single admin-token guard in auth.ts that protects the internal
// /api surface — user auth guards the customer-facing /auth and /billing routes.

const TOKEN_TTL = "7d";

function secret(): string {
  const s = process.env.JWT_SECRET;
  if (!s) throw new Error("JWT_SECRET is not configured");
  return s;
}

export function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 12);
}

export function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export interface SessionClaims {
  userId: number;
  accountId: number;
  role: string;
}

export function signToken(claims: SessionClaims): string {
  return jwt.sign(claims, secret(), { expiresIn: TOKEN_TTL });
}

export function verifyToken(token: string): SessionClaims {
  return jwt.verify(token, secret()) as SessionClaims;
}

// Express augmentation so req.session is typed.
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      session?: SessionClaims;
    }
  }
}

// Guard a route for a logged-in user. Reads a Bearer JWT.
export function requireUser(req: Request, res: Response, next: NextFunction) {
  if (!process.env.JWT_SECRET) {
    res.status(500).json({ error: "auth is not configured (JWT_SECRET unset)" });
    return;
  }
  const header = req.headers.authorization ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) {
    res.status(401).json({ error: "unauthorized" });
    return;
  }
  try {
    req.session = verifyToken(token);
    next();
  } catch {
    res.status(401).json({ error: "invalid or expired session" });
  }
}
