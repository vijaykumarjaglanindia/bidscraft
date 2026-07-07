import "dotenv/config";
import { runDueSchedules } from "../engine/scheduler.js";

// Standalone tick for Replit Scheduled Deployments (or any cron runner):
//   Scheduled Deployment → run command: `npm run tick`
// It connects to the DB, runs any due schedules, prints a summary, and exits.
// No web server required — this is the recommended path on autoscale hosts.

async function main() {
  const started = Date.now();
  const result = await runDueSchedules();
  const secs = ((Date.now() - started) / 1000).toFixed(1);
  console.log(
    `[tick] done in ${secs}s — checked ${result.checked}, initialized ${result.initialized}, ran ${result.ran.length}`,
  );
  if (result.ran.some((r) => r.error)) process.exitCode = 1;
}

main()
  .then(() => process.exit(process.exitCode ?? 0))
  .catch((err) => {
    console.error("[tick] fatal:", err);
    process.exit(1);
  });
