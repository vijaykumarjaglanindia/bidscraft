# Claude Marketing Agency

## Overview
Multi-client AI marketing agency platform imported from GitHub. Claude runs 12+ agency roles (media buying, SEO, competitor research, creative, backlinks, AI visibility) per client, on demand or on cron schedules, with a human-approved action queue.

## Project layout
- `claude-marketing-agency-claude-t9jrpu/saas/` — the API backend: Express + TypeScript (tsx) + Drizzle ORM + PostgreSQL. Serves the legacy admin dashboard from `saas/public/`, the API under `/api`, and customer auth/billing under `/auth` + `/billing`.
- `claude-marketing-agency-claude-t9jrpu/web/` — the Next.js marketing site (SEO): landing, pricing, blog, signup/login funnel.
- `claude-marketing-agency-claude-t9jrpu/app/` — the React (Vite) dashboard tool.
- `claude-marketing-agency-claude-t9jrpu/marketing/claude-agency/` — agency playbook docs (onboarding template, action policy, schedules).
- Full deploy guide: `claude-marketing-agency-claude-t9jrpu/DEPLOY-replit.md`.

## Running in Replit
- Workflow "Start application" runs `PORT=5000 npm run dev` inside the `saas/` directory (Express binds all interfaces; single port serves both frontend and API).
- Database: Replit built-in PostgreSQL via `DATABASE_URL`; schema managed with `npm run db:push` (drizzle-kit).
- Deployment: VM target, same command via `npm run start`. On a VM, set
  `SCHEDULER_MODE=inprocess` to run cron schedules in memory; the default
  (`external`) expects a Scheduled Deployment running `npm run tick` instead
  (required if you move to Autoscale).

## Configuration
- `ADMIN_TOKEN` (env var, shared): bearer token for the API and dashboard login. A generated value is set; user can change it in Secrets.
- Anthropic access: the runner (`saas/src/engine/runner.ts`) uses `ANTHROPIC_API_KEY` if set, otherwise falls back to Replit AI Integrations vars (`AI_INTEGRATIONS_ANTHROPIC_API_KEY` / `AI_INTEGRATIONS_ANTHROPIC_BASE_URL`). Neither is configured yet — user said they will provide their own key later; Replit AI setup is blocked on account phone verification.

## User preferences
- Always sync code to the GitHub repo (`vijaykumarjaglanindia/bidscraft`, branch `main`): after completing changes, push `main` to `origin` using the GitHub connection token.
