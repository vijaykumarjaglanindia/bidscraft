import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { api, ApiError, AbortedError } from "../api";
import type { Role } from "../types";
import { Card, Notice, SectionHead, Spinner } from "./ui";
import styles from "./panel.module.css";

// One-line description for a role card. Prefers a known-role blurb, then falls
// back to a capability-based sentence derived from the role flags.
function roleDescription(r: Role): string {
  const k = r.key.toLowerCase();
  const KNOWN: [RegExp, string][] = [
    [/media.?buy/, "Audits paid accounts for waste, pacing, and quick wins."],
    [/search.?term/, "Mines search terms for negatives and exact-match promotions."],
    [/pmax|performance.?max/, "Reviews Performance Max asset groups and budgets."],
    [/seo/, "Technical + on-page SEO audit prioritised by impact."],
    [/blog|content.?writ/, "Drafts an SEO-structured, on-brand blog post."],
    [/competitor/, "Live intel on rivals' offers, ads, and positioning."],
    [/creative.?analysis/, "Finds winning creative, fatigue, and what to refresh."],
    [/ad.?creative|copy/, "Writes ready-to-ship, claim-grounded ad copy."],
    [/early.?warning|anomaly/, "Fast daily scan for issues that need a human today."],
    [/backlink|link/, "Prospects reachable, relevant link opportunities."],
    [/ai.?visib/, "Checks brand visibility across AI answer engines."],
    [/account.?manager|summary|digest/, "Plain-English weekly executive summary."],
  ];
  for (const [re, desc] of KNOWN) if (re.test(k)) return desc;
  if (r.needsAdData) return "Data-driven — analyses your uploaded CSV datasets.";
  if (r.web) return "Uses live web research to produce its report.";
  return "Synthesis role — works from this client's context.";
}

function roleTooltip(r: Role): string {
  if (r.needsAdData) return "Data-driven — uses uploaded CSV datasets";
  if (r.web) return "Uses live web research";
  return "Synthesis role — no external data needed";
}

// Inline SVG icon chosen by role capability. No external assets.
function RoleIcon({ role }: { role: Role }): ReactNode {
  const common = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.7,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  if (role.needsAdData) {
    // bar chart — data role
    return (
      <svg {...common}>
        <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
      </svg>
    );
  }
  if (role.web) {
    // globe — web research role
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3c2.5 2.5 2.5 15 0 18M12 3c-2.5 2.5-2.5 15 0 18" />
      </svg>
    );
  }
  // spark — synthesis role
  return (
    <svg {...common}>
      <path d="M12 3v5M12 16v5M3 12h5M16 12h5M6 6l3 3M15 15l3 3M18 6l-3 3M9 15l-3 3" />
    </svg>
  );
}

