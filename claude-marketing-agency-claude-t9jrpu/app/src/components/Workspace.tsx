import { useCallback, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { api, ApiError, AbortedError } from "../api";
import type { AuthUser } from "../api";
import type { Action, Client, ReportSummary, Role, Schedule } from "../types";
import type { Theme } from "../lib/useTheme";
import type { FeatureKey } from "./features";
import { featureByKey } from "./features";
import { ClientSwitcher } from "./ClientSwitcher";
import { FeatureNav } from "./FeatureNav";
import { Overview } from "./Overview";
import { ThemeToggle } from "./ThemeToggle";
import { Notice } from "./ui";
import { RunRoles } from "./RunRoles";
import { UploadDataset } from "./UploadDataset";
import { ReportsSection } from "./ReportsSection";
import { ActionsSection } from "./ActionsSection";
import { SchedulesSection } from "./SchedulesSection";
import { ConnectionsSection } from "./ConnectionsSection";
import { BillingSection } from "./BillingSection";
import { ProviderSection } from "./ProviderSection";
import { ChatSection } from "./ChatSection";
import { EditClient } from "./EditClient";
import styles from "../App.module.css";
import panel from "./panel.module.css";

// The authenticated shell: persistent left sidebar (brand + client switcher +
// feature nav + footer) and a content column (top bar + the single active
// view). Owns the active tab and the client-scoped data shared across views
// (reports / actions / schedules) — the same fetches the old ClientPanel ran,
// just lifted here so the nav badge and Overview can read them too.
export function Workspace({
  clients,
  roles,
  account,
  theme,
  onCycleTheme,
  selectedId,
  onSelect,
  onCreated,
  onUpdated,
  onSignOut,
  brandMark,
}: {
  clients: Client[];
  roles: Role[];
  account: AuthUser | null;
  theme: Theme;
  onCycleTheme: () => void;
  selectedId: number | null;
  onSelect: (id: number) => void;
  onCreated: (client: Client) => void;
  onUpdated: (client: Client) => void;
  onSignOut: () => void;
  brandMark: ReactNode;
}) {
  const selected = useMemo(
    () => clients.find((c) => c.id === selectedId) ?? null,
    [clients, selectedId],
  );

  const [active, setActive] = useState<FeatureKey>("overview");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  // Bumped to ask the ClientSwitcher to open its "New client" modal, so the
  // primary onboarding CTA is reachable from the main content (not just the
  // sidebar dropdown — which is collapsed on mobile).
  const [openCreateSignal, setOpenCreateSignal] = useState(0);
  const requestCreateClient = useCallback(() => setOpenCreateSignal((n) => n + 1), []);

  // ---- Client-scoped shared data (ported from ClientPanel) ----
  const [reports, setReports] = useState<ReportSummary[]>([]);
  const [actions, setActions] = useState<Action[]>([]);
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [openReportId, setOpenReportId] = useState<number | null>(null);

  const clientId = selected?.id ?? null;

  const reloadReports = useCallback(async () => {
    if (clientId == null) return;
    setReports(await api.reports(clientId));
  }, [clientId]);
  const reloadActions = useCallback(async () => {
    if (clientId == null) return;
    setActions(await api.actions(clientId));
  }, [clientId]);
  const reloadSchedules = useCallback(async () => {
    if (clientId == null) return;
    setSchedules(await api.schedules(clientId));
  }, [clientId]);

  const loadAll = useCallback(
    async (signal?: AbortSignal) => {
      if (clientId == null) return;
      setLoading(true);
      setLoadError(null);
      try {
        const [r, a, s] = await Promise.all([
          api.reports(clientId, signal),
          api.actions(clientId, signal),
          api.schedules(clientId, signal),
        ]);
        setReports(r);
        setActions(a);
        setSchedules(s);
      } catch (err) {
        // A superseded request (client switched mid-load) is not an error and
        // must not touch state — a later handler now owns it.
        if (err instanceof AbortedError || signal?.aborted) return;
        setLoadError(err instanceof ApiError ? err.message : String(err));
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [clientId],
  );

  // Reset view + reload whenever the selected client changes. Resetting to the
  // Overview tab on client switch is the intended behavior. The AbortController
  // guarantees an in-flight load for the previous client can't resolve last and
  // overwrite the newly selected client's data (stale-response race).
  useEffect(() => {
    setActive("overview");
    setOpenReportId(null);
    setMobileNavOpen(false);
    if (clientId == null) {
      setReports([]);
      setActions([]);
      setSchedules([]);
      setLoadError(null);
      setLoading(false);
      return;
    }
    const ac = new AbortController();
    void loadAll(ac.signal);
    return () => ac.abort();
  }, [clientId, loadAll]);

  const handleRan = useCallback(
    (reportId: number) => {
      setOpenReportId(reportId);
      void reloadReports();
      void reloadActions();
      // Surface the freshly generated report where the user can read it.
      setActive("reports");
    },
    [reloadReports, reloadActions],
  );

  function navigate(key: FeatureKey) {
    setActive(key);
    setMobileNavOpen(false);
  }

  const pending = actions.filter(
    (a) => String(a.status).toLowerCase() === "pending",
  ).length;

  const feature = featureByKey(active);
  const accountLabel = account?.name || account?.email || "Operator";

  function renderActive(client: Client): ReactNode {
    switch (active) {
      case "overview":
        return (
          <Overview
            client={client}
            reports={reports}
            actions={actions}
            schedules={schedules}
            onNavigate={navigate}
          />
        );
      case "run":
        return (
          <RunRoles
            clientId={client.id}
            roles={roles}
            disabled={!client.configured}
            onRan={handleRan}
          />
        );
      case "actions":
        return (
          <ActionsSection
            actions={actions}
            approverName={accountLabel}
            onChanged={reloadActions}
          />
        );
      case "reports":
        return (
          <ReportsSection
            reports={reports}
            actions={actions}
            approverName={accountLabel}
            onActionChanged={reloadActions}
            openReportId={openReportId}
            onOpen={setOpenReportId}
            onClose={() => setOpenReportId(null)}
          />
        );
      case "chat":
        return <ChatSection clientId={client.id} clientName={client.name} />;
      case "connections":
        return <ConnectionsSection clientId={client.id} />;
      case "schedules":
        return (
          <SchedulesSection
            clientId={client.id}
            roles={roles}
            schedules={schedules}
            onChanged={reloadSchedules}
          />
        );
      case "upload":
        return <UploadDataset clientId={client.id} />;
      case "settings":
        return <EditClient client={client} onUpdated={onUpdated} />;
      case "billing":
        return <BillingSection />;
      default:
        return null;
    }
  }

  return (
    <div className={`${styles.shell} ${mobileNavOpen ? styles.navOpen : ""}`}>
      {mobileNavOpen ? (
        <button
          type="button"
          className={styles.backdrop}
          aria-label="Close navigation"
          onClick={() => setMobileNavOpen(false)}
        />
      ) : null}

      <aside className={styles.sidebar} id="workspace-nav">
        <div className={styles.brand}>
          <span className={styles.brandMark} aria-hidden="true">
            {brandMark}
          </span>
          <span className={styles.brandText}>
            <span className={styles.brandName}>Autopilot</span>
            <span className={styles.brandSub}>Marketing Flight Deck</span>
          </span>
        </div>

        <div className={styles.switcher}>
          <ClientSwitcher
            clients={clients}
            selectedId={selectedId}
            selected={selected}
            openCreateSignal={openCreateSignal}
            onSelect={(id) => {
              onSelect(id);
              setMobileNavOpen(false);
            }}
            onCreated={onCreated}
          />
        </div>

        <div className={styles.navScroll}>
          <FeatureNav
            active={active}
            onSelect={navigate}
            badges={{ actions: pending }}
            disabled={!selected}
          />
        </div>

        <div className={styles.sidebarFoot}>
          <div className={styles.account}>
            <span className={styles.accountAvatar} aria-hidden="true">
              {accountLabel.slice(0, 1).toUpperCase()}
            </span>
            <span
              className={styles.accountName}
              title={account?.email || accountLabel}
            >
              {accountLabel}
            </span>
          </div>
          <div className={styles.footActions}>
            <ThemeToggle theme={theme} onCycle={onCycleTheme} />
            <button type="button" className="ghost sm" onClick={onSignOut}>
              Sign out
            </button>
          </div>
        </div>
      </aside>

      <div className={styles.content}>
        <header className={styles.topbar}>
          <div className={styles.topbarLeft}>
            <button
              type="button"
              className={styles.hamburger}
              aria-label="Toggle navigation"
              aria-expanded={mobileNavOpen}
              aria-controls="workspace-nav"
              onClick={() => setMobileNavOpen((v) => !v)}
            >
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            </button>
            <div className={styles.topFeature}>
              <h1 className={styles.topFeatureTitle}>
                {selected ? feature.title : "Flight deck"}
              </h1>
              <p className={styles.topFeatureDesc}>
                {selected
                  ? feature.desc
                  : `${clients.length} client${
                      clients.length === 1 ? "" : "s"
                    } on the roster`}
              </p>
            </div>
          </div>

          {selected ? (
            <div className={styles.topIdentity}>
              <span
                className={`${styles.statusDot} ${
                  selected.configured ? styles.dotLive : styles.dotPaused
                }`}
                aria-hidden="true"
              />
              <div className={styles.topText}>
                <span className={styles.topName}>{selected.name}</span>
                <a
                  className={styles.topSite}
                  href={selected.website}
                  target="_blank"
                  rel="noreferrer"
                >
                  {selected.website}
                </a>
              </div>
              <span
                className={`pill ${selected.configured ? "executed" : "pending"}`}
              >
                {selected.configured ? "Configured" : "Paused"}
              </span>
            </div>
          ) : null}
        </header>

        <main className={styles.main}>
          {active === "billing" ? (
            <BillingSection />
          ) : active === "ai" ? (
            <ProviderSection />
          ) : selected ? (
            <>
              {loading ? (
                <div
                  className={panel.loadBar}
                  role="status"
                  aria-label="Loading client data"
                >
                  <span className={panel.loadBarFill} />
                </div>
              ) : null}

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

              {renderActive(selected)}
            </>
          ) : clients.length === 0 ? (
            <div className={styles.emptyState}>
              <span className={styles.emptyGlyph} aria-hidden="true">
                {brandMark}
              </span>
              <h2>Welcome to the flight deck</h2>
              <p>
                Add your first client to start running roles, queueing actions,
                and pulling live reports. It takes about a minute — everything is
                optional and you can refine it later.
              </p>
              <button
                type="button"
                className="primary"
                onClick={requestCreateClient}
                style={{ marginTop: 6 }}
              >
                + Create your first client
              </button>
            </div>
          ) : (
            <div className={styles.emptyState}>
              <span className={styles.emptyGlyph} aria-hidden="true">
                {brandMark}
              </span>
              <h2>Select a client</h2>
              <p>
                Pick a client from the switcher in the sidebar to take the
                controls, or create a new one to get started.
              </p>
              <button
                type="button"
                className="primary"
                onClick={requestCreateClient}
                style={{ marginTop: 6 }}
              >
                + New client
              </button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
