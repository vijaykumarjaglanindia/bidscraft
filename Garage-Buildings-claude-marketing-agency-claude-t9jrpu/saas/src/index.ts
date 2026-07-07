import "dotenv/config";
import express from "express";
import type { NextFunction, Request, Response } from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { api } from "./routes/api.js";
import { requireAdmin } from "./auth.js";
import { reloadSchedules } from "./engine/scheduler.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const app = express();

app.use(express.json({ limit: "5mb" }));

app.get("/health", (_req, res) => res.json({ ok: true }));
app.use("/api", requireAdmin, api);
app.use(express.static(path.join(here, "..", "public")));

// Central error handler — catches rejections forwarded by the async wrapper in
// routes/api.ts so failed requests return JSON instead of hanging.
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error("[api] unhandled error:", err);
  if (res.headersSent) return;
  res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
});

const port = Number(process.env.PORT ?? 3000);
app.listen(port, async () => {
  console.log(`Claude Marketing Agency platform on :${port}`);
  try {
    await reloadSchedules();
  } catch (err) {
    console.error("scheduler init failed (is DATABASE_URL set and migrated?):", err);
  }
});
