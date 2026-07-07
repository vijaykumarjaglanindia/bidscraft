# Claude Marketing Agency

## Overview
Multi-client AI marketing agency platform imported from GitHub. Claude runs 12+ agency roles (media buying, SEO, competitor research, creative, backlinks, AI visibility) per client, on demand or on cron schedules, with a human-approved action queue and customer sign-up/sign-in.

## Project layout (all under `claude-marketing-agency-claude-t9jrpu/`)
- `saas/` — the Express + TypeScript (tsx) + Drizzle ORM + PostgreSQL API. Serves the admin dashboard from `saas/public/` and the API under `/api`; customer auth under `/auth` (JWT).
- `app/` — React customer dashboard (separate deployable).
- `web/` — Next.js marketing/SEO site (separate deployable).
- `marketing/claude-agency/` — agency playbook docs.
- `DEPLOY-replit.md` — upstream deployment notes (multi-deployment layout).

## Running in Replit
- Workflow "Start application" runs `PORT=5000 npm run dev` inside `claude-marketing-agency-claude-t9jrpu/saas/` (single port serves dashboard + API).
- Database: Replit built-in PostgreSQL via `DATABASE_URL`; schema managed with `npm run db:push` (drizzle-kit).
- Deployment (current): VM target running the saas API on port 5000. Upstream docs suggest a multi-deployment setup (web/app/saas + scheduled tick) if needed later.
- Auth smoke test: `cd claude-marketing-agency-claude-t9jrpu/saas && BASE_URL=http://localhost:5000 ADMIN_TOKEN=$ADMIN_TOKEN bash scripts/smoke-auth.sh`.

## Configuration
- `ADMIN_TOKEN` (env var, shared): operator bearer token for the API and admin dashboard.
- `JWT_SECRET` (env var, shared): signs customer session tokens; generated value set.
- Anthropic access: the runner uses `ANTHROPIC_API_KEY` if set, otherwise falls back to Replit AI Integrations vars (`AI_INTEGRATIONS_ANTHROPIC_API_KEY` / `AI_INTEGRATIONS_ANTHROPIC_BASE_URL`). Neither is configured yet — user will provide their own key later; Replit AI setup is blocked on account phone verification.

## User preferences
- Always sync code to the GitHub repo (`vijaykumarjaglanindia/bidscraft`, branch `main`): after completing changes, push `main` to `origin` using the GitHub connection token.
