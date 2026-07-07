import type { Theme } from "../lib/useTheme";

const LABEL: Record<Theme, string> = {
  system: "◐ Auto",
  light: "☀ Light",
  dark: "☾ Dark",
};

// Cycles system → light → dark. The current mode is shown so the control is
// self-describing and keyboard-accessible.
export function ThemeToggle({
  theme,
  onCycle,
}: {
  theme: Theme;
  onCycle: () => void;
}) {
  return (
    <button
      type="button"
      className="ghost sm"
      onClick={onCycle}
      title="Toggle theme (auto → light → dark)"
      aria-label={`Theme: ${theme}. Click to change.`}
    >
      {LABEL[theme]}
    </button>
  );
}
