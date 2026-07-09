import { useEffect, useState } from "react";
import { api, ApiError } from "../api";
import type { Action, Report } from "../types";
import { formatDate, jsonPreview, usageSummary } from "../lib/format";
import { renderMarkdown } from "../lib/markdown";
import { Notice, Spinner } from "./ui";
import styles from "./ReportView.module.css";

function riskClass(risk: string): string {
  const r = risk.toLowerCase();
  if (r === "high") return styles.riskHigh;
  if (r === "medium" || r === "med") return styles.riskMedium;
  return styles.riskLow;
}

// The proposed actions a report generated, with an approve/reject decision on
// each. Kept inside the report so the reader can act on what they just read
// without hunting through the global action queue.
function DecisionPanel({
  actions,
  approverName,
  onChanged,
}: {
  actions: Action[];
  approverName: string;
  onChanged: () => Promise<void> | void;
}) {
  const [busyId, setBusyId] = useState<number | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [notice, setNotice] = useState<
    { kind: "error" | "success" | "info"; text: string } | null
  >(null);

  const pending = actions.filter(
    (a) => String(a.status).toLowerCase() === "pending",
  );

  async function approve(a: Action) {
    setBusyId(a.id);
    setNotice(null);
    try {
      await api.approveAction(a.id, approverName);
      await onChanged();
    } catch (err) {
      setNotice({
        kind: "error",
        text: err instanceof ApiError ? err.message : String(err),
      });
    } finally {
      setBusyId(null);
    }
  }

  async function reject(a: Action) {
    setBusyId(a.id);
    setNotice(null);
    try {
      await api.rejectAction(a.id);
      await onChanged();
    } catch (err) {
      setNotice({
        kind: "error",
        text: err instanceof ApiError ? err.message : String(err),
      });
    } finally {
      setBusyId(null);
    }
  }

  async function bulk(kind: "approve" | "reject") {
    if (!pending.length) return;
    setBulkBusy(true);
    setNotice(null);
    try {
      for (const a of pending) {
        if (kind === "approve") await api.approveAction(a.id, approverName);
        else await api.rejectAction(a.id);
      }
      await onChanged();
      setNotice({
        kind: kind === "approve" ? "success" : "info",
        text:
          kind === "approve"
            ? `Approved all ${pending.length} recommendation${pending.length === 1 ? "" : "s"}.`
            : `Rejected all ${pending.length} recommendation${pending.length === 1 ? "" : "s"}.`,
      });
    } catch (err) {
      setNotice({
        kind: "error",
        text: err instanceof ApiError ? err.message : String(err),
      });
    } finally {
      setBulkBusy(false);
    }
  }

  const busy = busyId !== null || bulkBusy;

  return (
    <div className={styles.decision}>
      <div className={styles.decisionHead}>
        <div className={styles.decisionTitleWrap}>
          <span className={styles.decisionTitle}>Recommended actions</span>
          <span className={styles.decisionSub}>
            {pending.length > 0 ? (
              <>
                {pending.length} awaiting your decision · approving as{" "}
                <strong>{approverName}</strong>
              </>
            ) : actions.length > 0 ? (
              "All recommendations from this report have been decided."
            ) : (
              "Nothing to approve — this report proposes no changes."
            )}
          </span>
        </div>
        {pending.length > 1 ? (
          <div className={styles.bulkRow}>
            <button
              type="button"
              className="sm primary"
              disabled={busy}
              onClick={() => bulk("approve")}
            >
              {bulkBusy ? <Spinner /> : null} Approve all ({pending.length})
            </button>
            <button
              type="button"
              className="sm danger"
              disabled={busy}
              onClick={() => bulk("reject")}
            >
              Reject all
            </button>
          </div>
        ) : null}
      </div>

      {notice ? (
        <div style={{ marginTop: 10 }}>
          <Notice kind={notice.kind}>{notice.text}</Notice>
        </div>
      ) : null}

      {actions.length === 0 ? (
        <div className={styles.decisionEmpty}>
          <span aria-hidden="true">✓</span>
          This is an analysis-only report. There is nothing to approve or
          reject.
        </div>
      ) : (
        <ul className={styles.actionList}>
          {actions.map((a) => {
            const status = String(a.status).toLowerCase();
            const decided = status !== "pending";
            const busyRow = busyId === a.id || bulkBusy;
            return (
              <li
                key={a.id}
                className={`${styles.actionCard} ${
                  decided ? styles.actionCardDecided : ""
                }`}
              >
                <div className={styles.actionMain}>
                  <div className={styles.actionTitleRow}>
                    <span className={styles.actionName}>{a.action}</span>
                    <span className={styles.channelBadge}>{a.channel}</span>
                    <span className={`${styles.risk} ${riskClass(a.risk)}`}>
                      {a.risk} risk
                    </span>
                  </div>
                  <p className={styles.actionParams}>{jsonPreview(a.params)}</p>
                </div>
                <div className={styles.actionSide}>
                  {status === "pending" ? (
                    <div className={styles.actionBtns}>
                      <button
                        type="button"
                        className="sm primary"
                        disabled={busyRow}
                        onClick={() => approve(a)}
                      >
                        ✓ Approve
                      </button>
                      <button
                        type="button"
                        className="sm danger"
                        disabled={busyRow}
                        onClick={() => reject(a)}
                      >
                        ✕ Reject
                      </button>
                    </div>
                  ) : status === "approved" ? (
                    <span className={`${styles.verdict} ${styles.verdictApproved}`}>
                      ✓ Approved
                      {a.approvedBy ? (
                        <span className={styles.verdictBy}>by {a.approvedBy}</span>
                      ) : null}
                    </span>
                  ) : status === "executed" ? (
                    <span className={`${styles.verdict} ${styles.verdictExecuted}`}>
                      ✓ Executed
                    </span>
                  ) : status === "rejected" ? (
                    <span className={`${styles.verdict} ${styles.verdictRejected}`}>
                      ✕ Rejected
                    </span>
                  ) : (
                    <span className={`${styles.verdict} ${styles.verdictRejected}`}>
                      {a.status}
                    </span>
                  )}
                  {status === "approved" ? (
                    <button
                      type="button"
                      className="sm danger ghost"
                      disabled={busyRow}
                      onClick={() => reject(a)}
                    >
                      Undo · reject
                    </button>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

// Fetches and renders a single report. Content is rendered as React elements
// via the safe markdown renderer — never as raw HTML.
export function ReportView({
  reportId,
  actions,
  approverName,
  onActionChanged,
  onClose,
}: {
  reportId: number;
  // Actions belonging to the current client; filtered to this report below.
  actions: Action[];
  // Recorded as the approver when a recommendation is approved.
  approverName: string;
  // Reload the action queue after an approve/reject.
  onActionChanged: () => Promise<void> | void;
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
  const reportActions = actions.filter((a) => a.reportId === reportId);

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
        <>
          <div className={styles.body}>
            {raw ? (
              <div className={styles.raw}>{report.content}</div>
            ) : (
              renderMarkdown(report.content)
            )}
          </div>
          <DecisionPanel
            actions={reportActions}
            approverName={approverName}
            onChanged={onActionChanged}
          />
        </>
      ) : null}
    </div>
  );
}
