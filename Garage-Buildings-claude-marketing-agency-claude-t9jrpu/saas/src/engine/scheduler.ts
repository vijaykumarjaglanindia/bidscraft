import cron, { ScheduledTask } from "node-cron";
import { eq } from "drizzle-orm";
import { db, schema } from "../db/index.js";
import { getRole } from "./roles.js";
import { runRole } from "./runner.js";

const tasks = new Map<number, ScheduledTask>();

export async function reloadSchedules() {
  for (const t of tasks.values()) t.stop();
  tasks.clear();

  const rows = await db.select().from(schema.schedules);
  for (const s of rows) {
    if (!s.enabled) continue;
    const role = getRole(s.role);
    if (!role || !cron.validate(s.cron)) continue;
    const task = cron.schedule(
      s.cron,
      async () => {
        try {
          const result = await runRole(role, s.clientId);
          await db
            .update(schema.schedules)
            .set({ lastRunAt: new Date() })
            .where(eq(schema.schedules.id, s.id));
          console.log(
            `[scheduler] ${s.role} for client ${s.clientId}: report ${result.reportId}, ${result.actionsQueued} actions queued`,
          );
        } catch (err) {
          console.error(`[scheduler] ${s.role} for client ${s.clientId} failed:`, err);
        }
      },
      { timezone: "UTC" },
    );
    tasks.set(s.id, task);
  }
  console.log(`[scheduler] ${tasks.size} schedules armed`);
}
