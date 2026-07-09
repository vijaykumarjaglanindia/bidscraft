import { Router } from "express";
import type { Request, Response, NextFunction } from "express";
import { eq } from "drizzle-orm";
import { db, schema } from "../db/index.js";
import { hashPassword, verifyPassword, signToken, requireUser } from "../auth/session.js";
import { grantCredits, signupCredits } from "../billing/credits.js";
import { rateLimit } from "../middleware/rateLimit.js";

export const auth = Router();

const h =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>) =>
  (req: Request, res: Response, next: NextFunction) =>
    Promise.resolve(fn(req, res, next)).catch(next);

const emailRe = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

// Throttle the unauthenticated credential endpoints per IP: enough headroom for
// a human fat-fingering a password, tight enough to stop brute-force / spam.
const credentialLimiter = rateLimit({
  name: "auth",
  windowMs: 5 * 60_000,
  max: 12,
});

// Sign up: creates an account + its owner user. Starts on the free plan;
// choosing a paid plan happens at checkout (see routes/billing.ts).
auth.post(
  "/signup",
  credentialLimiter,
  h(async (req, res) => {
    const { email, password, name, accountName } = req.body ?? {};
    if (!email || !emailRe.test(String(email))) {
      res.status(400).json({ error: "a valid email is required" });
      return;
    }
    if (!password || String(password).length < 8) {
      res.status(400).json({ error: "password must be at least 8 characters" });
      return;
    }
    const [existing] = await db
      .select({ id: schema.users.id })
      .from(schema.users)
      .where(eq(schema.users.email, String(email).toLowerCase()));
    if (existing) {
      res.status(409).json({ error: "an account with this email already exists" });
      return;
    }
    const [account] = await db
      .insert(schema.accounts)
      .values({ name: accountName ? String(accountName) : `${email}'s workspace` })
      .returning();
    const [user] = await db
      .insert(schema.users)
      .values({
        accountId: account.id,
        email: String(email).toLowerCase(),
        name: name ? String(name) : null,
        passwordHash: await hashPassword(String(password)),
        role: "owner",
      })
      .returning({ id: schema.users.id, email: schema.users.email, role: schema.users.role });
    // Starter credits so a new account can try the product before subscribing.
    await grantCredits(account.id, signupCredits(), "signup_bonus");
    const token = signToken({ userId: user.id, accountId: account.id, role: user.role });
    res.status(201).json({ token, user, account: { id: account.id, planKey: account.planKey } });
  }),
);

auth.post(
  "/login",
  credentialLimiter,
  h(async (req, res) => {
    const { email, password } = req.body ?? {};
    if (!email || !password) {
      res.status(400).json({ error: "email and password are required" });
      return;
    }
    const [user] = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.email, String(email).toLowerCase()));
    if (!user || !(await verifyPassword(String(password), user.passwordHash))) {
      res.status(401).json({ error: "invalid email or password" });
      return;
    }
    const token = signToken({ userId: user.id, accountId: user.accountId, role: user.role });
    res.json({ token, user: { id: user.id, email: user.email, name: user.name, role: user.role } });
  }),
);

auth.get(
  "/me",
  requireUser,
  h(async (req, res) => {
    const claims = req.session!;
    const [account] = await db
      .select()
      .from(schema.accounts)
      .where(eq(schema.accounts.id, claims.accountId));
    res.json({ user: claims, account });
  }),
);
