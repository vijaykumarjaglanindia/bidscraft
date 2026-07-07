# Claude Marketing Agency — SaaS platform (MVP)

Multi-client AI marketing agency: Claude runs 12 analysis/content roles per
client — on demand or on cron schedules — stores reports, and files proposed
platform actions into a human-approval queue. Free/internal tier (single
admin token, no billing).

> Lives on branch `claude/marketing-agency-claude-t9jrpu` only (never merged).
> The role prompts in `../.claude/skills/marketing-*` are the single source of
> truth — the runner loads them at request time, so improving a skill improves
> the SaaS with no code change.

## How it works

```
client context (DB) ─┐
uploaded CSVs        ├─► runner ─► Claude API (claude-opus-4-8, adaptive thinking,
role SKILL.md        │             server-side web_search/web_fetch for web roles)
ACTION_POLICY        ┘                │
                              report (markdown) ─► reports table
                              ```actions block ─► action queue (pending)
                                                      │ human approves
                                                      ▼
                                      executor (501 until ad write APIs land)
```

- **Web-powered roles** (competitor research, SEO audit, blog, backlinks, AI
  visibility, ad creative) work for any client immediately — Claude researches
  live via Anthropic's server-side web tools.
- **Data-driven roles** (media buyer, early warning, search terms, PMax,
  creative analysis) consume uploaded CSV exports until direct ad-platform
  read APIs are wired in (`src/integrations/`).
- **Safety**: roles only recommend. Every parsed action lands as `pending`;
  a named human approves; execution is gated by the shared ACTION_POLICY and
  currently returns 501 pending write-API integration.

## Run it

```sh
cd saas
npm install
cp .env.example .env   # set ANTHROPIC_API_KEY, DATABASE_URL, ADMIN_TOKEN
npm run db:push        # create tables
npm run dev            # http://localhost:3000 → dashboard
```

## Surfaces & clients

This backend serves three frontends in the monorepo:

- **`../web`** — the Next.js marketing site (SEO). Reads the public pricing via
  `GET /billing/plans`.
- **`../app`** — the React dashboard tool. Uses the admin token against `/api`.
- **`public/index.html`** — the original zero-build dashboard, still served.

Set `CORS_ORIGINS` to the origins those apps run on.

## API

### Internal operator surface — `/api`, `Authorization: Bearer <ADMIN_TOKEN>`

| Method & path | Purpose |
|---|---|
| `GET /roles` | List the 12 runnable roles |
| `GET/POST /clients`, `PATCH /clients/:id` | Client onboarding (context JSON + `configured` flag) |
| `POST /clients/:id/run/:role` | Run a role now → `{reportId, actionsQueued, usage, creditsSpent}` |
| `POST /clients/:id/datasets` (multipart) | Upload ad-platform CSV exports |
| `GET /clients/:id/reports`, `GET /reports/:id` | Reports |
| `GET /clients/:id/actions`, `POST /actions/:id/approve\|reject\|execute` | Action queue |
| `GET/POST /clients/:id/schedules`, `PATCH /schedules/:id` | Cron schedules (UTC) |
| `GET/POST /clients/:id/connections`, `PATCH/DELETE /connections/:id` | Ad-platform connection state |

### Customer surface — user auth & billing

| Method & path | Auth | Purpose |
|---|---|---|
| `POST /auth/signup`, `POST /auth/login`, `GET /auth/me` | JWT | Account + owner user, email/password sessions |
| `GET /billing/plans` | public | Pricing catalog (drives the marketing site) |
| `GET /billing/account` | JWT | Subscription snapshot + credit balance |
| `POST /billing/checkout`, `POST /billing/portal` | JWT | Stripe Checkout / billing portal (501 until Stripe configured) |
| `POST /billing/webhook` | Stripe sig | Subscription lifecycle → plan + credit grants |

## Scheduling

`SCHEDULER_MODE` picks how cron schedules fire:

- **`external`** (default) — nothing runs in-process. A cron outside the app
  runs `npm run tick` (a Replit Scheduled Deployment) or hits
  `POST /api/cron/tick`, which runs every schedule whose slot has elapsed since
  its last run. Use this on autoscale / serverless hosts that scale to zero.
- **`inprocess`** — arm `node-cron` inside the server (single always-on VM only).

See `../DEPLOY-replit.md` for the Autoscale setup.

## Data model

`accounts` (tenant + plan + Stripe linkage) · `users` (email/password, JWT) ·
`clients` (owned by an account) · `reports` · `actions` (approval queue) ·
`datasets` · `schedules` · `connections` (per-client ad-platform state) ·
`credit_ledger` (append-only; balance = sum of deltas, debited per role run).

## Roadmap to fully-managed tiers

Built: multi-tenant accounts/users (JWT), plan catalog, credit metering,
Stripe checkout/portal/webhook scaffolding (needs keys), connection tracking.
Remaining:

1. **Ad-platform OAuth + read APIs** (`src/integrations/googleAds.ts`, `meta.ts`,
   then TikTok/LinkedIn) → data roles go live without CSV uploads.
2. **Write APIs behind the executor** → approved actions apply automatically
   (still policy-gated). Turns off the `501` on `/actions/:id/execute`.
3. **SEO guarantee tracking** — rank/DA/traffic monitoring to back the SEO tier.
4. **Shopify Autopilot** — Shopify app + store-optimization role set.
5. Email/Slack delivery of scheduled reports; Claude chat ("chat with your account").
