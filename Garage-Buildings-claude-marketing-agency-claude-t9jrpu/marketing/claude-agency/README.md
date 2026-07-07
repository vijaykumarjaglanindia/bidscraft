# Claude Marketing Agency — standalone, client-agnostic system

> ⚠️ **BRANCH RULE**: this system lives on branch
> `claude/marketing-agency-claude-t9jrpu` **only**. It is independent of the
> repository's website codebase and must **NEVER be merged into `main` or any
> other branch**. All work on this system stays on this branch.

A self-serve replacement for a paid-media agency retainer, built on Claude.
Marketing "agency roles" run as skills (on demand) and scheduled Routines
(autonomous), against whatever client is configured in
`context/ACCOUNT_CONTEXT.md`. Modeled on
[Replace your marketing agency with Claude](https://www.get-ryze.ai/blog/replace-marketing-agency-with-claude)
and extended with an execution layer, SEO/content roles, and AI-visibility
monitoring.

## Onboard a client (the only setup that matters)

1. Fill every `EDIT_ME` in `context/ACCOUNT_CONTEXT.md` and flip `configured: true`. **Every skill refuses to run while `configured: false`.**
2. Connect the client's ad accounts via MCP (`SETUP.md` — read-only or write-capable).
3. Enable the Routines (`SCHEDULES.md`).

## Analysis & content roles (18 skills total)

| Skill | Cadence | Function |
|---|---|---|
| `/marketing-media-buyer-audit` | Daily | Wasted spend, pacing, anomalies (Google + Meta) |
| `/marketing-early-warning` | Daily | CTR/CPL/CPM/frequency alerts, tracking-breakage detection |
| `/marketing-search-terms-analyst` | Weekly | Negatives + hidden converters (Google) |
| `/marketing-pmax-specialist` | Weekly | PMax asset groups, off-intent spend |
| `/marketing-creative-analysis` | Weekly | Which hooks/formats/angles win, cross-channel |
| `/marketing-ad-creative` | Weekly/on-demand | Upload-ready copy variants, char-validated |
| `/marketing-competitor-research` | Bi-weekly | Meta Ads Library + competitor site sweeps, counter-ads |
| `/marketing-account-manager` | Weekly (Mon) | <300-word exec summary synthesizing the week |
| `/marketing-seo-autopilot` | Monthly | Technical + content SEO audit of the client's live site |
| `/marketing-blog-writer` | Weekly | SEO blog drafts (publishing stays with the client's CMS/team) |
| `/marketing-backlink-prospector` | Monthly | Link prospects + outreach drafts (human sends) |
| `/marketing-ai-visibility` | Monthly | AI-citation presence (ChatGPT/AIO/Perplexity), llms.txt, citability |

## Write-action layer (executes on the channels)

Governed by `context/ACTION_POLICY.md` (risk tiers, phase gating, hard limits)
and the approval queue (`actions/queue.md`). **Phase 3 active**: all tiers
unlocked, but every action requires a human-approved queue entry — no
autonomous changes, ever.

| Skill | Channels | Action |
|---|---|---|
| `/marketing-apply-negatives` | Google | Add negative keywords |
| `/marketing-pause-waste` | Google, Meta (TikTok/LinkedIn when connected) | Pause flagged keywords/ads |
| `/marketing-upload-ads` | Google, Meta (TikTok/LinkedIn when connected) | Upload ads — always created **paused** |
| `/marketing-promote-keywords` | Google | Converting terms → exact match |
| `/marketing-build-audience` | Meta | Retargeting/lookalike audiences |
| `/marketing-adjust-budgets` | All connected | Bounded budget/tCPA moves (±20%/±15%, cooldowns) |
| `/marketing-action-executor` | All | Batch-run approved queue entries |

## Coverage vs the Ryze plan list

- **Paid Ads Autopilot**: ✅ roles, creative analysis/generation, Meta Ads Library spying (browser-verified method), multi-channel incl. TikTok/LinkedIn hooks. "Unlimited accounts" = re-point ACCOUNT_CONTEXT per client (one branch/workspace per client).
- **SEO Autopilot**: ✅ audits, blog generation, backlink prospecting, technical fixes list, AI citations. ❌ "DA 40+ / traffic guaranteed or money back" — commercial guarantees are a vendor promise, not a buildable feature; ❌ auto-publishing 100+ pages/mo — drafts are generated, publishing stays human by design.
- **Shopify Autopilot**: ❌ Shopify/UCP-specific features apply only to Shopify stores; the CRO, paid-acquisition, and AI-visibility equivalents above cover non-Shopify clients.

## Ground rules

- Conversions, thresholds, brand claims, competitors: all from `context/ACCOUNT_CONTEXT.md` — nothing client-specific is hardcoded.
- Read-only analysis by default; writes only through the approved queue.
- Never fabricate metrics; missing connection → say so.
- `reports/` fills with dated role reports once a client is onboarded.
