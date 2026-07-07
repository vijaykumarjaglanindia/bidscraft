# Marketing Autopilot — Marketing Website

The SEO-critical public marketing site for **Marketing Autopilot**, the Claude-powered
AI that runs a business's marketing on autopilot and queues every change for one-tap
human approval.

Built with **Next.js 14 (App Router)**, **TypeScript**, **React 18**, and **plain CSS**
(global stylesheet + CSS Modules). No Tailwind, no external/CDN fonts — system font
stacks only, for performance and a strict content-security posture. Every page is
statically generated (SSG).

## Requirements

- Node.js 18.18+ (tested on Node 20/22)
- npm

## Getting started

```bash
npm install       # install dependencies
npm run dev       # start the dev server at http://localhost:3000
npm run build     # production build (static generation)
npm run start     # serve the production build
npm run lint      # (optional) lint
```

## Environment variables

Copy `.env.example` to `.env.local` and adjust:

| Variable               | Purpose                                                              | Default                                    |
| ---------------------- | ------------------------------------------------------------------- | ------------------------------------------ |
| `NEXT_PUBLIC_SITE_URL` | Public base URL — powers canonical URLs, sitemap, robots and OG tags | `https://marketingautopilot.example`       |
| `NEXT_PUBLIC_APP_URL`  | The product/app URL for "Sign in" and "Start free trial" links      | `https://app.marketingautopilot.example`   |

These are read at build time. Set them in your host's environment for production.

## Project structure

```
web/
  app/                     App Router routes (all statically generated)
    layout.tsx             Root layout: <html>, metadataBase, Header/Footer, Org+WebSite JSON-LD
    page.tsx               Home
    pricing/               Pricing (+ Product/Offer & FAQ JSON-LD)
    paid-ads-autopilot/    Paid Ads product page
    seo-autopilot/         SEO product page
    shopify-autopilot/     Coming-soon + waitlist
    how-it-works/          Connect / Review / Engage + safety model
    blog/                  Blog index and [slug] post pages
    faq/                   FAQ (+ FAQPage JSON-LD)
    sitemap.ts             Dynamic sitemap
    robots.ts              robots.txt
    not-found.tsx          404
    icon.svg               Favicon / app icon
    globals.css            Design tokens + base styles
  components/              Header, Footer, ThemeToggle, JsonLd, Section, Cta,
                           PricingCards, ProductCard, FaqList, WaitlistForm, Logo
  content/posts.ts         Blog content (dependency-free, fully static)
  lib/                     site config, metadata helper, JSON-LD builders
```

## SEO features

- Per-route `title`/`description`, canonical URLs, Open Graph and Twitter cards via a
  shared `pageMetadata()` helper; `metadataBase` set from `NEXT_PUBLIC_SITE_URL`.
- Structured data (JSON-LD): Organization, WebSite (with SearchAction), Product/Offer,
  FAQPage, BlogPosting and BreadcrumbList.
- Exactly one `<h1>` per page, semantic HTML5 landmarks, descriptive links, inline SVG
  icons (no external asset requests), and a dynamic sitemap + robots.
- Fast by construction: static generation, minimal client JS (only the theme toggle and
  the waitlist form are client components), system fonts.

## Deployment

Any host that runs Next.js works (Vercel, Node server, container). Set the two env vars,
run `npm run build`, then `npm run start` (or deploy the standalone output). The build is
fully static and CDN-friendly.
