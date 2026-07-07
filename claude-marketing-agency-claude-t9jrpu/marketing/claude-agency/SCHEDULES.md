# Schedules (Claude Code Routines) — client-agnostic

Recreated 2026-07-07 for the standalone system (the earlier client-specific
set was deleted). Each firing starts a fresh session that checks out
`claude/marketing-agency-claude-t9jrpu` (this system's ONLY branch — it never
merges anywhere), verifies `configured: true` in ACCOUNT_CONTEXT, runs its
skill, and commits output to this branch. Notifications: push + email. All
times **UTC**.

**All 11 are currently DISABLED** — the system has no client configured yet.
Onboarding a client = fill ACCOUNT_CONTEXT → flip `configured: true` → say
*"enable the MKTG Agency routines"* (enable the ad-data ones only after MCP
connection; the web-based ones — creative, competitors, SEO, blog, backlinks,
AI visibility, weekly summary — work with just the context filled).

| Routine | Trigger ID | Cron (UTC) | Needs ad-account MCP? |
|---|---|---|---|
| Media Buyer Audit (daily) | `trig_012tvgYu1NwQCwGzi5CJrPNe` | `30 2 * * *` | Yes |
| Early Warning Scan (daily) | `trig_01UBDpHrptfFBsYJYeyMrjjv` | `0 3 * * *` | Yes |
| Search Terms Analyst (Mon) | `trig_01RyomZvNi5d8vDbCx2kmjEo` | `30 3 * * 1` | Yes |
| PMax Specialist (Tue) | `trig_01Lna4MagwkXjVhGSuaXK1TQ` | `30 3 * * 2` | Yes |
| Ad Creative (Wed) | `trig_01L6uFNC1MD1PALfpg8xRZZX` | `30 3 * * 3` | No (better with) |
| Competitor Research (1st & 15th) | `trig_019saMZC8b6q4LvSk9Sf6c51` | `30 3 1,15 * *` | No |
| Weekly Exec Summary (Mon) | `trig_01CKmc8AsTRqvft4PAVGexuR` | `30 1 * * 1` | No (better with) |
| SEO Audit (monthly, 3rd) | `trig_019VUNM5yHqnEJB7YnkEXxmL` | `0 4 3 * *` | No |
| Blog Writer (Thu) | `trig_013YbqHBfovdZPY2Q4BoxQWN` | `0 4 * * 4` | No |
| Backlink Prospector (monthly, 8th) | `trig_012yeVL2HidsqGhcPeVCXvxL` | `0 4 8 * *` | No |
| AI Visibility (monthly, 12th) | `trig_01LTKoGFEBCDvYQ4juPhRB8d` | `0 4 12 * *` | No |

## Managing

- Enable/disable/re-cron: ask Claude in a session ("enable trigger <ID>", "change <ID> to cron <expr>"), or use the Routines UI.
- Even if enabled prematurely, every routine's prompt self-guards: `configured: false` → it stops without producing anything.
- Keep this file in sync when schedules change.
