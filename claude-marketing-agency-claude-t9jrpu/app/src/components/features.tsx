import type { ReactNode } from "react";

// Feature registry for the left-nav tabbed workspace. One entry per view.
// Shared between the sidebar nav (label + icon) and the content top bar
// (title + description). Pure presentation — no data or API concerns.

export type FeatureKey =
  | "overview"
  | "run"
  | "actions"
  | "reports"
  | "chat"
  | "connections"
  | "schedules"
  | "upload"
  | "settings"
  | "billing"
  | "ai";

export interface Feature {
  key: FeatureKey;
  label: string;
  title: string;
  desc: string;
}

export const FEATURES: Feature[] = [
  {
    key: "overview",
    label: "Overview",
    title: "Overview",
    desc: "A live snapshot of this client — reports, actions, and integrations.",
  },
  {
    key: "run",
    label: "Run roles",
    title: "Run a role",
    desc: "Run a marketing role now against this client's context and data.",
  },
  {
    key: "actions",
    label: "Action queue",
    title: "Action queue",
    desc: "Approve or reject pending proposals before anything ships.",
  },
  {
    key: "reports",
    label: "Reports",
    title: "Reports",
    desc: "Every report this client's roles have produced, newest first.",
  },
  {
    key: "chat",
    label: "Chat",
    title: "Chat with your account",
    desc: "Ask about performance, reports, and what to prioritize next.",
  },
  {
    key: "connections",
    label: "Connections",
    title: "Connections",
    desc: "Ad-platform and site integrations and their access levels.",
  },
  {
    key: "schedules",
    label: "Schedules",
    title: "Schedules",
    desc: "Automated cron runs for this client's roles (UTC).",
  },
  {
    key: "upload",
    label: "Upload data",
    title: "Upload dataset",
    desc: "CSV fallback data for the data-driven roles.",
  },
  {
    key: "settings",
    label: "Settings",
    title: "Client settings",
    desc: "Pause/resume automation and edit this client's context.",
  },
  {
    key: "billing",
    label: "Billing",
    title: "Billing",
    desc: "Plan, subscription, credit balance, and usage for your account.",
  },
  {
    key: "ai",
    label: "AI Engine",
    title: "AI Engine",
    desc: "Which Claude backend runs your analysis — API key or subscription — and the active model.",
  },
];

export function featureByKey(key: FeatureKey): Feature {
  return FEATURES.find((f) => f.key === key) ?? FEATURES[0];
}

// Inline SVG icon per feature. No external assets.
export function FeatureIcon({ feature }: { feature: FeatureKey }): ReactNode {
  const common = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.7,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };
  switch (feature) {
    case "overview":
      return (
        <svg {...common}>
          <rect x="3" y="3" width="7" height="9" rx="1.5" />
          <rect x="14" y="3" width="7" height="5" rx="1.5" />
          <rect x="14" y="12" width="7" height="9" rx="1.5" />
          <rect x="3" y="16" width="7" height="5" rx="1.5" />
        </svg>
      );
    case "run":
      return (
        <svg {...common}>
          <path d="M13 2 3 14h7l-1 8 10-12h-7l1-8Z" />
        </svg>
      );
    case "actions":
      return (
        <svg {...common}>
          <path d="M8 6h13M8 12h13M8 18h13" />
          <path d="M3.5 6h.01M3.5 12h.01M3.5 18h.01" />
        </svg>
      );
    case "reports":
      return (
        <svg {...common}>
          <path d="M6 2h8l4 4v16H6z" />
          <path d="M14 2v4h4M9 13h6M9 17h6M9 9h2" />
        </svg>
      );
    case "chat":
      return (
        <svg {...common}>
          <path d="M4 5h16v11H9l-4 4V5Z" />
          <path d="M8 10h8M8 13h5" />
        </svg>
      );
    case "connections":
      return (
        <svg {...common}>
          <path d="M9 15 5.5 18.5a3.5 3.5 0 0 1-5-5L4 10" />
          <path d="M15 9l3.5-3.5a3.5 3.5 0 0 1 5 5L20 14" />
          <path d="M9 15l6-6" />
        </svg>
      );
    case "schedules":
      return (
        <svg {...common}>
          <rect x="3" y="4.5" width="18" height="16" rx="2" />
          <path d="M3 9h18M8 2.5v4M16 2.5v4M12 13v3.5l2 1" />
        </svg>
      );
    case "upload":
      return (
        <svg {...common}>
          <path d="M12 16V4M7 9l5-5 5 5" />
          <path d="M4 20h16" />
        </svg>
      );
    case "settings":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="3.2" />
          <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5 5l2.1 2.1M16.9 16.9 19 19M19 5l-2.1 2.1M7.1 16.9 5 19" />
        </svg>
      );
    case "billing":
      return (
        <svg {...common}>
          <rect x="2.5" y="5" width="19" height="14" rx="2.5" />
          <path d="M2.5 9.5h19M6 14.5h4M15 14.5h3" />
        </svg>
      );
    case "ai":
      return (
        <svg {...common}>
          <path d="M12 3v3M12 18v3M3 12h3M18 12h3" />
          <rect x="7" y="7" width="10" height="10" rx="2.5" />
          <path d="M10.5 10.5h3v3h-3z" />
        </svg>
      );
    default:
      return null;
  }
}
