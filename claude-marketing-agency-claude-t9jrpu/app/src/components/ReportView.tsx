import { useEffect, useState } from "react";
import { api, ApiError } from "../api";
import type { Report } from "../types";
import { formatDate, usageSummary } from "../lib/format";
import { renderMarkdown } from "../lib/markdown";
import { Notice } from "./ui";
import styles from "./ReportView.module.css";

// Fetches and renders a single report. Content is rendered as React elements
// via the safe markdown renderer — never as raw HTML.
export function ReportView({
  reportId,
  onClose,
}: {
  reportId: number;
  onClose: () => void;
}) {
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [raw, setRaw] = useState(false);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(null);
    setReport(null);
    api
      .report(reportId)
      .then((r) => {
        if (alive) setReport(r);
      })
      .catch((err) => {
        if (alive)
          setError(err instanceof ApiError ? err.message : String(err));
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [reportId]);

  const usage = report ? usageSummary(report.usage) : null;

  return (
    <div className={styles.panel}>
      <div className={styles.bar}>
        <div className={styles.meta}>
          <span className={styles.reportId}>Report #{reportId}</span>
          {report ? (
            <>
              <span className={styles.reportRole}>{report.role}</span>
              <span className={styles.reportDate}>
                {formatDate(report.createdAt)}
              </span>
              {usage ? (
                <span className={styles.usage}>tokens: {usage}</span>
              ) : null}
            </>
          ) : null}
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          {report ? (
            <button
              type="button"
              className="ghost sm"
              onClick={() => setRaw((v) => !v)}
            >
              {raw ? "Rendered" : "Raw"}
            </button>
          ) : null}
          <button type="button" className="ghost sm" onClick={onClose}>
            Close
          </button>
        </div>
      </div>

      {loading ? (
        <div className={styles.loading}>Loading report…</div>
      ) : error ? (
        <div style={{ padding: 14 }}>
          <Notice kind="error">{error}</Notice>
        </div>
      ) : report ? (
        <div className={styles.body}>
          {raw ? (
            <div className={styles.raw}>{report.content}</div>
          ) : (
            renderMarkdown(report.content)
          )}
        </div>
      ) : null}
    </div>
  );
}
