import type { Action, ReportSummary } from "../types";
import { formatDate } from "../lib/format";
import { Card, SectionHead } from "./ui";
import { ReportView } from "./ReportView";
import styles from "./panel.module.css";

export function ReportsSection({
  reports,
  actions,
  approverName,
  onActionChanged,
  openReportId,
  onOpen,
  onClose,
}: {
  reports: ReportSummary[];
  actions: Action[];
  approverName: string;
  onActionChanged: () => Promise<void> | void;
  openReportId: number | null;
  onOpen: (id: number) => void;
  onClose: () => void;
}) {
  return (
    <Card>
      <SectionHead
        eyebrow="Intelligence"
        title="Reports"
        hint="Most recent first · click View to open."
      />
      <div className={styles.tableWrap}>
        <table>
          <thead>
            <tr>
              <th style={{ width: 60 }}>ID</th>
              <th style={{ width: 160 }}>Date</th>
              <th>Role</th>
              <th style={{ width: 80 }} />
            </tr>
          </thead>
          <tbody>
            {reports.length === 0 ? (
              <tr>
                <td colSpan={4}>
                  <div className={styles.emptyRow}>
                    No reports yet — run a role to generate one.
                  </div>
                </td>
              </tr>
            ) : (
              reports.map((r) => (
                <tr key={r.id}>
                  <td className="mono tnum">#{r.id}</td>
                  <td className="mono tnum">{formatDate(r.createdAt)}</td>
                  <td className="mono">{r.role}</td>
                  <td>
                    <button
                      type="button"
                      className="sm"
                      onClick={() => onOpen(r.id)}
                      aria-expanded={openReportId === r.id}
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {openReportId !== null ? (
        <ReportView
          reportId={openReportId}
          actions={actions}
          approverName={approverName}
          onActionChanged={onActionChanged}
          onClose={onClose}
        />
      ) : null}
    </Card>
  );
}
