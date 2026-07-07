import { Router } from "express";
import type { Request, Response, NextFunction } from "express";
import { and, eq } from "drizzle-orm";
import { db, schema } from "../db/index.js";

// Per-client ad-platform / site connections. This tracks connection *state*
// (which providers a client has linked and whether writes are enabled). The
// actual OAuth token exchange lands with each provider integration in
// src/integrations/; until then a connection can be recorded manually so the
// runner and action policy know an account ID exists.

export const connections = Router();

const PROVIDERS = ["google_ads", "meta", "tiktok", "linkedin", "ga4", "shopify"] as const;
const STATUSES = ["disconnected", "read_only", "write_enabled", "error"] as const;

const h =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>) =>
  (req: Request, res: Response, next: NextFunction) =>
    Promise.resolve(fn(req, res, next)).catch(next);

function parseId(v: string): number | null {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? n : null;
}

connections.get(
  "/clients/:id/connections",
  h(async (req, res) => {
    const id = parseId(req.params.id);
    if (id === null) {
      res.status(400).json({ error: "invalid client id" });
      return;
    }
    // Never return token columns.
    const rows = await db
      .select({
        id: schema.connections.id,
        provider: schema.connections.provider,
        externalAccountId: schema.connections.externalAccountId,
        status: schema.connections.status,
        scopes: schema.connections.scopes,
        updatedAt: schema.connections.updatedAt,
      })
      .from(schema.connections)
      .where(eq(schema.connections.clientId, id));
    res.json(rows);
  }),
);

connections.post(
  "/clients/:id/connections",
  h(async (req, res) => {
    const id = parseId(req.params.id);
    if (id === null) {
      res.status(400).json({ error: "invalid client id" });
      return;
    }
    const { provider, externalAccountId, status } = req.body ?? {};
    if (!PROVIDERS.includes(String(provider) as (typeof PROVIDERS)[number])) {
      res.status(400).json({ error: `provider must be one of ${PROVIDERS.join(", ")}` });
      return;
    }
    if (status !== undefined && !STATUSES.includes(String(status) as (typeof STATUSES)[number])) {
      res.status(400).json({ error: `status must be one of ${STATUSES.join(", ")}` });
      return;
    }
    const [client] = await db
      .select({ id: schema.clients.id })
      .from(schema.clients)
      .where(eq(schema.clients.id, id));
    if (!client) {
      res.status(404).json({ error: "client not found" });
      return;
    }
    const [row] = await db
      .insert(schema.connections)
      .values({
        clientId: id,
        provider: String(provider),
        externalAccountId: externalAccountId ? String(externalAccountId) : null,
        status: status ? String(status) : "disconnected",
      })
      .returning({
        id: schema.connections.id,
        provider: schema.connections.provider,
        externalAccountId: schema.connections.externalAccountId,
        status: schema.connections.status,
      });
    res.status(201).json(row);
  }),
);

connections.patch(
  "/connections/:id",
  h(async (req, res) => {
    const id = parseId(req.params.id);
    if (id === null) {
      res.status(400).json({ error: "invalid connection id" });
      return;
    }
    const { status, externalAccountId, scopes } = req.body ?? {};
    if (status !== undefined && !STATUSES.includes(String(status) as (typeof STATUSES)[number])) {
      res.status(400).json({ error: `status must be one of ${STATUSES.join(", ")}` });
      return;
    }
    const [row] = await db
      .update(schema.connections)
      .set({
        ...(status !== undefined ? { status: String(status) } : {}),
        ...(externalAccountId !== undefined
          ? { externalAccountId: externalAccountId ? String(externalAccountId) : null }
          : {}),
        ...(scopes !== undefined ? { scopes: scopes ? String(scopes) : null } : {}),
        updatedAt: new Date(),
      })
      .where(eq(schema.connections.id, id))
      .returning({
        id: schema.connections.id,
        provider: schema.connections.provider,
        externalAccountId: schema.connections.externalAccountId,
        status: schema.connections.status,
      });
    if (!row) {
      res.status(404).json({ error: "not found" });
      return;
    }
    res.json(row);
  }),
);

connections.delete(
  "/connections/:id",
  h(async (req, res) => {
    const id = parseId(req.params.id);
    if (id === null) {
      res.status(400).json({ error: "invalid connection id" });
      return;
    }
    const [row] = await db
      .delete(schema.connections)
      .where(eq(schema.connections.id, id))
      .returning({ id: schema.connections.id });
    if (!row) {
      res.status(404).json({ error: "not found" });
      return;
    }
    res.json({ deleted: row.id });
  }),
);
