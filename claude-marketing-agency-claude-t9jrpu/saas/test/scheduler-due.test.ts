import { describe, it, expect } from "vitest";
import cronParser from "cron-parser";

// Mirrors the "is this schedule due?" decision inside runDueSchedules
// (src/engine/scheduler.ts) without touching the DB: compute the most recent
// scheduled slot at or before `now`, then compare it to the last run.
function isDue(cron: string, now: Date, lastRunAt: Date): boolean {
  const interval = cronParser.parseExpression(cron, { currentDate: now, tz: "UTC" });
  const prevSlot = interval.prev().toDate();
  return prevSlot > lastRunAt; // strictly after the watermark → due
}

describe("runDueSchedules prev-slot logic (daily 0 3 * * *)", () => {
  const cron = "0 3 * * *";
  // Fixed reference point — no Date.now(), fully deterministic.
  const now = new Date("2026-07-08T05:00:00.000Z"); // prev slot: 2026-07-08T03:00Z

  it("is due when lastRun is before the previous slot", () => {
    const lastRun = new Date("2026-07-07T03:00:00.000Z"); // yesterday's slot
    expect(isDue(cron, now, lastRun)).toBe(true);
  });

  it("is NOT due when lastRun is after the previous slot", () => {
    const lastRun = new Date("2026-07-08T03:30:00.000Z"); // already ran this slot
    expect(isDue(cron, now, lastRun)).toBe(false);
  });

  it("is NOT due when lastRun equals the previous slot exactly", () => {
    const lastRun = new Date("2026-07-08T03:00:00.000Z");
    expect(isDue(cron, now, lastRun)).toBe(false);
  });

  it("computes the expected previous slot", () => {
    const prevSlot = cronParser
      .parseExpression(cron, { currentDate: now, tz: "UTC" })
      .prev()
      .toDate();
    expect(prevSlot.toISOString()).toBe("2026-07-08T03:00:00.000Z");
  });
});
