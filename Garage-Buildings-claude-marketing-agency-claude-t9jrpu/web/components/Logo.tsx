/**
 * Inline SVG logo — a stylised flight-deck attitude indicator / autopilot mark.
 * No external asset request.
 */
export default function Logo({ size = 26 }: { size?: number }) {
  return (
    <span
      style={{ display: "inline-flex", alignItems: "center", gap: "0.55rem" }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        role="img"
        aria-label="Marketing Autopilot logo"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <circle
          cx="16"
          cy="16"
          r="14"
          stroke="var(--accent-fill)"
          strokeWidth="2"
        />
        <path
          d="M4 16h6l3-6 4 12 3-6h8"
          stroke="var(--accent-fill)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span
        style={{
          fontWeight: 800,
          letterSpacing: "-0.02em",
          fontSize: "1.02rem",
          color: "var(--ink)",
        }}
      >
        Marketing&nbsp;Autopilot
      </span>
    </span>
  );
}
