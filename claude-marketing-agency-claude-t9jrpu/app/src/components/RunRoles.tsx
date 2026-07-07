import { useState } from "react";
import { api, ApiError } from "../api";
import type { Role } from "../types";
import { Card, Notice, SectionHead, Spinner } from "./ui";
import styles from "./panel.module.css";

function roleTooltip(r: Role): string {
  if (r.needsAdData) return "Data-driven — uses uploaded CSV datasets";
  if (r.web) return "Uses live web research";
  return "Synthesis role — no external data needed";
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

  async function run(role: Role) {
    setRunning(role.key);
    setStatus({
      kind: "info",
      text: `Running “${role.title}”… a full role run can take a few minutes.`,
    });
    try {
      const res = await api.runRole(clientId, role.key);
      setStatus({
        kind: "success",
        text: `Done — report #${res.reportId}, ${res.actionsQueued} action${
          res.actionsQueued === 1 ? "" : "s"
        } queued.`,
      });
      onRan(res.reportId);
    } catch (err) {
      setStatus({
        kind: "error",
        text: `Failed: ${err instanceof ApiError ? err.message : String(err)}`,
      });
    } finally {
      setRunning(null);
    }
  }

  const busy = running !== null;

  return (
    <Card>
      <SectionHead
        title="Run a role"
        hint={
          disabled
            ? "This client is paused — you can still run roles on demand."
            : "Runs the role now against this client's context and data."
        }
      />
      <div className={styles.roleBtns}>
        {roles.map((r) => (
          <button
            key={r.key}
            type="button"
            className={styles.roleBtn}
            title={roleTooltip(r)}
            onClick={() => run(r)}
            disabled={busy}
            aria-busy={running === r.key}
          >
            {running === r.key ? <Spinner /> : null}
            {r.title}
            <span className={styles.roleTag}>
              {r.needsAdData ? "data" : r.web ? "web" : "synth"}
            </span>
          </button>
        ))}
      </div>
      {status ? (
        <div style={{ marginTop: 12 }}>
          <Notice kind={status.kind}>{status.text}</Notice>
        </div>
      ) : null}
    </Card>
  );
}
