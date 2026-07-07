# Deploying to Replit (Autoscale)

This project is three deployables plus a database. On Replit that maps to
**three Deployments + one Scheduled Deployment + Replit PostgreSQL**, all
Autoscale. Because Autoscale scales to zero, the schedule loop does **not** run
inside the server — a Scheduled Deployment fires it instead (see step 4).

```
web/   (Next.js SEO site)  → Autoscale Deployment      apex domain
app/   (React dashboard)   → Autoscale/Static Deployment  app.<domain>
saas/  (Express API)       → Autoscale Deployment      api.<domain>
saas/  npm run tick        → Scheduled Deployment       every 15 min
Replit PostgreSQL          → DATABASE_URL for saas
```

The project lives in `claude-marketing-agency-claude-t9jrpu/` inside the repo,
so each deployment's **Root directory** must include that prefix (e.g. Root =
`claude-marketing-agency-claude-t9jrpu/saas`).

## 0. Database

Create a **Replit PostgreSQL** database. Copy its connection string — you'll use
it as `DATABASE_URL` for the backend. From the `saas/` shell run once:

```sh
npm install
npm run db:push   # creates all tables
```

## 1. Backend API — `saas/` (Autoscale Deployment)

- **Root**: `claude-marketing-agency-claude-t9jrpu/saas`
- **Build**: `npm install`
- **Run**: `npm start`
- **Env**:
  - `DATABASE_URL` = your Replit PG URL
  - `ADMIN_TOKEN` = long random string (`openssl rand -hex 32`)
  - `JWT_SECRET` = long random string
  - `ANTHROPIC_API_KEY` = your key
  - `SCHEDULER_MODE=external`  ← important on Autoscale
  - `CORS_ORIGINS=https://<apex>,https://app.<domain>`
  - `NEXT_PUBLIC_APP_URL=https://app.<domain>`
  - Stripe (optional, when ready): `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`,
    `STRIPE_PRICE_TRYING`, `STRIPE_PRICE_PRO`, `STRIPE_PRICE_SEO`

> Autoscale is fine for the HTTP API. A single role run can take a few minutes;
> make sure the deployment's request timeout allows it, or trigger long runs via
> the scheduler tick rather than a synchronous HTTP call.

## 2. Money website — `web/` (Autoscale Deployment)

The site is fully static (SSG) but ships as a Next server; Autoscale runs it fine.

- **Root**: `claude-marketing-agency-claude-t9jrpu/web`
- **Build**: `npm install && npm run build`
- **Run**: `npm start`
- **Env**:
  - `NEXT_PUBLIC_SITE_URL=https://<apex>`
  - `NEXT_PUBLIC_APP_URL=https://app.<domain>`

Attach your **apex domain** here — the marketing site should own the root domain
for SEO. Confirm `https://<apex>/sitemap.xml` and `/robots.txt` resolve after
going live.

## 3. Dashboard tool — `app/` (Static or Autoscale Deployment)

Pure static bundle — use a **Static Deployment** (cheapest).

- **Root**: `claude-marketing-agency-claude-t9jrpu/app`
- **Build**: `npm install && npm run build`
- **Public dir**: `dist`
- **Env (build-time)**:
  - `VITE_API_BASE=https://api.<domain>/api`

Attach `app.<domain>`.

## 4. Scheduler — `npm run tick` (Scheduled Deployment)

This is what makes roles run on their cron schedules on Autoscale.

- Create a **Scheduled Deployment** on the `saas` root.
- **Command**: `npm run tick`
- **Schedule**: every 15 minutes (`*/15 * * * *`) is plenty for daily/weekly
  roles. Pick an interval at least as fine as your tightest schedule.
- **Env**: same `DATABASE_URL`, `ANTHROPIC_API_KEY`, `SKILLS_ROOT` (if relocated)
  as the backend. It talks to the DB directly — it does not need the web server.

Each run evaluates every enabled schedule, runs the ones whose cron slot has
elapsed since their last run, records `lastRunAt`, and exits. New schedules are
watermarked on first sight so they don't backfire for past slots.

> URL-cron alternative: instead of a Scheduled Deployment you can point any cron
> service (e.g. cron-job.org) at `POST https://api.<domain>/api/cron/tick` with
> header `Authorization: Bearer <ADMIN_TOKEN>`. Same effect.

## 5. Stripe webhook (when billing is enabled)

Add a Stripe webhook endpoint → `https://api.<domain>/billing/webhook`, put the
signing secret in `STRIPE_WEBHOOK_SECRET`. Until `STRIPE_SECRET_KEY` is set, all
billing endpoints return `501` and the rest of the app works normally.

## Domain layout (SEO)

| Host | Deployment |
|---|---|
| `https://<apex>` | `web/` (marketing site) |
| `https://app.<domain>` | `app/` (dashboard) |
| `https://api.<domain>` | `saas/` (API) |

Keep the marketing site on the apex; put the app and API on subdomains so the
SEO surface is the static Next.js site.

## Troubleshooting sign-in ("sign in not working")

The sign-in code is verified working — a failure is almost always one of these
config issues. Run `saas/scripts/smoke-auth.sh` against the live API to pinpoint
it (`BASE_URL=https://api.<domain> ADMIN_TOKEN=... ./scripts/smoke-auth.sh`).

1. **"Failed to fetch" / "Can't reach the server"** → `NEXT_PUBLIC_API_BASE` is
   wrong or unset on the **web** deployment. Next.js **bakes `NEXT_PUBLIC_*` in at
   build time**, so set it to `https://api.<domain>` and **rebuild/redeploy** the
   site. (The forms now show this hint instead of a raw error.)
2. **500 on `/auth/login`** → `JWT_SECRET` is unset on the **API** deployment.
   Set it (any long random string). The API logs a `[config] ⚠` warning at boot
   listing anything missing.
3. **CORS error in the browser console** → add the web origin to `CORS_ORIGINS`
   on the API (e.g. `https://<apex>`).
4. **500 "relation \"users\" does not exist"** → run `npm run db:push` against
   the deployed database.
5. **401 "invalid email or password"** → expected; sign up first (login only
   works for an existing account).
