import { Router } from "express";
import type { Request, Response, NextFunction } from "express";
import { desc, eq } from "drizzle-orm";
import Stripe from "stripe";
import { db, schema } from "../db/index.js";
import { PLANS, getPlan, publicPlans } from "../billing/plans.js";
import { getStripe, stripeEnabled, webhookSecret } from "../billing/stripe.js";
import { grantCredits, getBalance } from "../billing/credits.js";
import { requireUser } from "../auth/session.js";

export const billing = Router();

const h =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>) =>
  (req: Request, res: Response, next: NextFunction) =>
    Promise.resolve(fn(req, res, next)).catch(next);

// Public: the pricing catalog (no Stripe IDs leaked).
billing.get("/plans", (_req, res) => {
  res.json({ plans: publicPlans(), billingEnabled: stripeEnabled() });
});

// Current account's credit balance + subscription snapshot.
billing.get(
  "/account",
  requireUser,
  h(async (req, res) => {
    const { accountId } = req.session!;
    const [account] = await db
      .select()
      .from(schema.accounts)
      .where(eq(schema.accounts.id, accountId));
    if (!account) {
      res.status(404).json({ error: "account not found" });
      return;
    }
    res.json({ account, creditBalance: await getBalance(accountId) });
  }),
);

// Recent credit-ledger entries for the current account (usage history).
billing.get(
  "/ledger",
  requireUser,
  h(async (req, res) => {
    const { accountId } = req.session!;
    const entries = await db
      .select({
        id: schema.creditLedger.id,
        delta: schema.creditLedger.delta,
        reason: schema.creditLedger.reason,
        createdAt: schema.creditLedger.createdAt,
      })
      .from(schema.creditLedger)
      .where(eq(schema.creditLedger.accountId, accountId))
      .orderBy(desc(schema.creditLedger.createdAt))
      .limit(100);
    res.json({ entries });
  }),
);

// Start a Stripe Checkout session for a plan.
billing.post(
  "/checkout",
  requireUser,
  h(async (req, res) => {
    if (!stripeEnabled()) {
      res.status(501).json({ error: "billing is not connected yet (STRIPE_SECRET_KEY unset)" });
      return;
    }
    const { planKey } = req.body ?? {};
    const plan = getPlan(String(planKey));
    if (!plan || !plan.stripePriceId) {
      res.status(400).json({ error: "unknown or non-purchasable plan" });
      return;
    }
    const { accountId } = req.session!;
    const [account] = await db
      .select()
      .from(schema.accounts)
      .where(eq(schema.accounts.id, accountId));
    if (!account) {
      res.status(404).json({ error: "account not found" });
      return;
    }
    const stripe = getStripe();
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:5173";
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price: plan.stripePriceId, quantity: 1 }],
      client_reference_id: String(accountId),
      customer: account.stripeCustomerId ?? undefined,
      subscription_data: plan.trialDays ? { trial_period_days: plan.trialDays } : undefined,
      success_url: `${appUrl}/billing?status=success`,
      cancel_url: `${appUrl}/billing?status=cancelled`,
      metadata: { accountId: String(accountId), planKey: plan.key },
    });
    res.json({ url: session.url });
  }),
);

// Open the Stripe billing portal to manage/cancel a subscription.
billing.post(
  "/portal",
  requireUser,
  h(async (req, res) => {
    if (!stripeEnabled()) {
      res.status(501).json({ error: "billing is not connected yet" });
      return;
    }
    const { accountId } = req.session!;
    const [account] = await db
      .select()
      .from(schema.accounts)
      .where(eq(schema.accounts.id, accountId));
    if (!account?.stripeCustomerId) {
      res.status(400).json({ error: "no billing customer on file" });
      return;
    }
    const stripe = getStripe();
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:5173";
    const portal = await stripe.billingPortal.sessions.create({
      customer: account.stripeCustomerId,
      return_url: `${appUrl}/billing`,
    });
    res.json({ url: portal.url });
  }),
);

// Stripe webhook. Mounted in index.ts with express.raw BEFORE the JSON parser
// so the raw body is available for signature verification.
export async function billingWebhook(req: Request, res: Response) {
  if (!stripeEnabled() || !webhookSecret()) {
    res.status(501).json({ error: "billing webhook not configured" });
    return;
  }
  const stripe = getStripe();
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      req.body as Buffer,
      req.headers["stripe-signature"] as string,
      webhookSecret()!,
    );
  } catch (err) {
    res.status(400).json({ error: `signature verification failed: ${String(err)}` });
    return;
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const s = event.data.object as Stripe.Checkout.Session;
        const accountId = Number(s.metadata?.accountId ?? s.client_reference_id);
        const planKey = String(s.metadata?.planKey ?? "");
        if (accountId) {
          await db
            .update(schema.accounts)
            .set({
              planKey: planKey || undefined,
              stripeCustomerId: (s.customer as string) ?? undefined,
              stripeSubscriptionId: (s.subscription as string) ?? undefined,
              subscriptionStatus: "active",
            })
            .where(eq(schema.accounts.id, accountId));
          const plan = getPlan(planKey);
          if (plan?.credits) await grantCredits(accountId, plan.credits, "plan_grant", { planKey });
        }
        break;
      }
      case "customer.subscription.updated":
      case "customer.subscription.deleted": {
        const sub = event.data.object as Stripe.Subscription;
        const priceId = sub.items.data[0]?.price?.id;
        const plan = PLANS.find((p) => p.stripePriceId && p.stripePriceId === priceId);
        const [account] = await db
          .select()
          .from(schema.accounts)
          .where(eq(schema.accounts.stripeSubscriptionId, sub.id));
        if (account) {
          const periodEnd = (sub as unknown as { current_period_end?: number }).current_period_end;
          await db
            .update(schema.accounts)
            .set({
              subscriptionStatus: sub.status,
              planKey: plan?.key ?? account.planKey,
              currentPeriodEnd: periodEnd ? new Date(periodEnd * 1000) : null,
            })
            .where(eq(schema.accounts.id, account.id));
        }
        break;
      }
      default:
        break; // ignore unhandled events
    }
    res.json({ received: true });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
  }
}
