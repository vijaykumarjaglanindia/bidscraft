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

## API (all under /api, Authorization: Bearer <ADMIN_TOKEN>)

| Method & path | Purpose |
|---|---|
| `GET /roles` | List the 12 runnable roles |
| `GET/POST /clients`, `PATCH /clients/:id` | Client onboarding (context JSON + `configured` flag) |
| `POST /clients/:id/run/:role` | Run a role now → `{reportId, actionsQueued, usage}` |
| `POST /clients/:id/datasets` (multipart) | Upload ad-platform CSV exports |
| `GET /clients/:id/reports`, `GET /reports/:id` | Reports |
| `GET /clients/:id/actions`, `POST /actions/:id/approve|reject|execute` | Action queue |
| `GET/POST /clients/:id/schedules`, `PATCH /schedules/:id` | Cron schedules (UTC) |

## Roadmap to paid tiers

1. Ad-platform read APIs (Google Ads / Meta) → data-driven roles go live without CSVs
2. Write APIs behind the executor → approved actions apply automatically
3. Real auth (per-user, per-client roles) + client-facing read-only portal
4. Email/Slack delivery of scheduled reports
5. Billing (Stripe) once out of the free tier