export function RunRoles({
  clientId,
  roles,
  disabled,
  onRan,
}: {
  clientId: number;
  roles: Role[];
  disabled: boolean;
  // Fired on a successful run so the parent can refresh + open the report.
  onRan: (reportId: number) => void;
}) {
  const [running, setRunning] = useState<string | null>(null);
  const [status, setStatus] = useState<
    { kind: "info" | "success" | "error"; text: string } | null
  >(null);
  // Real-time run state: the phase label and the report text as it streams in.
  const [phase, setPhase] = useState<string>("");
  const [live, setLive] = useState<string>("");
  const [liveRole, setLiveRole] = useState<string>("");
  const liveRef = useRef<HTMLPreElement>(null);
  // Controls the in-flight run so the user can cancel and so we abort on unmount
  // (no setState-after-unmount, no tokens billed for a run nobody will read).
  const abortRef = useRef<AbortController | null>(null);
  const mounted = useRef(true);

  // Keep the live console pinned to the newest text as it grows.
  useEffect(() => {
    if (liveRef.current) liveRef.current.scrollTop = liveRef.current.scrollHeight;
  }, [live]);

  // Abort any in-flight run when this view unmounts (e.g. client switch / tab).
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      abortRef.current?.abort();
    };
  }, []);

  function cancel() {
    abortRef.current?.abort();
  }

  async function run(role: Role) {
    const ac = new AbortController();
    abortRef.current = ac;
    setRunning(role.key);
    setLiveRole(role.title);
    setLive("");
    setPhase("Starting…");
    setStatus({ kind: "info", text: `Running “${role.title}” live…` });
    try {
      const res = await api.runStream(clientId, role.key, {
        onStatus: (label) => setPhase(label),
        onDelta: (_t, full) => setLive(full),
        signal: ac.signal,
      });
      if (!mounted.current) return;
      setPhase("Complete");
      setStatus({
        kind: "success",
        text: `Done — report #${res.reportId}, ${res.actionsQueued} action${
          res.actionsQueued === 1 ? "" : "s"
        } queued.`,
      });
      onRan(res.reportId);
    } catch (err) {
      if (!mounted.current) return;
      if (err instanceof AbortedError) {
        setPhase("Cancelled");
        setStatus({ kind: "info", text: "Run cancelled." });
        return;
      }
      setPhase("Failed");
      setStatus({
        kind: "error",
        text: `Failed: ${err instanceof ApiError ? err.message : String(err)}`,
      });
    } finally {
      if (abortRef.current === ac) abortRef.current = null;
      if (mounted.current) setRunning(null);
    }
  }

  const busy = running !== null;

  return (
    <Card>
      <SectionHead
        eyebrow="Operations"
        title="Run a role"
        hint={
          disabled
            ? "This client is paused — you can still run roles on demand."
            : "Runs the role now against this client's context and data."
        }
      />
      <div className={styles.roleGrid}>
        {roles.map((r) => {
          const isRunning = running === r.key;
          return (
            <button
              key={r.key}
              type="button"
              className={`${styles.roleCard} ${
                isRunning ? styles.roleCardRunning : ""
              }`}
              title={roleTooltip(r)}
              onClick={() => run(r)}
              disabled={busy}
              aria-busy={isRunning}
            >
              <div className={styles.roleCardTop}>
                <span className={styles.roleCardIcon}>
                  <RoleIcon role={r} />
                </span>
                <span className={styles.roleCardTag}>
                  {r.needsAdData ? "data" : r.web ? "web" : "synth"}
                </span>
              </div>
              <div className={styles.roleCardTitle}>{r.title}</div>
              <div className={styles.roleCardDesc}>{roleDescription(r)}</div>
              <div className={styles.roleCardFoot}>
                {isRunning ? (
                  <>
                    <Spinner />
                    <span className={styles.roleRunLabel}>Running…</span>
                  </>
                ) : (
                  <span className={styles.roleRunLabel}>Run role →</span>
                )}
              </div>
            </button>
          );
        })}
      </div>
      {status ? (
        <div style={{ marginTop: 14 }}>
          <Notice kind={status.kind}>{status.text}</Notice>
        </div>
      ) : null}

      {busy || live ? (
        <div
          style={{
            marginTop: 14,
            border: "1px solid var(--line)",
            borderRadius: "var(--r, 10px)",
            background: "var(--surface-2)",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: "10px 14px",
              borderBottom: "1px solid var(--line)",
              fontFamily: "var(--font-mono)",
              fontSize: 12,
              letterSpacing: "0.02em",
              textTransform: "uppercase",
              color: "var(--ink-soft)",
            }}
          >
            {busy ? <Spinner /> : null}
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: 999,
                background: busy ? "var(--accent-fill)" : "var(--good)",
                boxShadow: busy ? "0 0 0 4px var(--accent-tint)" : "none",
                display: "inline-block",
              }}
              aria-hidden="true"
            />
            <span>Live analysis{liveRole ? ` · ${liveRole}` : ""}</span>
            {/* Announce concise phase changes (not the noisy full stream). */}
            <span
              style={{ marginLeft: "auto", color: "var(--ink-faint)" }}
              role="status"
              aria-live="polite"
            >
              {phase}
            </span>
            {busy ? (
              <button
                type="button"
                className="sm danger ghost"
                onClick={cancel}
                style={{ marginLeft: 4 }}
              >
                Stop
              </button>
            ) : null}
          </div>
          <pre
            ref={liveRef}
            aria-label="Live analysis output"
            style={{
              margin: 0,
              padding: "14px 16px",
              maxHeight: 380,
              overflowY: "auto",
              whiteSpace: "pre-wrap",
              wordBreak: "break-word",
              fontFamily: "var(--font-mono)",
              fontSize: 13,
              lineHeight: 1.6,
              color: "var(--ink)",
            }}
          >
            {live || (busy ? "Waiting for the model to start writing…" : "")}
            {busy ? <span className={styles.caret} aria-hidden="true" /> : null}
          </pre>
        </div>
      ) : null}
    </Card>
  );
}
