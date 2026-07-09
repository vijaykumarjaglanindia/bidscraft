import "dotenv/config";
import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema.js";

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

export const db = drizzle(pool, { schema });
export { schema, pool };

// Lightweight readiness probe: confirms the database actually answers, with a
// short timeout so a hung/misconfigured DB fails fast instead of hanging the
// health check. Returns true only on a successful round-trip.
export async function pingDb(timeoutMs = 2000): Promise<boolean> {
  try {
    const client = await pool.connect();
    try {
      await Promise.race([
        client.query("select 1"),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error("db ping timeout")), timeoutMs),
        ),
      ]);
      return true;
    } finally {
      client.release();
    }
  } catch {
    return false;
  }
}
