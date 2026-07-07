import { useCallback, useEffect, useState } from "react";
import { api, ApiError } from "../api";
import type { Action, Client, ReportSummary, Role, Schedule } from "../types";
import { Notice } from "./ui";
import { RunRoles } from "./RunRoles";
import { UploadDataset } from "./UploadDataset";
import { ReportsSection } from "./ReportsSection";
import { ActionsSection } from "./ActionsSection";
import { SchedulesSection } from "./SchedulesSection";
import { ConnectionsSection } from "./ConnectionsSection";
import { ChatSection } from "./ChatSection";
import { EditClient } from "./EditClient";
import styles from "./panel.module.css";

export function ClientPanel({
  client,
  roles,
  onClientUpdated,
}: {
  client: Client;
  roles: Role[];
  onClientUpdated: (client: Client) => void;
}) {
  const [reports, setReports] = useState<ReportSummary[]>([]);
  const [actions, setActions] = useState<Action[]>([]);
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [openReportId, setOpenReportId] = useState<number | null>(null);

  const clientId = client.id;

  const reloadReports = useCallback(async () => {
    setReports(await api.reports(clientId));
  }, [clientId]);
  const reloadActions = useCallback(async () => {
    setActions(await api.actions(clientId));
  }, [clientId]);
  const reloadSchedules = useCallback(async () => {
    setSchedules(await api.schedules(clientId));
  }, [clientId]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [r, a, s] = await Promise.all([
        api.reports(clientId),
        api.actions(clientId),
        api.schedules(clientId),
      ]);
      setReports(r);
      setActions(a);
      setSchedules(s);
    } catch (err) {
      setLoadError(err instanceof ApiError ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, [clientId]);

  // Reset view + reload whenever the selected client changes.
  useEffect(() => {
    setOpenReportId(null);
    void loadAll();
  }, [loadAll]);

  const handleRan = useCallback(
    (reportId: number) => {
      setOpenReportId(reportId);
      void reloadReports();
      void reloadActions();
    },
    [reloadReports, reloadActions],
  );

  return (
    <div>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>{client.name}</h1>
          <div className={styles.site}>
            <a href={client.website} target="_blank" rel="noreferrer">
              {client.website}
            </a>
          </div>
          <div className={styles.headMeta}>
            <span
              className={`${styles.badge} ${
                client.configured ? styles.badgeLive : styles.badgePaused
              }`}
            >
              {client.configured ? "● configured" : "⏸ paused"}
            </span>
            <span className="mono faint" style={{ fontSize: 11 }}>
              client #{client.id}
            </span>
          </div>
        </div>
      </div>

      {loadError ? (
        <div style={{ marginBottom: 16 }}>
          <Notice kind="error">
            Could not load client data: {loadError}{" "}
            <button
              type="button"
              className="sm ghost"
              onClick={() => void loadAll()}
              style={{ marginLeft: 8 }}
            >
              Retry
            </button>
          </Notice>
        </div>
      ) : null}

      <ChatSection clientId={clientId} clientName={client.name} />

      <RunRoles
        clientId={clientId}
        roles={roles}
        disabled={!client.configured}
        onRan={handleRan}
      />

      <UploadDataset clientId={clientId} />

      <ActionsSection actions={actions} onChanged={reloadActions} />

      <ConnectionsSection clientId={clientId} />

      <ReportsSection
        reports={reports}
        openReportId={openReportId}
        onOpen={setOpenReportId}
        onClose={() => setOpenReportId(null)}
      />

      <SchedulesSection
        clientId={clientId}
        roles={roles}
        schedules={schedules}
        onChanged={reloadSchedules}
      />

      <EditClient client={client} onUpdated={onClientUpdated} />

      {loading ? (
        <div className="faint mono" style={{ fontSize: 12, marginTop: 8 }}>
          Loading client data…
        </div>
      ) : null}
    </div>
  );
}
