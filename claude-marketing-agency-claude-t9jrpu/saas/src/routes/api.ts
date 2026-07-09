import { Router } from "express";
import type { Request, Response, NextFunction } from "express";
import multer from "multer";
import { desc, eq, and } from "drizzle-orm";
import { db, schema } from "../db/index.js";
import { ROLES, getRole } from "../engine/roles.js";
import { runRole } from "../engine/runner.js";
import { reloadSchedules, runDueSchedules } from "../engine/scheduler.js";
import { executeAction } from "../integrations/index.js";
import { chatWithAccount, type ChatTurn } from "../engine/chat.js";
import { accountScope, adminOnly } from "../auth/authorize.js";
import { getBalance, InsufficientCreditsError } from "../billing/credits.js";
import { providerStatus, testProvider } from "../engine/provider.js";
import { rateLimit } from "../middleware/rateLimit.js";

export const api = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 20 * 1024 * 1024 } });

// Throttle the token-expensive endpoints (role runs and chat) per caller so a
// single account can't stampede the model — protecting both cost and latency
// for everyone else. Keyed by account (customers) or "admin" (operator).
const analysisLimiter = rateLimit({
  name: "analysis",
  windowMs: 60_000,
  max: 20,
  keyOf: (req) =>
    req.auth?.mode === "user" ? `acct:${req.auth.accountId}` : "admin",
});

// Express 4 does not forward rejections from async handlers to the error
// middleware, so an unhandled DB error would leave the request hanging. Wrap
// every async handler so rejections reach the error handler in index.ts.
type AsyncHandler = (req: Request, res: Response, next: NextFunction) => Promise<unknown>;
const h =
  (fn: AsyncHandler) => (req: Request, res: Response, next: NextFunction) =>
    Promise.resolve(fn(req, res, next)).catch(next);

// Parse a positive-integer path param, or null if it isn't one (avoids NaN
// flowing into queries / inserts).
function parseId(v: string): number | null {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? n : null;
}

// Authorize access to a client for the current caller. The operator (admin)
// may access any client; a customer may access only clients owned by their
// account. On failure this responds (404 to avoid leaking existence) and
// returns false — callers must `return` when it returns false.
async function assertClient(req: Request, res: Response, clientId: number): Promise<boolean> {
  const [c] = await db
    .select({ accountId: schema.clients.accountId })
    .from(schema.clients)
    .where(eq(schema.clients.id, clientId));
  if (!c) {
    res.status(404).json({ error: "not found" });
    return false;
  }
  const scope = accountScope(req);
  if (scope !== null && c.accountId !== scope) {
    res.status(404).json({ error: "not found" });
    return false;
  }
  return true;
}

// ---- Analysis provider (operator only) ----
// Which Claude backend runs the analysis — the API key or a Claude
// subscription — plus the active model. Secret-free.
api.get("/provider", adminOnly, (_req, res) => {
  res.json(providerStatus());
});

// Live one-token ping to confirm the configured provider authenticates.
api.post("/provider/test", adminOnly, h(async (_req, res) => {
  res.json(await testProvider());
}));

// ---- Roles ----
api.get("/roles", (_req, res) => {
  res.json(ROLES.map(({ key, title, web, needsAdData, defaultCron }) => ({ key, title, web, needsAdData, defaultCron })));
});

// ---- Clients ----
api.get("/clients", h(async (req, res) => {
  const scope = accountScope(req);
  const rows =
    scope === null
      ? await db.select().from(schema.clients).orderBy(schema.clients.id)
      : await db
          .select()
          .from(schema.clients)
          .where(eq(schema.clients.accountId, scope))
          .orderBy(schema.clients.id);
  res.json(rows);
}));

api.post("/clients", h(async (req, res) => {
  const { name, website, context, configured } = req.body ?? {};
  if (!name || !website || !context) {
    res.status(400).json({ error: "name, website, context are required" });
    return;
  }
  // A customer's clients are bound to their account; the operator may create
  // account-less clients (the single-tenant tier).
  const accountId = accountScope(req);
  const [row] = await db
    .insert(schema.clients)
    .values({ name, website, context, configured: Boolean(configured), accountId })
    .returning();
  res.status(201).json(row);
}));

