# Setup — Data Connection & Scheduling

Two things live outside this repo: (1) OAuth connection to the ad platforms,
(2) the schedule that fires each role. Both are one-time setup by whoever owns
the ad accounts.

## 1. Connect ad-account data (MCP)

The roles need read access to Google Ads, Meta Ads, and GA4. Options, in order
of least effort:

### Option A — Ryze MCP ✅ CHOSEN (2026-07-07)
- Paid connector (~$20–200/mo tiers) with one-click OAuth for Google Ads, Meta, GA4, TikTok, Shopify. Write actions require per-action approval on their side too.
- Setup: claude.ai → profile icon → **Settings → Connectors → Add connector**, follow Ryze's flow from https://www.get-ryze.ai/how-to-connect-claude-to-google-meta-ads-mcp (sign up with Ryze first if needed — hello@get-ryze.ai for the server URL if it isn't shown), then OAuth into the ad accounts.
- **Important for automation**: after adding, enable the connector for **Claude Code** sessions in this environment too (Connectors → make it available to Claude Code) — otherwise chat sessions can see the data but the scheduled Routines can't.
- Access mode: read-only is fine to start; write-capable unlocks the action layer.

### Option B — Official / open-source MCP servers (free, more setup)
- **Google Ads**: Google's `google-ads-mcp` or community `mcp-google-ads` — needs a Google Ads API developer token, OAuth client, and refresh token.
- **Meta**: `meta-ads-mcp` (community) — needs a Meta app + Marketing API token.
- **GA4**: `mcp-server-google-analytics` — needs a GA4 service account with Viewer access.
- Add to Claude via `claude mcp add ...` (CLI) or claude.ai Connectors. Credentials go in env vars, **never in this repo**.

### Option C — CSV fallback (zero integration)
Every skill accepts exported reports as input. Export from Google Ads / Meta
(e.g. search-terms report, asset-group report) and attach the CSV when running
the skill. Slower, but works today with no OAuth.

## 2. Schedule the roles

Scheduling is configured in Claude, not in this repo:

- **Claude Cowork → Scheduled tasks** (or claude.ai scheduled prompts): create one task per role with the cadence from the README, prompt = "Run /marketing-<role> for the configured client", delivery = email/Slack/Drive.
- **Claude Code (web) Routines**: from a session with this repo + the MCP connectors attached, ask Claude to create a Routine per role (hourly-or-longer cron). Each firing runs the skill and can commit the report to `marketing/claude-agency/reports/`.
- Suggested cadence: roles 1 & 6 daily (8:00), role 7 Monday 7:00, roles 2 & 3 weekly, role 4 weekly/on-demand, role 5 bi-weekly.

## 3. Where reports go

Skills write dated reports to `marketing/claude-agency/reports/YYYY-MM-DD-<role>.md`
when run inside this repo (git-tracked history for free), and/or deliver to the
channel configured in the scheduled task.

## 4. Safety

- Keep platform access **read-only**. Roles recommend; humans apply.
- No credentials, tokens, or customer IDs beyond account IDs in this repo.
- Review the first two weeks of output against the actual accounts before trusting thresholds.
