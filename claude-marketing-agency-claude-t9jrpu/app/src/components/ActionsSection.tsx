import { useState } from "react";
import { api, ApiError } from "../api";
import type { Action } from "../types";
import { jsonPreview } from "../lib/format";
import { Card, Notice, SectionHead } from "./ui";
import styles from "./panel.module.css";

function riskClass(risk: string): string {
  const r = risk.toLowerCase();
  if (r === "high") return styles.riskHigh;
  if (r === "medium" || r === "med") return styles.riskMedium;
  return styles.riskLow;
}

export function ActionsSection({
  actions,
  approverName,
  onChanged,
}: {
  actions: Action[];
  // Recorded as the approver when an action is approved.
  approverName: string;
  // Called after a mutation so the parent can reload the queue.
  onChanged: () => Promise<void> | void;
}) {
  const [busyId, setBusyId] = useState<number | null>(null);
  const [notice, setNotice] = useState<
    { kind: "error" | "success" | "info"; text: string } | null
  >(null);

  async function withBusy(id: number, fn: () => Promise<void>) {
    setBusyId(id);
    setNotice(null);
    try {
      await fn();
    } catch (err) {
      setNotice({
        kind: "error",
        text: err instanceof ApiError ? err.message : String(err),
      });
    } finally {
      setBusyId(null);
    }
  }

  function approve(a: Action) {
    void withBusy(a.id, async () => {
      await api.approveAction(a.id, approverName);
      setNotice({
        kind: "success",
        text: `Action #${a.id} approved by ${approverName}.`,
      });
      await onChanged();
    });
  }

  function reject(a: Action) {
    void withBusy(a.id, async () => {
      await api.rejectAction(a.id);
      setNotice({ kind: "info", text: `Action #${a.id} rejected.` });
      await onChanged();
    });
  }

  function execute(a: Action) {
    void withBusy(a.id, async () => {
      try {
        await api.executeAction(a.id);
        await onChanged();
      } catch (err) {
        // The execute endpoint currently returns 501 — surface it gracefully
        // rather than treating it as a hard error.
        setNotice({
          kind: "info",
          text: err instanceof ApiError ? err.message : String(err),
        });
      }
    });
  }

  return (
    <Card>
      <SectionHead
        eyebrow="Human-in-the-loop"
        title="Action queue"
        hint="Approve or reject pending proposals before anything ships."
      />
      {notice ? (
        <div style={{ marginBottom: 12 }}>
          <Notice kind={notice.kind}>{notice.text}</Notice>
        </div>
      ) : null}
      <div className={styles.tableWrap}>
        <table>
          <thead>
            <tr>
              <th style={{ width: 48 }}>ID</th>
              <th>Action</th>
              <th style={{ width: 110 }}>Channel</th>
              <th>Params</th>
              <th style={{ width: 70 }}>Risk</th>
              <th style={{ width: 100 }}>Status</th>
              <th style={{ width: 160 }} />
            </tr>
          </thead>
          <tbody>
            {actions.length === 0 ? (
              <tr>
                <td colSpan={7}>
                  <div className={styles.emptyRow}>
                    No queued actions. Roles that propose changes will add them
                    here.
                  </div>
                </td>
              </tr>
            ) : (
              actions.map((a) => {
                const busy = busyId === a.id;
                const status = String(a.status).toLowerCase();
                return (
                  <tr key={a.id}>
                    <td className="mono tnum">#{a.id}</td>
                    <td className="mono">{a.action}</td>
                    <td>
                      <span className={styles.channelBadge}>{a.channel}</span>
                    </td>
                    <td className={styles.paramsCell}>
                      <span className="code-preview">
                        {jsonPreview(a.params)}
                      </span>
                    </td>
                    <td>
                      <span className={`${styles.risk} ${riskClass(a.risk)}`}>
                        {a.risk}
                      </span>
                    </td>
                    <td>
                      <span className={`pill ${status}`}>{a.status}</span>
                    </td>
                    <td>
                      {status === "pending" ? (
                        <div className={styles.inlineActions}>
                          <button
                            type="button"
                            className="sm primary"
                            disabled={busy}
                            onClick={() => approve(a)}
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            className="sm danger"
                            disabled={busy}
                            onClick={() => reject(a)}
                          >
                            Reject
                          </button>
                        </div>
                      ) : status === "approved" ? (
                        <div className={styles.inlineActions}>
                          <button
                            type="button"
                            className="sm"
                            disabled={busy}
                            onClick={() => execute(a)}
                            title="Attempt execution (ad-platform writes not yet connected)"
                          >
                            Execute
                          </button>
                          <button
                            type="button"
                            className="sm danger"
                            disabled={busy}
                            onClick={() => reject(a)}
                          >
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span className="faint mono" style={{ fontSize: 12 }}>
                          {a.approvedBy ? `by ${a.approvedBy}` : "—"}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
