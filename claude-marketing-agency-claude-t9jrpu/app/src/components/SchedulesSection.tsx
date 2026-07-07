import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { api, ApiError } from "../api";
import type { Role, Schedule } from "../types";
import { formatDate } from "../lib/format";
import { Card, Field, Notice, SectionHead, Spinner } from "./ui";
import styles from "./panel.module.css";

function roleTitle(roles: Role[], key: string): string {
  return roles.find((r) => r.key === key)?.title ?? key;
}

export function SchedulesSection({
  clientId,
  roles,
  schedules,
  onChanged,
}: {
  clientId: number;
  roles: Role[];
  schedules: Schedule[];
  onChanged: () => Promise<void> | void;
}) {
  const [role, setRole] = useState<string>(roles[0]?.key ?? "");
  const [cron, setCron] = useState<string>(roles[0]?.defaultCron ?? "");
  const [enabled, setEnabled] = useState(true);
  const [adding, setAdding] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [notice, setNotice] = useState<
    { kind: "error" | "success" | "info"; text: string } | null
  >(null);

  // Local edit buffer for each schedule's cron field.
  const [cronEdits, setCronEdits] = useState<Record<number, string>>({});

  // Keep the "add" cron default in sync with the chosen role.
  useEffect(() => {
    const r = roles.find((x) => x.key === role);
    setCron(r?.defaultCron ?? "");
  }, [role, roles]);

  async function add(e: FormEvent) {
    e.preventDefault();
    if (!role) return;
    setAdding(true);
    setNotice(null);
    try {
      await api.createSchedule(clientId, {
        role,
        cron: cron.trim() || undefined,
        enabled,
      });
      setNotice({ kind: "success", text: `Schedule added for ${roleTitle(roles, role)}.` });
      await onChanged();
    } catch (err) {
      setNotice({
        kind: "error",
        text: err instanceof ApiError ? err.message : String(err),
      });
    } finally {
      setAdding(false);
    }
  }

  async function toggle(s: Schedule) {
    setBusyId(s.id);
    setNotice(null);
    try {
      await api.updateSchedule(s.id, { enabled: !s.enabled });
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

  async function saveCron(s: Schedule) {
    const next = (cronEdits[s.id] ?? s.cron).trim();
    if (!next || next === s.cron) return;
    setBusyId(s.id);
    setNotice(null);
    try {
      await api.updateSchedule(s.id, { cron: next });
      setNotice({ kind: "success", text: `Schedule #${s.id} cron updated.` });
      setCronEdits((m) => {
        const copy = { ...m };
        delete copy[s.id];
        return copy;
      });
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

  return (
    <Card>
      <SectionHead
        eyebrow="Automation"
        title="Schedules"
        hint="Automated runs (cron, UTC). Toggle on/off or edit the expression."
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
              <th>Role</th>
              <th style={{ width: 190 }}>Cron (UTC)</th>
              <th style={{ width: 90 }}>Enabled</th>
              <th style={{ width: 160 }}>Last run</th>
            </tr>
          </thead>
          <tbody>
            {schedules.length === 0 ? (
              <tr>
                <td colSpan={5}>
                  <div className={styles.emptyRow}>
                    No schedules — add one below to automate a role.
                  </div>
                </td>
              </tr>
            ) : (
              schedules.map((s) => {
                const busy = busyId === s.id;
                const edited = cronEdits[s.id];
                const value = edited ?? s.cron;
                const dirty = edited !== undefined && edited.trim() !== s.cron;
                return (
                  <tr key={s.id}>
                    <td className="mono tnum">#{s.id}</td>
                    <td className="mono">{roleTitle(roles, s.role)}</td>
                    <td>
                      <div style={{ display: "flex", gap: 6 }}>
                        <input
                          className={styles.cronInput}
                          value={value}
                          aria-label={`Cron for schedule ${s.id}`}
                          spellCheck={false}
                          disabled={busy}
                          onChange={(e) =>
                            setCronEdits((m) => ({ ...m, [s.id]: e.target.value }))
                          }
                          onKeyDown={(e) => {
                            if (e.key === "Enter") void saveCron(s);
                          }}
                        />
                        {dirty ? (
                          <button
                            type="button"
                            className="sm primary"
                            disabled={busy}
                            onClick={() => void saveCron(s)}
                          >
                            Save
                          </button>
                        ) : null}
                      </div>
                    </td>
                    <td>
                      <label className={styles.row} style={{ gap: 6 }}>
                        <input
                          type="checkbox"
                          checked={s.enabled}
                          disabled={busy}
                          onChange={() => void toggle(s)}
                          style={{ width: "auto" }}
                          aria-label={`Enable schedule ${s.id}`}
                        />
                        <span className="mono" style={{ fontSize: 12 }}>
                          {s.enabled ? "on" : "off"}
                        </span>
                      </label>
                    </td>
                    <td className="mono tnum faint">
                      {formatDate(s.lastRunAt)}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <form className={styles.scheduleAdd} onSubmit={add}>
        <Field label="Role" htmlFor="sched-role">
          <select
            id="sched-role"
            className={styles.selectInline}
            value={role}
            onChange={(e) => setRole(e.target.value)}
            disabled={adding}
          >
            {roles.map((r) => (
              <option key={r.key} value={r.key}>
                {r.title}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Cron (UTC)" htmlFor="sched-cron">
          <input
            id="sched-cron"
            className={styles.cronInput}
            value={cron}
            spellCheck={false}
            placeholder="0 4 * * 1"
            onChange={(e) => setCron(e.target.value)}
            disabled={adding}
          />
        </Field>
        <label className={styles.row} style={{ gap: 6, paddingBottom: 8 }}>
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => setEnabled(e.target.checked)}
            disabled={adding}
            style={{ width: "auto" }}
          />
          <span style={{ fontSize: 13 }}>enabled</span>
        </label>
        <button type="submit" disabled={adding || !role}>
          {adding ? <Spinner /> : null}
          {adding ? "Adding…" : "Add schedule"}
        </button>
      </form>
    </Card>
  );
}
