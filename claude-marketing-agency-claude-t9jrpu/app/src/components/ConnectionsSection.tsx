import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { api, ApiError } from "../api";
import type {
  Connection,
  ConnectionProvider,
  ConnectionStatus,
} from "../types";
import { formatDate } from "../lib/format";
import { Card, Field, Notice, SectionHead, Spinner } from "./ui";
import styles from "./panel.module.css";

const PROVIDERS: { value: ConnectionProvider; label: string }[] = [
  { value: "google_ads", label: "Google Ads" },
  { value: "meta", label: "Meta" },
  { value: "tiktok", label: "TikTok" },
  { value: "linkedin", label: "LinkedIn" },
  { value: "ga4", label: "GA4" },
];

const STATUSES: { value: ConnectionStatus; label: string }[] = [
  { value: "disconnected", label: "Disconnected" },
  { value: "read_only", label: "Read only" },
  { value: "write_enabled", label: "Write enabled" },
  { value: "error", label: "Error" },
];

function providerLabel(provider: string): string {
  return PROVIDERS.find((p) => p.value === provider)?.label ?? provider;
}

// Compact 2-char monogram for the provider glyph.
const PROVIDER_GLYPH: Record<string, string> = {
  google_ads: "GA",
  meta: "Me",
  tiktok: "TT",
  linkedin: "in",
  ga4: "G4",
};

function providerGlyph(provider: string): string {
  return PROVIDER_GLYPH[provider] ?? provider.slice(0, 2).toUpperCase();
}

// Map a connection status to the shared status-pill modifier class.
function statusPillClass(status: string): string {
  switch (status) {
    case "write_enabled":
      return "executed"; // good / green
    case "read_only":
      return "approved"; // info / blue
    case "error":
      return "failed"; // red
    default:
      return "disconnected"; // disconnected → muted
  }
}

