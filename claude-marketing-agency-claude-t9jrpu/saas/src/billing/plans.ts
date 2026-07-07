// Plan catalog — the single source of truth for pricing tiers, matching the
// marketing site. Stripe price IDs come from env so the same code runs in
// test and live mode. `credits` is the monthly allotment granted on renewal.

export interface Plan {
  key: string;
  name: string;
  product: "paid_ads" | "seo" | "general";
  priceLabel: string; // human display, e.g. "$89 / month"
  amountUsd: number; // for reference/analytics; Stripe is the source of truth for charges
  interval: "week" | "month";
  credits: number; // monthly (or weekly) credit allotment
  trialDays: number;
  features: string[];
  stripePriceId: string | undefined; // from env; undefined disables checkout for this plan
}

export const PLANS: Plan[] = [
  {
    key: "free",
    name: "Free / internal",
    product: "general",
    priceLabel: "$0",
    amountUsd: 0,
    interval: "month",
    credits: 0,
    trialDays: 0,
    features: ["Single admin token", "Manual runs", "No billing"],
    stripePriceId: undefined,
  },
  {
    key: "trying",
    name: "Just trying it",
    product: "paid_ads",
    priceLabel: "$10 / week",
    amountUsd: 10,
    interval: "week",
    credits: 50,
    trialDays: 0,
    features: [
      "AI autopilot for Google Ads, Meta, TikTok, LinkedIn & more",
      "1 ad account",
      "Starter credits included",
      "Then pay only for what you use",
    ],
    stripePriceId: process.env.STRIPE_PRICE_TRYING,
  },
  {
    key: "pro",
    name: "Pro",
    product: "paid_ads",
    priceLabel: "$89 / month",
    amountUsd: 89,
    interval: "month",
    credits: 450,
    trialDays: 7,
    features: [
      "Unlimited ad accounts",
      "450 credits / month included",
      "Claude integration — chat with your accounts",
      "Priority autopilot runs & weekly exec summary",
    ],
    stripePriceId: process.env.STRIPE_PRICE_PRO,
  },
  {
    key: "seo",
    name: "SEO Autopilot",
    product: "seo",
    priceLabel: "$599 / month",
    amountUsd: 599,
    interval: "month",
    credits: 2000,
    trialDays: 0,
    features: [
      "DA 40+ guaranteed — or your money back",
      "30%+ traffic growth, guaranteed",
      "100+ backlinks per month",
      "100+ pages generated per month",
      "AI fully manages your on-site optimization",
    ],
    stripePriceId: process.env.STRIPE_PRICE_SEO,
  },
];

export function getPlan(key: string): Plan | undefined {
  return PLANS.find((p) => p.key === key);
}

// Public-safe view (never leak Stripe IDs to the browser).
export function publicPlans() {
  return PLANS.filter((p) => p.key !== "free").map(
    ({ key, name, product, priceLabel, amountUsd, interval, credits, trialDays, features }) => ({
      key,
      name,
      product,
      priceLabel,
      amountUsd,
      interval,
      credits,
      trialDays,
      features,
      purchasable: Boolean(getPlan(key)?.stripePriceId),
    }),
  );
}
