/**
 * Central site configuration and content data used across pages.
 * Kept framework-agnostic so it can be imported by metadata, JSON-LD, and UI.
 */

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://marketingautopilot.example"
).replace(/\/$/, "");

export const APP_URL =
  process.env.NEXT_PUBLIC_APP_URL || "https://app.marketingautopilot.example";

export const SITE_NAME = "Marketing Autopilot";

export const SITE_TAGLINE = "Put your growth on autopilot.";

export const SITE_DESCRIPTION =
  "Marketing Autopilot is Claude AI that runs your marketing on autopilot — it audits accounts, drafts creative, and queues every change for one-tap human approval.";

export const TRUST_LINE =
  "Nothing goes live without you. Every action is logged and reversible.";

/** Absolute URL helper for canonicals and OG. */
export function absoluteUrl(path = "/"): string {
  if (!path.startsWith("/")) path = `/${path}`;
  return `${SITE_URL}${path}`;
}

export type NavItem = { label: string; href: string };

export const PRIMARY_NAV: NavItem[] = [
  { label: "Paid Ads", href: "/paid-ads-autopilot" },
  { label: "SEO", href: "/seo-autopilot" },
  { label: "Shopify", href: "/shopify-autopilot" },
  { label: "How it works", href: "/how-it-works" },
  { label: "Pricing", href: "/pricing" },
  { label: "Blog", href: "/blog" },
];

export const FOOTER_NAV: { title: string; links: NavItem[] }[] = [
  {
    title: "Product",
    links: [
      { label: "Paid Ads Autopilot", href: "/paid-ads-autopilot" },
      { label: "SEO Autopilot", href: "/seo-autopilot" },
      { label: "Shopify Autopilot", href: "/shopify-autopilot" },
      { label: "How it works", href: "/how-it-works" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "Pricing", href: "/pricing" },
      { label: "Blog", href: "/blog" },
      { label: "FAQ", href: "/faq" },
    ],
  },
];

export type Product = {
  slug: string;
  href: string;
  eyebrow: string;
  name: string;
  tagline: string;
  summary: string;
  status: "live" | "coming-soon";
  keywords: string[];
};

export const PRODUCTS: Product[] = [
  {
    slug: "paid-ads-autopilot",
    href: "/paid-ads-autopilot",
    eyebrow: "Paid Ads",
    name: "Paid Ads Autopilot",
    tagline: "An AI media buyer for every channel.",
    summary:
      "AI autopilot for Google Ads, Meta, TikTok, LinkedIn and more. Daily audits, anomaly scans, search-terms mining, PMax reviews and ad-creative writing — all queued for your approval.",
    status: "live",
    keywords: [
      "AI Google Ads management",
      "automated PPC",
      "AI media buyer",
      "AI Meta ads",
    ],
  },
  {
    slug: "seo-autopilot",
    href: "/seo-autopilot",
    eyebrow: "SEO",
    name: "SEO Autopilot",
    tagline: "Technical SEO, content and links on autopilot.",
    summary:
      "Technical and on-page audits, blog draft generation, backlink prospecting and AI-visibility tracking. On the $599 tier, growth is guaranteed or your money back.",
    status: "live",
    keywords: [
      "AI SEO autopilot",
      "automated SEO",
      "AI content generation",
      "AI visibility",
    ],
  },
  {
    slug: "shopify-autopilot",
    href: "/shopify-autopilot",
    eyebrow: "Shopify",
    name: "Shopify Autopilot",
    tagline: "Product SEO and merchandising — coming soon.",
    summary:
      "AI that optimizes product pages, collection pages and merchandising for Shopify stores. Join the waitlist to get early access.",
    status: "coming-soon",
    keywords: ["Shopify SEO automation", "ecommerce SEO", "product page SEO"],
  },
];

export type Plan = {
  id: string;
  name: string;
  price: string;
  period: string;
  priceValue: number;
  currency: "USD";
  billing: string;
  blurb: string;
  features: string[];
  cta: { label: string; href: string };
  featured?: boolean;
  note?: string;
};