api.patch("/clients/:id", h(async (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    res.status(400).json({ error: "invalid client id" });
    return;
  }
  if (!(await assertClient(req, res, id))) return;
  const { name, website, context, configured } = req.body ?? {};
  const [row] = await db
    .update(schema.clients)
    .set({
      ...(name !== undefined ? { name } : {}),
      ...(website !== undefined ? { website } : {}),
      ...(context !== undefined ? { context } : {}),
      ...(configured !== undefined ? { configured: Boolean(configured) } : {}),
    })
    .where(eq(schema.clients.id, id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "not found" });
    return;
  }
  res.json(row);
}));

// ---- Run a role now ----
api.post("/clients/:id/run/:role", analysisLimiter, h(async (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    res.status(400).json({ error: "invalid client id" });
    return;
  }
  const role = getRole(req.params.role);
  if (!role) {
    res.status(404).json({ error: `unknown role '${req.params.role}'` });
    return;
  }
  if (!(await assertClient(req, res, id))) return;
  try {
    const result = await runRole(role, id);
    res.json(result);
  } catch (err) {
    if (err instanceof InsufficientCreditsError) {
      res.status(402).json({ error: err.message, balance: err.balance });
      return;
    }
    res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
  }
}));

// Real-time role run over Server-Sent Events: streams status phases and the
// report text as Claude writes it, then a final `done` with the persisted
// result (reportId, actionsQueued, creditsSpent). The dashboard reads this with
// fetch() so the Authorization header still applies (EventSource can't send it).
api.post("/clients/:id/run/:role/stream", analysisLimiter, h(async (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    res.status(400).json({ error: "invalid client id" });
    return;
  }
  const role = getRole(req.params.role);
  if (!role) {
    res.status(404).json({ error: `unknown role '${req.params.role}'` });
    return;
  }
  if (!(await assertClient(req, res, id))) return;

  res.status(200);
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no"); // disable proxy buffering (nginx)
  res.flushHeaders?.();

  const send = (event: string, data: unknown) => {
    if (res.writableEnded) return;
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };
  // Heartbeat keeps the connection alive through idle phases (web research).
  const heartbeat = setInterval(() => {
    if (!res.writableEnded) res.write(": ping\n\n");
  }, 15000);

  // If the browser tab closes mid-run, abort the Claude request instead of
  // letting it keep generating (and billing) tokens no one will ever see.
  const ac = new AbortController();
  let disconnected = false;
  req.on("close", () => {
    if (!res.writableEnded) {
      disconnected = true;
      ac.abort();
    }
  });

  send("status", { label: "Starting…" });
  try {
    const result = await runRole(role, id, {
      onStatus: (label) => send("status", { label }),
      onDelta: (text) => send("delta", { text }),
      signal: ac.signal,
    });
    send("done", result);
  } catch (err) {
    if (disconnected) {
      // Client is already gone; nothing to send.
    } else if (err instanceof InsufficientCreditsError) {
      send("error", { status: 402, error: err.message, balance: err.balance });
    } else {
      send("error", { status: 500, error: err instanceof Error ? err.message : String(err) });
    }
  } finally {
    clearInterval(heartbeat);
    if (!res.writableEnded) res.end();
  }
}));

// ---- Datasets (CSV fallback for ad data) ----
api.post("/clients/:id/datasets", upload.single("file"), h(async (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    res.status(400).json({ error: "invalid client id" });
    return;
  }
  if (!req.file) {
    res.status(400).json({ error: "multipart 'file' is required" });
    return;
  }
  if (!(await assertClient(req, res, id))) return;
  const kind = String(req.body?.kind ?? "other");
  const [row] = await db
    .insert(schema.datasets)
    .values({
      clientId: id,
      kind,
      filename: req.file.originalname,
      content: req.file.buffer.toString("utf8"),
    })
    .returning({ id: schema.datasets.id, kind: schema.datasets.kind, filename: schema.datasets.filename });
  res.status(201).json(row);
}));

