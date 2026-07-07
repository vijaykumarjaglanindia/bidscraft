/**
 * Inline SVG icon set — no external asset requests. Each icon inherits
 * `currentColor` and renders at 20x20 inside a feature tile.
 */
import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

const base = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

/** Radar / audit sweep. */
export function AuditIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 12 19 7" />
      <circle cx="12" cy="12" r="3.2" />
    </svg>
  );
}

/** Document / content. */
export function ContentIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M6 3h8l4 4v14H6z" />
      <path d="M14 3v4h4" />
      <path d="M9 12h6M9 16h6" />
    </svg>
  );
}

/** Link / backlink. */
export function LinkIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M10 13a4 4 0 0 0 5.6.5l2.9-2.9a4 4 0 0 0-5.6-5.6L11.5 6" />
      <path d="M14 11a4 4 0 0 0-5.6-.5l-2.9 2.9a4 4 0 0 0 5.6 5.6L12.5 18" />
    </svg>
  );
}

/** Visibility / eye + sparkle. */
export function VisibilityIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="2.6" />
    </svg>
  );
}

/** Signal / metrics bars. */
export function SignalIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M5 19v-5M10 19V8M15 19v-8M20 19V5" />
    </svg>
  );
}

/** Shield / safety. */
export function ShieldIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6z" />
      <path d="M9 12l2 2 4-4" />
    </svg>
  );
}

/** Cursor / approve tap. */
export function TapIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V11" />
      <path d="M12 11V8.5a1.5 1.5 0 0 1 3 0V12" />
      <path d="M15 11.5a1.5 1.5 0 0 1 3 0V15a5 5 0 0 1-5 5h-1.5a4 4 0 0 1-3.2-1.6L6 15.5c-.7-1 .3-2.2 1.4-1.8L9 14.3" />
    </svg>
  );
}

/** Rewind / reversible. */
export function RewindIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M4 8V4M4 8h4" />
      <path d="M4 8a8 8 0 1 1-1.6 6" />
    </svg>
  );
}