export const PLANS: Plan[] = [
  {
    id: "just-trying-it",
    name: "Just trying it",
    price: "$10",
    period: "/ week",
    priceValue: 10,
    currency: "USD",
    billing: "Billed weekly",
    blurb:
      "AI autopilot for Google Ads, Meta, TikTok, LinkedIn and more. Perfect for a first look.",
    features: [
      "AI autopilot for Google Ads, Meta, TikTok, LinkedIn & more",
      "1 ad account",
      "Starter credits included",
      "Then pay only for what you use",
    ],
    cta: { label: "Get started", href: `${APP_URL}/signup?plan=just-trying-it` },
  },
  {
    id: "pro",
    name: "Pro",
    price: "$89",
    period: "/ month",
    priceValue: 89,
    currency: "USD",
    billing: "7-day free trial, then billed monthly",
    blurb:
      "Everything in Just trying it, with unlimited accounts and Claude chat over your data.",
    features: [
      "Everything in Just trying it",
      "Unlimited ad accounts",
      "450 credits / month included",
      "Claude integration — chat with your accounts",
      "Priority runs + weekly exec summary",
    ],
    cta: { label: "Start free trial", href: `${APP_URL}/signup?plan=pro` },
    featured: true,
    note: "Most popular",
  },
  {
    id: "seo-autopilot",
    name: "SEO Autopilot",
    price: "$599",
    period: "/ month",
    priceValue: 599,
    currency: "USD",
    billing: "Billed monthly",
    blurb:
      "Full-service AI SEO with results guarantees. Audits, content, links and AI visibility.",
    features: [
      "DA 40+ guaranteed or money back",
      "30%+ traffic growth guaranteed",
      "100+ backlinks / month",
      "100+ pages generated / month",
      "AI fully manages your on-site optimization",
    ],
    cta: { label: "Start growing", href: `${APP_URL}/signup?plan=seo-autopilot` },
  },
  {
    id: "shopify-autopilot",
    name: "Shopify Autopilot",
    price: "Soon",
    period: "",
    priceValue: 0,
    currency: "USD",
    billing: "Coming soon",
    blurb:
      "Product SEO, collection pages and merchandising for Shopify. Waitlist only.",
    features: [
      "AI product-page SEO",
      "Collection-page optimization",
      "Merchandising suggestions",
      "Human approval on every change",
    ],
    cta: { label: "Join the waitlist", href: "/shopify-autopilot" },
    note: "Coming soon",
  },
];

export type Faq = { q: string; a: string };

export const FAQS: Faq[] = [
  {
    q: "Does Marketing Autopilot make changes to my accounts on its own?",
    a: "No. Every change the AI proposes is queued for your approval. Nothing goes live until you tap to approve it, and every action is logged and reversible.",
  },
  {
    q: "What is a credit?",
    a: "A credit meters a unit of AI work — a role run (like a daily media-buyer audit), a generated page, or a backlink outreach. The Pro plan includes 450 credits per month; beyond that you pay only for what you use.",
  },
  {
    q: "Do unused credits roll over?",
    a: "On the Pro plan, unused credits roll over for 30 days so a quiet week is never wasted.",
  },
  {
    q: "Which ad channels are supported?",
    a: "Paid Ads Autopilot works with Google Ads, Meta, TikTok, LinkedIn and more. It runs daily audits, anomaly scans, weekly search-terms mining and Performance Max reviews, and writes ad creative for your review.",
  },
  {
    q: "What does the SEO Autopilot guarantee?",
    a: "On the $599/month SEO Autopilot plan we guarantee DA 40+ or your money back and 30%+ traffic growth, with 100+ backlinks and 100+ generated pages per month. The AI fully manages your on-site optimization.",
  },
  {
    q: "What is AI visibility?",
    a: "AI visibility tracks how your brand shows up inside AI answer engines like ChatGPT, Perplexity and Google's AI overviews — and recommends the content and schema changes that make you more likely to be cited.",
  },
  {
    q: "Is there a free trial?",
    a: "The Pro plan includes a 7-day free trial. You can also start on the $10/week 'Just trying it' plan to see the autopilot in action with a single ad account.",
  },
  {
    q: "How does Claude fit in?",
    a: "Marketing Autopilot is built on Claude. On the Pro plan you can chat directly with Claude about your connected accounts to ask questions, request analysis and draft changes in plain English.",
  },
  {
    q: "Can I undo something the AI did?",
    a: "Yes. Because nothing runs autonomously and every approved action is logged, you can review the history and reverse changes at any time.",
  },
  {
    q: "When is Shopify Autopilot available?",
    a: "Shopify Autopilot — product SEO, collection pages and merchandising — is coming soon. Join the waitlist to get early access when it launches.",
  },
];

export const HOW_IT_WORKS_STEPS = [
  {
    step: "01",
    title: "Connect",
    body: "Securely connect your ad and marketing accounts. The AI reads your data to understand your goals, spend and performance — read-only until you decide otherwise.",
  },
  {
    step: "02",
    title: "Review",
    body: "The autopilot audits everything and drafts changes — budget shifts, negatives, new creative, blog posts, outreach — then queues each one in your approval feed with the reasoning attached.",
  },
  {
    step: "03",
    title: "Engage",
    body: "Approve with one tap and the change ships. Every action is logged and reversible, so you stay in full control while the AI does the heavy lifting.",
  },
];
