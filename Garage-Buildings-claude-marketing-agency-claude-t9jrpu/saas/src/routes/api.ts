import { Router } from "express";
import multer from "multer";
import { desc, eq } from "drizzle-orm";
import { db, schema } from "../db/index.js";
import { ROLES, getRole } from "../engine/roles.js";
import { runRole } from "../engine/runner.js";
import { reloadSchedules } from "../engine/scheduler.js";

export const api = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 20 * 1024 * 1024 } });

// ---- Roles ----
api.get("/roles", (_req, res) => {
  res.json(ROLES.map(({ key, title, web, needsAdData, defaultCron }) => ({ key, title, web, needsAdData, defaultCron })));
});

// ---- Clients ----
api.get("/clients", async (_req, res) => {
  res.json(await db.select().from(schema.clients).orderBy(schema.clients.id));
});

api.post("/clients", async (req, res) => {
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
});

api.patch("/clients/:id", async (req, res) => {
  const id = Number(req.params.id);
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
});

// ---- Run a role now ----
api.post("/clients/:id/run/:role", async (req, res) => {
  const role = getRole(req.params.role);
  if (!role) {
    res.status(404).json({ error: `unknown role '${req.params.role}'` });
    return;
  }
  try {
    const result = await runRole(role, Number(req.params.id));
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
  }
});

// ---- Datasets (CSV fallback for ad data) ----
api.post("/clients/:id/datasets", upload.single("file"), async (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: "multipart 'file' is required" });
    return;
  }
  const kind = String(req.body?.kind ?? "other");
  const [row] = await db
    .insert(schema.datasets)
    .values({
      clientId: Number(req.params.id),
      kind,
      filename: req.file.originalname,
      content: req.file.buffer.toString("utf8"),
    })
    .returning({ id: schema.datasets.id, kind: schema.datasets.kind, filename: schema.datasets.filename });
  res.status(201).json(row);
});

// ---- Reports ----
api.get("/clients/:id/reports", async (req, res) => {
  const rows = await db
    .select({
      id: schema.reports.id,
      role: schema.reports.role,
      createdAt: schema.reports.createdAt,
    })
    .from(schema.reports)
    .where(eq(schema.reports.clientId, Number(req.params.id)))
    .orderBy(desc(schema.reports.createdAt))
    .limit(100);
  res.json(rows);
});

api.get("/reports/:id", async (req, res) => {
  const [row] = await db
    .select()
    .from(schema.reports)
    .where(eq(schema.reports.id, Number(req.params.id)));
  if (!row) {
    res.status(404).json({ error: "not found" });
    return;
  }
  res.json(row);
});

// ---- Action queue ----
api.get("/clients/:id/actions", async (req, res) => {
  const rows = await db
    .select()
    .from(schema.actions)
    .where(eq(schema.actions.clientId, Number(req.params.id)))
    .orderBy(desc(schema.actions.createdAt))
    .limit(200);
  res.json(rows);
});

api.post("/actions/:id/approve", async (req, res) => {
  const approvedBy = String(req.body?.approvedBy ?? "");
  if (!approvedBy) {
    res.status(400).json({ error: "approvedBy (human name) is required" });
    return;
  }
  const [row] = await db
    .update(schema.actions)
    .set({ status: "approved", approvedBy })
    .where(eq(schema.actions.id, Number(req.params.id)))
    .returning();
  res.json(row);
});

api.post("/actions/:id/reject", async (req, res) => {
  const [row] = await db
    .update(schema.actions)
    .set({ status: "rejected" })
    .where(eq(schema.actions.id, Number(req.params.id)))
    .returning();
  res.json(row);
});

// Execution against live ad platforms lands with the write-API integrations
// (Google Ads API / Meta Marketing API). Until then this endpoint is honest
// about the gap instead of pretending.
api.post("/actions/:id/execute", async (_req, res) => {
  res.status(501).json({
    error:
      "ad-platform write integrations not connected yet — see src/integrations/. Approved actions can be applied manually in the platform meanwhile.",
  });
});

// ---- Schedules ----
api.get("/clients/:id/schedules", async (req, res) => {
  res.json(
    await db
      .select()
      .from(schema.schedules)
      .where(eq(schema.schedules.clientId, Number(req.params.id))),
  );
});

api.post("/clients/:id/schedules", async (req, res) => {
  const { role, cron, enabled } = req.body ?? {};
  if (!getRole(String(role))) {
    res.status(400).json({ error: "unknown role" });
    return;
  }
  const [row] = await db
    .insert(schema.schedules)
    .values({
      clientId: Number(req.params.id),
      role: String(role),
      cron: String(cron ?? getRole(String(role))!.defaultCron ?? "0 4 * * 1"),
      enabled: enabled !== false,
    })
    .returning();
  await reloadSchedules();
  res.status(201).json(row);
});

api.patch("/schedules/:id", async (req, res) => {
  const { cron, enabled } = req.body ?? {};
  const [row] = await db
    .update(schema.schedules)
    .set({
      ...(cron !== undefined ? { cron: String(cron) } : {}),
      ...(enabled !== undefined ? { enabled: Boolean(enabled) } : {}),
    })
    .where(eq(schema.schedules.id, Number(req.params.id)))
    .returning();
  await reloadSchedules();
  res.json(row);
});