// ---- Reports ----
api.get("/clients/:id/reports", h(async (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    res.status(400).json({ error: "invalid client id" });
    return;
  }
  if (!(await assertClient(req, res, id))) return;
  const rows = await db
    .select({
      id: schema.reports.id,
      role: schema.reports.role,
      createdAt: schema.reports.createdAt,
    })
    .from(schema.reports)
    .where(eq(schema.reports.clientId, id))
    .orderBy(desc(schema.reports.createdAt))
    .limit(100);
  res.json(rows);
}));

api.get("/reports/:id", h(async (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    res.status(400).json({ error: "invalid report id" });
    return;
  }
  const [row] = await db
    .select()
    .from(schema.reports)
    .where(eq(schema.reports.id, id));
  if (!row) {
    res.status(404).json({ error: "not found" });
    return;
  }
  if (!(await assertClient(req, res, row.clientId))) return;
  res.json(row);
}));

// ---- Action queue ----
api.get("/clients/:id/actions", h(async (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    res.status(400).json({ error: "invalid client id" });
    return;
  }
  if (!(await assertClient(req, res, id))) return;
  const rows = await db
    .select()
    .from(schema.actions)
    .where(eq(schema.actions.clientId, id))
    .orderBy(desc(schema.actions.createdAt))
    .limit(200);
  res.json(rows);
}));

api.post("/actions/:id/approve", h(async (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    res.status(400).json({ error: "invalid action id" });
    return;
  }
  const approvedBy = String(req.body?.approvedBy ?? "");
  if (!approvedBy) {
    res.status(400).json({ error: "approvedBy (human name) is required" });
    return;
  }
  const [action] = await db
    .select({ clientId: schema.actions.clientId, status: schema.actions.status })
    .from(schema.actions)
    .where(eq(schema.actions.id, id));
  if (!action) {
    res.status(404).json({ error: "not found" });
    return;
  }
  if (!(await assertClient(req, res, action.clientId))) return;
  if (action.status !== "pending") {
    res.status(409).json({ error: `action is '${action.status}', not pending` });
    return;
  }
  const [row] = await db
    .update(schema.actions)
    .set({ status: "approved", approvedBy })
    .where(eq(schema.actions.id, id))
    .returning();
  res.json(row);
}));

api.post("/actions/:id/reject", h(async (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    res.status(400).json({ error: "invalid action id" });
    return;
  }
  const [action] = await db
    .select({ clientId: schema.actions.clientId, status: schema.actions.status })
    .from(schema.actions)
    .where(eq(schema.actions.id, id));
  if (!action) {
    res.status(404).json({ error: "not found" });
    return;
  }
  if (!(await assertClient(req, res, action.clientId))) return;
  // A pending or approved action can still be rejected; a terminal one cannot.
  if (action.status !== "pending" && action.status !== "approved") {
    res.status(409).json({ error: `action is '${action.status}' and cannot be rejected` });
    return;
  }
  const [row] = await db
    .update(schema.actions)
    .set({ status: "rejected" })
    .where(eq(schema.actions.id, id))
    .returning();
  res.json(row);
}));

// Execute an approved action against its channel. Policy-gated in the
// integration layer (known channel → action allowed → write-enabled connection),
// then simulated (default, SIMULATE_EXECUTION!=false) or applied live once the
// provider's credentials are wired. Records the outcome on the action row.
api.post("/actions/:id/execute", h(async (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    res.status(400).json({ error: "invalid action id" });
    return;
  }
  const [action] = await db.select().from(schema.actions).where(eq(schema.actions.id, id));
  if (!action) {
    res.status(404).json({ error: "not found" });
    return;
  }
  if (!(await assertClient(req, res, action.clientId))) return;
  if (action.status !== "approved") {
    res.status(409).json({ error: `action is '${action.status}', only approved actions can be executed` });
    return;
  }

  // Find the client's connection for this channel (provider name == channel).
  const [connection] = await db
    .select({
      id: schema.connections.id,
      provider: schema.connections.provider,
      status: schema.connections.status,
      externalAccountId: schema.connections.externalAccountId,
    })
    .from(schema.connections)
    .where(
      and(
        eq(schema.connections.clientId, action.clientId),
        eq(schema.connections.provider, action.channel),
      ),
    );

  const outcome = await executeAction(
    {
      id: action.id,
      clientId: action.clientId,
      channel: action.channel,
      action: action.action,
      params: (action.params ?? {}) as Record<string, unknown>,
      risk: action.risk,
    },
    connection,
  );

  // A blocked action stays 'approved' (nothing was attempted); executed/
  // simulated → 'executed'; a live failure → 'failed'.
  const newStatus = outcome.status === "blocked" ? "approved" : outcome.ok ? "executed" : "failed";
  const [row] = await db
    .update(schema.actions)
    .set({
      status: newStatus,
      result: outcome.message,
      executedAt: outcome.status === "blocked" ? null : new Date(),
    })
    .where(eq(schema.actions.id, id))
    .returning();

  res.status(outcome.status === "blocked" ? 409 : 200).json({ ...row, outcome });
}));

