import "dotenv/config";
import express from "express";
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

const port = Number(process.env.PORT ?? 3000);
app.listen(port, async () => {
  console.log(`Claude Marketing Agency platform on :${port}`);
  try {
    await reloadSchedules();
  } catch (err) {
    console.error("scheduler init failed (is DATABASE_URL set and migrated?):", err);
  }
});
