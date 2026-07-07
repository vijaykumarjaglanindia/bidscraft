import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const SKILLS_ROOT =
  process.env.SKILLS_ROOT || path.resolve(here, "../../..", ".claude/skills");

export interface RoleDef {
  key: string; // API route key
  skill: string; // .claude/skills directory name (single source of truth)
  title: string;
  web: boolean; // gets server-side web_search/web_fetch tools
  needsAdData: boolean; // degrades gracefully to uploaded CSV datasets
  defaultCron: string | null; // suggested schedule (UTC), null = on-demand
}

export const ROLES: RoleDef[] = [
  { key: "media-buyer", skill: "marketing-media-buyer-audit", title: "Media Buyer Audit", web: false, needsAdData: true, defaultCron: "30 2 * * *" },
  { key: "early-warning", skill: "marketing-early-warning", title: "Early Warning Scan", web: false, needsAdData: true, defaultCron: "0 3 * * *" },
  { key: "search-terms", skill: "marketing-search-terms-analyst", title: "Search Terms Analyst", web: false, needsAdData: true, defaultCron: "30 3 * * 1" },
  { key: "pmax", skill: "marketing-pmax-specialist", title: "PMax Specialist", web: false, needsAdData: true, defaultCron: "30 3 * * 2" },
  { key: "creative-analysis", skill: "marketing-creative-analysis", title: "Creative Analysis", web: false, needsAdData: true, defaultCron: null },
  { key: "ad-creative", skill: "marketing-ad-creative", title: "Ad Creative", web: true, needsAdData: false, defaultCron: "30 3 * * 3" },
  { key: "competitors", skill: "marketing-competitor-research", title: "Competitor Research", web: true, needsAdData: false, defaultCron: "30 3 1,15 * *" },
  { key: "weekly-summary", skill: "marketing-account-manager", title: "Weekly Exec Summary", web: false, needsAdData: false, defaultCron: "30 1 * * 1" },
  { key: "seo-audit", skill: "marketing-seo-autopilot", title: "SEO Audit", web: true, needsAdData: false, defaultCron: "0 4 3 * *" },
  { key: "blog", skill: "marketing-blog-writer", title: "Blog Writer", web: true, needsAdData: false, defaultCron: "0 4 * * 4" },
  { key: "backlinks", skill: "marketing-backlink-prospector", title: "Backlink Prospector", web: true, needsAdData: false, defaultCron: "0 4 8 * *" },
  { key: "ai-visibility", skill: "marketing-ai-visibility", title: "AI Visibility", web: true, needsAdData: false, defaultCron: "0 4 12 * *" },

  // ---- Optimization roles ----
  // Paid media
  { key: "budget-pacing", skill: "marketing-budget-optimizer", title: "Budget & Bid Optimizer", web: false, needsAdData: true, defaultCron: "0 4 * * *" },
  { key: "cro-analyst", skill: "marketing-cro-analyst", title: "Landing Page / CRO Analyst", web: true, needsAdData: true, defaultCron: "30 4 * * 2" },
  { key: "audience-optimizer", skill: "marketing-audience-optimizer", title: "Audience & Targeting Optimizer", web: false, needsAdData: true, defaultCron: "30 4 * * 3" },
  { key: "geo-schedule", skill: "marketing-geo-schedule-optimizer", title: "Geo & Schedule Optimizer", web: false, needsAdData: true, defaultCron: "30 4 * * 4" },
  { key: "tracking-audit", skill: "marketing-tracking-auditor", title: "Conversion Tracking Auditor", web: true, needsAdData: true, defaultCron: "0 5 5 * *" },
  // SEO & content
  { key: "onpage-optimizer", skill: "marketing-onpage-optimizer", title: "On-Page Optimizer", web: true, needsAdData: false, defaultCron: "0 5 6 * *" },
  { key: "content-refresh", skill: "marketing-content-refresh", title: "Content Decay & Refresh", web: true, needsAdData: true, defaultCron: "0 5 7 * *" },
  { key: "keyword-planner", skill: "marketing-keyword-planner", title: "Keyword & Content Planner", web: true, needsAdData: false, defaultCron: "0 5 9 * *" },
  { key: "local-seo", skill: "marketing-local-seo", title: "Local SEO / GBP Optimizer", web: true, needsAdData: false, defaultCron: "0 5 11 * *" },
  // E-commerce & analytics
  { key: "shopping-feed", skill: "marketing-shopping-feed-optimizer", title: "Shopping Feed Optimizer", web: false, needsAdData: true, defaultCron: "30 4 * * 5" },
  { key: "analytics-insights", skill: "marketing-analytics-insights", title: "GA4 Analytics Insights", web: false, needsAdData: true, defaultCron: "30 5 * * 1" },
];

export function getRole(key: string): RoleDef | undefined {
  return ROLES.find((r) => r.key === key);
}

export function loadSkillPrompt(role: RoleDef): string {
  const file = path.join(SKILLS_ROOT, role.skill, "SKILL.md");
  try {
    return fs.readFileSync(file, "utf8");
  } catch {
    throw new Error(
      `role prompt not found for '${role.key}' at ${file} — ensure the ` +
        `.claude/skills directory is present or set SKILLS_ROOT correctly.`,
    );
  }
}

export function loadActionPolicy(): string {
  const file = path.resolve(
    SKILLS_ROOT,
    "../..",
    "marketing/claude-agency/context/ACTION_POLICY.md",
  );
  try {
    return fs.readFileSync(file, "utf8");
  } catch {
    return "";
  }
}
