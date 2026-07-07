import cron, { ScheduledTask } from "node-cron";
import cronParser from "cron-parser";
import { eq } from "drizzle-orm";
import { db, schema } from "../db/index.js";
import { getRole } from "./roles.js";
import { runRole } from "./runner.js";

// ---------------------------------------------------------------------------
// Two scheduling modes (SCHEDULER_MODE):
//
//  - "external" (default): nothing runs in-process. A cron *outside* the app —
//    a Replit Scheduled Deployment running `npm run tick`, or any URL cron
//    hitting POST /api/cron/tick — calls runDueSchedules() periodically. This
//    is the correct mode for serverless / autoscale hosts that scale to zero,
//    where an in-memory node-cron loop would not fire reliably.
//
//  - "inprocess": arm node-cron in this process (only safe on an always-on VM
//    running a single instance).
// ---------------------------------------------------------------------------

const tasks = new Map<number, ScheduledTask>();

export function schedulerMode(): "external" | "inprocess" {
  return process.env.SCHEDULER_MODE === "inprocess" ? "inprocess" : "external";
}

// In-process mode only. No-op under external mode.
export async function reloadSchedules() {
  if (schedulerMode() !== "inprocess") {
    console.log(
      "[scheduler] external mode — in-process cron disabled; call runDueSchedules() from an external tick",
    );
    return;
  }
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
  console.log(`[scheduler] ${tasks.size} schedules armed (in-process)`);
}

export interface TickResult {
  checked: number;
  ran: Array<{ scheduleId: number; role: string; clientId: number; reportId?: number; error?: string }>;
  initialized: number;
}

// External-tick entry point. Finds every enabled schedule whose cron slot has
// elapsed since its last run and runs it once, then records lastRunAt. Safe to
// call at any interval at least as fine as the tightest schedule (e.g. every
// 5–15 min for daily/weekly roles). Idempotent within a slot: a schedule fires
// at most once per elapsed slot even if several ticks pass.
export async function runDueSchedules(now: Date = new Date()): Promise<TickResult> {
  const rows = await db.select().from(schema.schedules);
  const result: TickResult = { checked: 0, ran: [], initialized: 0 };

  for (const s of rows) {
    if (!s.enabled) continue;
    const role = getRole(s.role);
    if (!role || !cron.validate(s.cron)) continue;
    result.checked++;

    // Most recent scheduled time at or before `now`.
    let prevSlot: Date;
    try {
      const interval = cronParser.parseExpression(s.cron, { currentDate: now, tz: "UTC" });
      prevSlot = interval.prev().toDate();
    } catch {
      continue; // unparseable expression — skip
    }

    // First time we see a schedule, initialize its watermark instead of
    // backfiring for the whole history.
    if (!s.lastRunAt) {
      await db
        .update(schema.schedules)
        .set({ lastRunAt: now })
        .where(eq(schema.schedules.id, s.id));
      result.initialized++;
      continue;
    }

    if (prevSlot <= new Date(s.lastRunAt)) continue; // not due yet

    // Claim the slot first (set lastRunAt) so a concurrent tick won't double-run,
    // then run. If the run fails, the report simply isn't produced this slot.
    await db
      .update(schema.schedules)
      .set({ lastRunAt: now })
      .where(eq(schema.schedules.id, s.id));
    try {
      const run = await runRole(role, s.clientId);
      result.ran.push({ scheduleId: s.id, role: s.role, clientId: s.clientId, reportId: run.reportId });
      console.log(
        `[tick] ${s.role} for client ${s.clientId}: report ${run.reportId}, ${run.actionsQueued} actions`,
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      result.ran.push({ scheduleId: s.id, role: s.role, clientId: s.clientId, error: message });
      console.error(`[tick] ${s.role} for client ${s.clientId} failed:`, message);
    }
  }
  return result;
}
