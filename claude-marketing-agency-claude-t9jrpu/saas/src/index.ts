import "dotenv/config";
import express from "express";
import type { NextFunction, Request, Response } from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { api } from "./routes/api.js";
import { auth } from "./routes/auth.js";
import { billing, billingWebhook } from "./routes/billing.js";
import { connections } from "./routes/connections.js";
import { oauthConnect, googleOAuthCallback } from "./routes/oauth.js";
import { requireAuth } from "./auth/authorize.js";
import { reloadSchedules } from "./engine/scheduler.js";
import { providerStatus } from "./engine/provider.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const app = express();

// CORS — the React tool (app/) and Next.js site (web/) call this API from other
// origins. Allowed origins come from CORS_ORIGINS (comma-separated); default to
// the local dev ports. Reflects only allowed origins; supports the bearer flow.
const allowedOrigins = (
  process.env.CORS_ORIGINS ?? "http://localhost:5173,http://localhost:3000"
)
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);
app.use((req: Request, res: Response, next: NextFunction) => {
  const origin = req.headers.origin;
  if (origin && allowedOrigins.includes(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,PATCH,DELETE,OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Authorization,Content-Type");
    res.setHeader("Access-Control-Max-Age", "600");
  }
  if (req.method === "OPTIONS") {
    res.sendStatus(204);
    return;
  }
  next();
});

// Stripe webhook needs the raw body for signature verification, so it is
// registered BEFORE the JSON body parser and outside the admin guard (it
// authenticates via the Stripe signature instead).
app.post("/billing/webhook", express.raw({ type: "application/json" }), billingWebhook);

app.use(express.json({ limit: "5mb" }));

app.get("/health", (_req, res) => res.json({ ok: true }));

// Public OAuth callback (Google redirects the browser here after consent).
app.get("/oauth/google/callback", googleOAuthCallback);

// Customer-facing surfaces (JWT user auth, guarded inside each router):
app.use("/auth", auth);
app.use("/billing", billing);

// Product API — authenticated as the operator (admin token) or a customer
// (user JWT). Each route scopes data to the caller's account (see routes).
app.use("/api", requireAuth, api);
app.use("/api", requireAuth, connections);
app.use("/api", requireAuth, oauthConnect);

app.use(express.static(path.join(here, "..", "public")));

// Central error handler — catches rejections forwarded by the async wrappers in
// the route modules so failed requests return JSON instead of hanging.
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error("[api] unhandled error:", err);
  if (res.headersSent) return;
  res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
});

// Surface missing critical config loudly at boot — the usual cause of "sign-in
// doesn't work" on a fresh deploy.
function checkConfig() {
  const missing: string[] = [];
  if (!process.env.DATABASE_URL) missing.push("DATABASE_URL (nothing will persist)");
  if (!process.env.ADMIN_TOKEN) missing.push("ADMIN_TOKEN (operator /api access is disabled)");
  if (!process.env.JWT_SECRET) missing.push("JWT_SECRET (customer sign-up/sign-in will fail)");
  const provider = providerStatus();
  if (!provider.configured) {
    missing.push(
      "analysis credentials (set ANTHROPIC_API_KEY, or a Claude subscription token in CLAUDE_CODE_OAUTH_TOKEN — role runs & chat will fail)",
    );
  }
  if (missing.length) {
    console.warn("[config] ⚠ missing environment variables:");
    for (const m of missing) console.warn(`  - ${m}`);
  }
  console.log(
    `[config] analysis provider = ${provider.provider} (${provider.configured ? "configured" : "NOT configured"}), model = ${provider.model}`,
  );
  console.log(`[config] CORS_ORIGINS = ${allowedOrigins.join(", ") || "(none)"}`);
}

const port = Number(process.env.PORT ?? 3000);
app.listen(port, async () => {
  console.log(`Claude Marketing Agency platform on :${port}`);
  checkConfig();
  // In external mode (default, correct for autoscale) this is a no-op and the
  // schedules fire from `npm run tick` / POST /api/cron/tick instead.
  try {
    await reloadSchedules();
  } catch (err) {
    console.error("scheduler init failed (is DATABASE_URL set and migrated?):", err);
  }
});
