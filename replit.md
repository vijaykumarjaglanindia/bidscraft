# Claude Marketing Agency

## Overview
Multi-client AI marketing agency platform imported from GitHub. Claude runs 12+ agency roles (media buying, SEO, competitor research, creative, backlinks, AI visibility) per client, on demand or on cron schedules, with a human-approved action queue.

## Project layout
- `Garage-Buildings-claude-marketing-agency-claude-t9jrpu/saas/` — the runnable app: Express + TypeScript (tsx) + Drizzle ORM + PostgreSQL. Serves the admin dashboard from `saas/public/` and the API under `/api`.
- `Garage-Buildings-claude-marketing-agency-claude-t9jrpu/marketing/claude-agency/` — agency playbook docs (onboarding template, action policy, schedules).

## Running in Replit
- Workflow "Start application" runs `PORT=5000 npm run dev` inside the `saas/` directory (Express binds all interfaces; single port serves both frontend and API).
- Database: Replit built-in PostgreSQL via `DATABASE_URL`; schema managed with `npm run db:push` (drizzle-kit).
- Deployment: VM target (the app runs node-cron schedulers in memory), same command via `npm run start`.

## Configuration
- `ADMIN_TOKEN` (env var, shared): bearer token for the API and dashboard login. A generated value is set; user can change it in Secrets.
- Anthropic access: the runner (`saas/src/engine/runner.ts`) uses `ANTHROPIC_API_KEY` if set, otherwise falls back to Replit AI Integrations vars (`AI_INTEGRATIONS_ANTHROPIC_API_KEY` / `AI_INTEGRATIONS_ANTHROPIC_BASE_URL`). Neither is configured yet — user said they will provide their own key later; Replit AI setup is blocked on account phone verification.

## User preferences
- Always sync code to the GitHub repo (`vijaykumarjaglanindia/bidscraft`, branch `main`): after completing changes, push `main` to `origin` using the GitHub connection token.