export function ConnectionsSection({ clientId }: { clientId: number }) {
  const [connections, setConnections] = useState<Connection[]>([]);
  const [loading, setLoading] = useState(true);
  const [provider, setProvider] = useState<ConnectionProvider>("google_ads");
  const [externalAccountId, setExternalAccountId] = useState("");
  const [status, setStatus] = useState<ConnectionStatus>("disconnected");
  const [adding, setAdding] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [googleCustomerId, setGoogleCustomerId] = useState("");
  const [connecting, setConnecting] = useState(false);
  const [notice, setNotice] = useState<
    { kind: "error" | "success" | "info"; text: string } | null
  >(null);

  const reload = useCallback(async () => {
    setConnections(await api.connections(clientId));
  }, [clientId]);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    api
      .connections(clientId)
      .then((c) => {
        if (alive) setConnections(c);
      })
      .catch((err) => {
        if (alive)
          setNotice({
            kind: "error",
            text: err instanceof ApiError ? err.message : String(err),
          });
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [clientId]);

  // Handle the redirect back from Google's OAuth consent screen. The callback
  // sends the browser to the app root with `?connected=google&status=...`.
  // Surface the outcome, clear the query params so a refresh doesn't repeat it,
  // and refresh the connections list on success so the new row appears.
  useEffect(() => {
    let params: URLSearchParams;
    try {
      params = new URLSearchParams(window.location.search);
    } catch {
      return;
    }
    if (params.get("connected") !== "google") return;

    const status = params.get("status");
    const reason = params.get("reason");

    if (status === "success") {
      setNotice({
        kind: "success",
        text: "Google Ads account connected — live search-terms data will be used on the next run.",
      });
      void reload();
    } else {
      setNotice({
        kind: "error",
        text: reason
          ? `Google Ads connection failed: ${reason}`
          : "Google Ads connection failed. Please try again.",
      });
    }

    try {
      params.delete("connected");
      params.delete("status");
      params.delete("reason");
      const search = params.toString();
      history.replaceState(
        null,
        "",
        window.location.pathname + (search ? `?${search}` : "") + window.location.hash,
      );
    } catch {
      /* ignore history failures */
    }
  }, [reload]);

  async function connectGoogle() {
    const digits = googleCustomerId.replace(/\D/g, "");
    setNotice(null);
    if (!digits) {
      setNotice({
        kind: "error",
        text: "Enter your Google Ads account ID (digits only) first.",
      });
      return;
    }
    setConnecting(true);
    try {
      const { url } = await api.connectGoogle(clientId, digits);
      // Redirect the whole page to Google's consent screen.
      window.location.href = url;
    } catch (err) {
      setNotice({
        kind: "error",
        text: err instanceof ApiError ? err.message : String(err),
      });
      setConnecting(false);
    }
  }

  async function add(e: FormEvent) {
    e.preventDefault();
    setAdding(true);
    setNotice(null);
    try {
      await api.createConnection(clientId, {
        provider,
        externalAccountId: externalAccountId.trim() || undefined,
        status,
      });
      setNotice({
        kind: "success",
        text: `Connection added for ${providerLabel(provider)}.`,
      });
      setExternalAccountId("");
      await reload();
    } catch (err) {
      setNotice({
        kind: "error",
        text: err instanceof ApiError ? err.message : String(err),
      });
    } finally {
      setAdding(false);
    }
  }

  async function changeStatus(c: Connection, next: string) {
    if (next === c.status) return;
    setBusyId(c.id);
    setNotice(null);
    try {
      await api.updateConnection(c.id, { status: next as ConnectionStatus });
      await reload();
    } catch (err) {
      setNotice({
        kind: "error",
        text: err instanceof ApiError ? err.message : String(err),
      });
    } finally {
      setBusyId(null);
    }
  }

  async function remove(c: Connection) {
    if (
      !window.confirm(
        `Delete the ${providerLabel(c.provider)} connection${
          c.externalAccountId ? ` (${c.externalAccountId})` : ""
        }?`,
      )
    )
      return;
    setBusyId(c.id);
    setNotice(null);
    try {
      await api.deleteConnection(c.id);
      setNotice({ kind: "info", text: `Connection #${c.id} deleted.` });
      await reload();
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
        eyebrow="Integrations"
        title="Connections"
        hint="Ad-platform & site integrations. Set each account's access level or remove it."
      />
      {notice ? (
        <div style={{ marginBottom: 12 }}>
          <Notice kind={notice.kind}>{notice.text}</Notice>
        </div>
      ) : null}

      <div className={styles.googleConnect}>
        <div className={styles.googleConnectHead}>
          <span className={styles.googleGlyph} aria-hidden="true">
            <svg
              viewBox="0 0 24 24"
              width="18"
              height="18"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 3v6l4 2" />
              <circle cx="12" cy="12" r="9" />
            </svg>
          </span>
          <div>
            <div className={styles.googleConnectTitle}>
              Connect Google Ads (live read)
            </div>
            <div className={styles.googleConnectHint}>
              Link a Google Ads account to pull live search-terms data on each
              run.
            </div>
          </div>
        </div>
        <div className={styles.googleConnectRow}>
          <Field
            label="Google Ads account ID, digits only, e.g. 1234567890"
            htmlFor="google-customer-id"
          >
            <input
              id="google-customer-id"
              className={styles.cronInput}
              value={googleCustomerId}
              spellCheck={false}
              inputMode="numeric"
              placeholder="1234567890"
              onChange={(e) => setGoogleCustomerId(e.target.value)}
              disabled={connecting}
            />
          </Field>
          <button
            type="button"
            className="primary"
            disabled={connecting}
            onClick={() => void connectGoogle()}
          >
            {connecting ? <Spinner /> : null}
            {connecting ? "Connecting…" : "Connect with Google"}
          </button>
        </div>
      </div>

      <div className={styles.tableWrap}>
        <table>
          <thead>
            <tr>
              <th>Provider</th>
              <th>Account ID</th>
              <th style={{ width: 170 }}>Status</th>
              <th style={{ width: 150 }}>Updated</th>
              <th style={{ width: 90 }} />
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5}>
                  <div className={styles.emptyRow}>Loading connections…</div>
                </td>
              </tr>
            ) : connections.length === 0 ? (
              <tr>
                <td colSpan={5}>
                  <div className={styles.emptyRow}>
                    No connections yet — add one below to link an account.
                  </div>
                </td>
              </tr>
            ) : (
              connections.map((c) => {
                const busy = busyId === c.id;
                return (
                  <tr key={c.id}>
                    <td>
                      <span className={styles.provCell}>
                        <span className={styles.provGlyph} aria-hidden="true">
                          {providerGlyph(c.provider)}
                        </span>
                        <span className="mono">{providerLabel(c.provider)}</span>
                      </span>
                    </td>
                    <td className="mono">
                      {c.externalAccountId ? (
                        c.externalAccountId
                      ) : (
                        <span className="faint">—</span>
                      )}
                    </td>
                    <td>
                      <div className={styles.statusEdit}>
                        <span
                          className={`pill ${statusPillClass(c.status)}`}
                          aria-hidden="true"
                        >
                          {String(c.status).replace(/_/g, " ")}
                        </span>
                        <select
                          className={styles.statusSelect}
                          value={c.status}
                          disabled={busy}
                          aria-label={`Status for ${providerLabel(c.provider)}`}
                          onChange={(e) => void changeStatus(c, e.target.value)}
                        >
                          {STATUSES.map((s) => (
                            <option key={s.value} value={s.value}>
                              {s.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </td>
                    <td className="mono tnum faint">
                      {formatDate(c.updatedAt)}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="sm danger"
                        disabled={busy}
                        onClick={() => void remove(c)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <form className={styles.scheduleAdd} onSubmit={add}>
        <Field label="Provider" htmlFor="conn-provider">
          <select
            id="conn-provider"
            className={styles.selectInline}
            value={provider}
            onChange={(e) => setProvider(e.target.value as ConnectionProvider)}
            disabled={adding}
          >
            {PROVIDERS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Account ID" htmlFor="conn-account">
          <input
            id="conn-account"
            className={styles.cronInput}
            value={externalAccountId}
            spellCheck={false}
            placeholder="e.g. 123-456-7890"
            onChange={(e) => setExternalAccountId(e.target.value)}
            disabled={adding}
          />
        </Field>
        <Field label="Status" htmlFor="conn-status">
          <select
            id="conn-status"
            className={styles.selectInline}
            value={status}
            onChange={(e) => setStatus(e.target.value as ConnectionStatus)}
            disabled={adding}
          >
            {STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </Field>
        <button type="submit" className="primary" disabled={adding}>
          {adding ? <Spinner /> : null}
          {adding ? "Adding…" : "Add connection"}
        </button>
      </form>
    </Card>
  );
}
