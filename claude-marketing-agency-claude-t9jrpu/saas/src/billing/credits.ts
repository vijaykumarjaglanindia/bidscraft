import { eq, sql } from "drizzle-orm";
import { db, schema } from "../db/index.js";

// Credits meter the AI work an account consumes. The ledger is append-only;
// the balance is the running sum. A role run debits credits based on token
// usage so heavy runs cost more than light ones, with a small floor.

// Rough conversion: 1 credit ≈ this many Claude tokens (input+output combined).
// Tune to your Anthropic pricing / margin. Kept generous for the MVP.
const TOKENS_PER_CREDIT = 2_000;
const MIN_CREDITS_PER_RUN = 1;

// Credits granted to a brand-new account so it can try the product before
// subscribing. Configurable via SIGNUP_CREDITS (default 25).
export function signupCredits(): number {
  const n = Number(process.env.SIGNUP_CREDITS);
  return Number.isFinite(n) && n >= 0 ? n : 25;
}

// Thrown when an account has run out of credits. Mapped to HTTP 402 by callers.
export class InsufficientCreditsError extends Error {
  constructor(public readonly balance: number) {
    super(
      `insufficient credits (balance ${balance}). Top up or upgrade your plan to keep running roles.`,
    );
    this.name = "InsufficientCreditsError";
  }
}

export function creditsForUsage(usage: {
  input_tokens?: number | null;
  output_tokens?: number | null;
}): number {
  const total = (usage.input_tokens ?? 0) + (usage.output_tokens ?? 0);
  return Math.max(MIN_CREDITS_PER_RUN, Math.ceil(total / TOKENS_PER_CREDIT));
}

export async function getBalance(accountId: number): Promise<number> {
  const [row] = await db
    .select({ balance: sql<number>`coalesce(sum(${schema.creditLedger.delta}), 0)` })
    .from(schema.creditLedger)
    .where(eq(schema.creditLedger.accountId, accountId));
  return Number(row?.balance ?? 0);
}

export async function grantCredits(
  accountId: number,
  amount: number,
  reason: string,
  meta?: Record<string, unknown>,
): Promise<void> {
  if (amount <= 0) return;
  await db.insert(schema.creditLedger).values({
    accountId,
    delta: amount,
    reason,
    meta: meta ?? null,
  });
}

// Record a spend. Returns the new balance. Does not block on insufficient
// balance by itself — callers decide policy via `hasCredits` first.
export async function debitCredits(
  accountId: number,
  amount: number,
  reason: string,
  reportId?: number,
  meta?: Record<string, unknown>,
): Promise<number> {
  if (amount > 0) {
    await db.insert(schema.creditLedger).values({
      accountId,
      delta: -Math.abs(amount),
      reason,
      reportId: reportId ?? null,
      meta: meta ?? null,
    });
  }
  return getBalance(accountId);
}

export async function hasCredits(accountId: number, needed = MIN_CREDITS_PER_RUN): Promise<boolean> {
  return (await getBalance(accountId)) >= needed;
}
