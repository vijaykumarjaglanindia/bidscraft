# Claude Marketing Agency — standalone AI marketing platform

A self-contained tool that replaces a paid-media marketing agency with Claude.
It runs 12 "agency roles" (media buying analysis, SEO, competitor research,
creative, backlinks, AI visibility, and a gated write-action layer) for any
number of clients — as on-demand skills, scheduled Routines, or through the
multi-client SaaS platform.

> ⚠️ **This branch is the entire tool.** It shares a repository with an
> unrelated website for hosting reasons only, carries none of that project's
> files or history, and must **never be merged into any other branch**.

| Part | Path | What it is |
|---|---|---|
| Role skills (the AI brains) | `.claude/skills/marketing-*` | 12 client-agnostic role prompts — single source of truth, used by both Claude Code sessions and the SaaS runner |
| Agency playbook | `marketing/claude-agency/` | Client onboarding template, action policy, approval queue, schedules, setup docs |
| API backend | `saas/` | Express + TypeScript + Postgres: multi-tenant accounts/users (JWT), the Claude-API role runner, reports, action-approval queue, cron scheduling, credit metering, Stripe billing + connection tracking |
| Money website (SEO) | `web/` | Next.js marketing site — landing, product, pricing, and blog pages built for SEO (SSG, structured data, sitemap). Reads pricing from the API |
| Tool (dashboard) | `app/` | React + Vite single-page app — the operator/customer dashboard that drives the `saas/` API |

## Start here

- The money website (marketing/SEO): `web/README.md`
- The dashboard tool: `app/README.md`
- The API backend & platform: `saas/README.md`
- Running roles from Claude Code / Cowork: `marketing/claude-agency/README.md`
- Onboarding a client: fill `marketing/claude-agency/context/ACCOUNT_CONTEXT.md`
  (file workflow) or create the client in the dashboard (platform workflow)

## Local dev (three processes)

```sh
# 1. API backend
cd saas && npm install && cp .env.example .env   # set keys, then:
npm run db:push && npm run dev                    # :3000

# 2. Money website
cd web && npm install && npm run dev              # :3000 (Next) — set a different PORT if needed

# 3. Dashboard tool
cd app && npm install && npm run dev              # :5173 (Vite)
```

Point `app/.env` `VITE_API_BASE` at the backend and add both origins to the
backend's `CORS_ORIGINS`.
