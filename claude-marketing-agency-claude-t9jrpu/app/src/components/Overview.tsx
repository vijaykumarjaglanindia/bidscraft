import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { api } from "../api";
import type { Action, Client, ReportSummary, Schedule } from "../types";
import { formatDate } from "../lib/format";
import type { FeatureKey } from "./features";
import { Card, SectionHead } from "./ui";
import styles from "./Overview.module.css";

function pendingCount(actions: Action[]): number {
  return actions.filter((a) => String(a.status).toLowerCase() === "pending")
    .length;
}

// Best-effort read of a few well-known context fields. The context is `unknown`
// so every access is defensive — unknown shapes simply produce fewer chips.
function contextFacts(context: unknown): { label: string; value: string }[] {
  if (!context || typeof context !== "object" || Array.isArray(context)) {
    return [];
  }
  const c = context as Record<string, unknown>;
  const facts: { label: string; value: string }[] = [];
  if (typeof c.business === "string" && c.business.trim()) {
    facts.push({ label: "Business", value: c.business.trim() });
  }
  const arrayLen = (v: unknown): number | null =>
    Array.isArray(v) ? v.length : null;
  const products = arrayLen(c.products);
  if (products !== null) facts.push({ label: "Products", value: String(products) });
  const conversions = arrayLen(c.conversions);
  if (conversions !== null)
    facts.push({ label: "Conversions", value: String(conversions) });
  const competitors = arrayLen(c.competitors);
  if (competitors !== null)
    facts.push({ label: "Competitors", value: String(competitors) });
  return facts;
}

export function Overview({
  client,
  reports,
  actions,
  schedules,
  onNavigate,
}: {
  client: Client;
  reports: ReportSummary[];
  actions: Action[];
  schedules: Schedule[];
  onNavigate: (key: FeatureKey) => void;
}) {
  // Connections aren't part of the shared client load, so fetch a count here
  // with the existing api method (no new endpoint). Track loading vs. failed
  // explicitly so a broken fetch doesn't render identically to "still loading".
  const [connCount, setConnCount] = useState<number | null>(null);
  const [connState, setConnState] = useState<"loading" | "ok" | "error">(
    "loading",
  );

  useEffect(() => {
    let alive = true;
    setConnCount(null);
    setConnState("loading");
    api
      .connections(client.id)
      .then((c) => {
        if (alive) {
          setConnCount(c.length);
          setConnState("ok");
        }
      })
      .catch(() => {
        if (alive) setConnState("error");
      });
    return () => {
      alive = false;
    };
  }, [client.id]);

  const pending = pendingCount(actions);
  const enabledSchedules = schedules.filter((s) => s.enabled).length;
  const latestReport = reports[0] ?? null;
  const facts = contextFacts(client.context);

  const tiles: {
    key: FeatureKey;
    label: string;
    value: ReactNode;
    sub: string;
    accent?: boolean;
  }[] = [
    {
      key: "reports",
      label: "Reports",
      value: reports.length,
      sub: latestReport
        ? `latest ${formatDate(latestReport.createdAt)}`
        : "none yet",
    },
    {
      key: "actions",
      label: "Pending actions",
      value: pending,
      sub: `${actions.length} in queue`,
      accent: pending > 0,
    },
    {
      key: "connections",
      label: "Connections",
      value:
        connState === "loading" ? "…" : connState === "error" ? "!" : connCount,
      sub:
        connState === "error"
          ? "couldn't load — tap to retry"
          : "linked accounts",
    },
    {
      key: "schedules",
      label: "Enabled schedules",
      value: enabledSchedules,
      sub: `${schedules.length} total`,
    },
  ];

  return (
    <div>
      <Card>
        <SectionHead
          eyebrow="Snapshot"
          title="Overview"
          hint="Key metrics for this client, derived from live data."
          right={
            <span
              className={`pill ${client.configured ? "executed" : "pending"}`}
            >
              {client.configured ? "Configured" : "Paused"}
            </span>
          }
        />

        <div className={styles.tiles}>
          {tiles.map((t) => (
            <button
              key={t.key}
              type="button"
              className={`${styles.tile} ${t.accent ? styles.tileAccent : ""}`}
              onClick={() => onNavigate(t.key)}
            >
              <span className={styles.tileLabel}>{t.label}</span>
              <span className={styles.tileValue}>{t.value}</span>
              <span className={styles.tileSub}>{t.sub}</span>
            </button>
          ))}
        </div>
      </Card>

      <div className={styles.split}>
        <Card>
          <SectionHead eyebrow="Context" title="Client at a glance" />
          <dl className={styles.facts}>
            <div className={styles.fact}>
              <dt className={styles.factLabel}>Website</dt>
              <dd className={styles.factValue}>
                <a href={client.website} target="_blank" rel="noreferrer">
                  {client.website}
                </a>
              </dd>
            </div>
            <div className={styles.fact}>
              <dt className={styles.factLabel}>Status</dt>
              <dd className={styles.factValue}>
                {client.configured
                  ? "Configured — roles may run on schedule"
                  : "Paused — roles run on demand only"}
              </dd>
            </div>
            <div className={styles.fact}>
              <dt className={styles.factLabel}>Client ID</dt>
              <dd className={`${styles.factValue} mono`}>#{client.id}</dd>
            </div>
            <div className={styles.fact}>
              <dt className={styles.factLabel}>Added</dt>
              <dd className={`${styles.factValue} mono`}>
                {formatDate(client.createdAt)}
              </dd>
            </div>
            {facts.map((f) => (
              <div className={styles.fact} key={f.label}>
                <dt className={styles.factLabel}>{f.label}</dt>
                <dd className={styles.factValue}>{f.value}</dd>
              </div>
            ))}
          </dl>
        </Card>

        <Card>
          <SectionHead
            eyebrow="Jump in"
            title="Quick actions"
            hint="Common next steps for this client."
          />
          <div className={styles.quick}>
            <button
              type="button"
              className="primary"
              onClick={() => onNavigate("run")}
            >
              Run a role →
            </button>
            <button type="button" onClick={() => onNavigate("actions")}>
              Review action queue
              {pending > 0 ? ` (${pending})` : ""}
            </button>
            <button type="button" onClick={() => onNavigate("chat")}>
              Open chat
            </button>
            <button type="button" onClick={() => onNavigate("reports")}>
              Browse reports
            </button>
          </div>
        </Card>
      </div>
    </div>
  );
}
