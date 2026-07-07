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
| SaaS platform | `saas/` | Express + TypeScript + Postgres app: multi-client onboarding, Claude-API role runner with live web research, reports, action-approval queue, cron scheduling, admin dashboard |

## Start here

- Running roles from Claude Code / Cowork: `marketing/claude-agency/README.md`
- Running the multi-client platform: `saas/README.md`
- Onboarding a client: fill `marketing/claude-agency/context/ACCOUNT_CONTEXT.md`
  (file workflow) or create the client in the SaaS dashboard (platform workflow)