// ---- Chat with an account ----
api.post("/clients/:id/chat", analysisLimiter, h(async (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    res.status(400).json({ error: "invalid client id" });
    return;
  }
  const { message, history } = req.body ?? {};
  if (!message || typeof message !== "string" || !message.trim()) {
    res.status(400).json({ error: "message is required" });
    return;
  }
  const [c] = await db.select().from(schema.clients).where(eq(schema.clients.id, id));
  if (!c) {
    res.status(404).json({ error: "client not found" });
    return;
  }
  const scope = accountScope(req);
  if (scope !== null && c.accountId !== scope) {
    res.status(404).json({ error: "client not found" });
    return;
  }
  // Credit gate (multi-tenant only).
  if (c.accountId) {
    const balance = await getBalance(c.accountId);
    if (balance < 1) {
      res.status(402).json({ error: new InsufficientCreditsError(balance).message, balance });
      return;
    }
  }
  const turns: ChatTurn[] = Array.isArray(history)
    ? history
        .filter((t: unknown): t is ChatTurn => {
          const v = t as ChatTurn;
          return v && (v.role === "user" || v.role === "assistant") && typeof v.content === "string";
        })
        .slice(-10)
    : [];
  const { reply, creditsSpent } = await chatWithAccount(c, message.trim(), turns);
  res.json({ reply, creditsSpent });
}));

// ---- Schedules ----
api.get("/clients/:id/schedules", h(async (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    res.status(400).json({ error: "invalid client id" });
    return;
  }
  if (!(await assertClient(req, res, id))) return;
  res.json(
    await db
      .select()
      .from(schema.schedules)
      .where(eq(schema.schedules.clientId, id)),
  );
}));

api.post("/clients/:id/schedules", h(async (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    res.status(400).json({ error: "invalid client id" });
    return;
  }
  const { role, cron, enabled } = req.body ?? {};
  if (!getRole(String(role))) {
    res.status(400).json({ error: "unknown role" });
    return;
  }
  if (!(await assertClient(req, res, id))) return;
  const [row] = await db
    .insert(schema.schedules)
    .values({
      clientId: id,
      role: String(role),
      cron: String(cron ?? getRole(String(role))!.defaultCron ?? "0 4 * * 1"),
      enabled: enabled !== false,
    })
    .returning();
  await reloadSchedules();
  res.status(201).json(row);
}));

api.patch("/schedules/:id", h(async (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    res.status(400).json({ error: "invalid schedule id" });
    return;
  }
  const [existing] = await db
    .select({ clientId: schema.schedules.clientId })
    .from(schema.schedules)
    .where(eq(schema.schedules.id, id));
  if (!existing) {
    res.status(404).json({ error: "not found" });
    return;
  }
  if (!(await assertClient(req, res, existing.clientId))) return;
  const { cron, enabled } = req.body ?? {};
  const [row] = await db
    .update(schema.schedules)
    .set({
      ...(cron !== undefined ? { cron: String(cron) } : {}),
      ...(enabled !== undefined ? { enabled: Boolean(enabled) } : {}),
    })
    .where(eq(schema.schedules.id, id))
    .returning();
  await reloadSchedules();
  res.json(row);
}));

// ---- Cron tick (external scheduler) ----
// Run every due schedule once. Intended for a URL-based cron service hitting
// this endpoint on an interval; the `npm run tick` CLI is the preferred path on
// Replit Scheduled Deployments. Operator-only — never reachable by a customer.
api.post("/cron/tick", adminOnly, h(async (_req, res) => {
  const result = await runDueSchedules();
  res.json(result);
}));
