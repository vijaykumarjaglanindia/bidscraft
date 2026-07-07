import { Router } from "express";
import type { Request, Response, NextFunction } from "express";
import multer from "multer";
import { desc, eq, and, inArray } from "drizzle-orm";
import { db, schema } from "../db/index.js";
import { ROLES, getRole } from "../engine/roles.js";
import { runRole } from "../engine/runner.js";
import { reloadSchedules, runDueSchedules } from "../engine/scheduler.js";
import { executeAction } from "../integrations/index.js";
import { chatWithAccount, type ChatTurn } from "../engine/chat.js";

export const api = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 20 * 1024 * 1024 } });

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

async function clientExists(id: number): Promise<boolean> {
  const [row] = await db
    .select({ id: schema.clients.id })
    .from(schema.clients)
    .where(eq(schema.clients.id, id));
  return Boolean(row);
}

// ---- Roles ----
api.get("/roles", (_req, res) => {
  res.json(ROLES.map(({ key, title, web, needsAdData, defaultCron }) => ({ key, title, web, needsAdData, defaultCron })));
});

// ---- Clients ----
api.get("/clients", h(async (_req, res) => {
  res.json(await db.select().from(schema.clients).orderBy(schema.clients.id));
}));

api.post("/clients", h(async (req, res) => {
  const { name, website, context, configured } = req.body ?? {};
  if (!name || !website || !context) {
    res.status(400).json({ error: "name, website, context are required" });
    return;
  }
  const [row] = await db
    .insert(schema.clients)
    .values({ name, website, context, configured: Boolean(configured) })
    .returning();
  res.status(201).json(row);
}));

api.patch("/clients/:id", h(async (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    res.status(400).json({ error: "invalid client id" });
    return;
  }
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
api.post("/clients/:id/run/:role", h(async (req, res) => {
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
  try {
    const result = await runRole(role, id);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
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
  if (!(await clientExists(id))) {
    res.status(404).json({ error: "client not found" });
    return;
  }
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
  res.json(row);
}));

// ---- Action queue ----
api.get("/clients/:id/actions", h(async (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    res.status(400).json({ error: "invalid client id" });
    return;
  }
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
  // Only a pending action can be approved.
  const [row] = await db
    .update(schema.actions)
    .set({ status: "approved", approvedBy })
    .where(and(eq(schema.actions.id, id), eq(schema.actions.status, "pending")))
    .returning();
  if (!row) {
    const [existing] = await db
      .select({ status: schema.actions.status })
      .from(schema.actions)
      .where(eq(schema.actions.id, id));
    res
      .status(existing ? 409 : 404)
      .json({ error: existing ? `action is '${existing.status}', not pending` : "not found" });
    return;
  }
  res.json(row);
}));

api.post("/actions/:id/reject", h(async (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    res.status(400).json({ error: "invalid action id" });
    return;
  }
  // A pending or approved action can still be rejected; a terminal one cannot.
  const [row] = await db
    .update(schema.actions)
    .set({ status: "rejected" })
    .where(and(eq(schema.actions.id, id), inArray(schema.actions.status, ["pending", "approved"])))
    .returning();
  if (!row) {
    const [existing] = await db
      .select({ status: schema.actions.status })
      .from(schema.actions)
      .where(eq(schema.actions.id, id));
    res
      .status(existing ? 409 : 404)
      .json({ error: existing ? `action is '${existing.status}' and cannot be rejected` : "not found" });
    return;
  }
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
api.post("/clients/:id/chat", h(async (req, res) => {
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
  if (!(await clientExists(id))) {
    res.status(404).json({ error: "client not found" });
    return;
  }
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
  const { cron, enabled } = req.body ?? {};
  const [row] = await db
    .update(schema.schedules)
    .set({
      ...(cron !== undefined ? { cron: String(cron) } : {}),
      ...(enabled !== undefined ? { enabled: Boolean(enabled) } : {}),
    })
    .where(eq(schema.schedules.id, id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "not found" });
    return;
  }
  await reloadSchedules();
  res.json(row);
}));

// ---- Cron tick (external scheduler) ----
// Run every due schedule once. Intended for a URL-based cron service hitting
// this endpoint on an interval; the `npm run tick` CLI is the preferred path on
// Replit Scheduled Deployments. Guarded by the admin token like the rest of /api.
api.post("/cron/tick", h(async (_req, res) => {
  const result = await runDueSchedules();
  res.json(result);
}));
