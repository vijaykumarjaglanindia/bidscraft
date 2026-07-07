import Stripe from "stripe";

// Lazily constructed Stripe client. Billing endpoints stay disabled (HTTP 501)
// until STRIPE_SECRET_KEY is set, so the platform runs fine without billing.
let cached: Stripe | null = null;

export function stripeEnabled(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

export function getStripe(): Stripe {
  if (!process.env.STRIPE_SECRET_KEY) {
    throw new Error("billing is not configured (STRIPE_SECRET_KEY is unset)");
  }
  if (!cached) {
    cached = new Stripe(process.env.STRIPE_SECRET_KEY);
  }
  return cached;
}

export const webhookSecret = () => process.env.STRIPE_WEBHOOK_SECRET;
