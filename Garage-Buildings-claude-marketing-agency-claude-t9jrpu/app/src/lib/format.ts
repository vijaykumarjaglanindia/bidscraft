// Small presentation helpers. All pure, no DOM.

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ` +
    `${pad(d.getHours())}:${pad(d.getMinutes())}`
  );
}

// Compact JSON preview for a table cell (safe: returns a plain string that is
// rendered as a JSX text node by the caller — never injected as HTML).
export function jsonPreview(value: unknown, max = 90): string {
  let s: string;
  try {
    s = typeof value === "string" ? value : JSON.stringify(value);
  } catch {
    s = String(value);
  }
  if (s == null) return "";
  return s.length > max ? s.slice(0, max) + "…" : s;
}

export function prettyJson(value: unknown): string {
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

// Extract a token count / usage summary if the shape is recognizable.
export function usageSummary(usage: unknown): string | null {
  if (!usage || typeof usage !== "object") return null;
  const u = usage as Record<string, unknown>;
  const inTok =
    (u.input_tokens as number | undefined) ??
    (u.inputTokens as number | undefined) ??
    (u.prompt_tokens as number | undefined);
  const outTok =
    (u.output_tokens as number | undefined) ??
    (u.outputTokens as number | undefined) ??
    (u.completion_tokens as number | undefined);
  const parts: string[] = [];
  if (typeof inTok === "number") parts.push(`${inTok.toLocaleString()} in`);
  if (typeof outTok === "number") parts.push(`${outTok.toLocaleString()} out`);
  return parts.length ? parts.join(" · ") : null;
}
