import { useState } from "react";
import type { FormEvent } from "react";
import { API_BASE } from "../api";
import { Field, Notice, Spinner } from "./ui";
import { ThemeToggle } from "./ThemeToggle";
import type { Theme } from "../lib/useTheme";
import styles from "./Connect.module.css";

export function Connect({
  initialToken,
  onConnect,
  theme,
  onCycleTheme,
}: {
  initialToken: string;
  // Validates + connects; rejects with an Error whose message is shown.
  onConnect: (token: string) => Promise<void>;
  theme: Theme;
  onCycleTheme: () => void;
}) {
  const [token, setToken] = useState(initialToken);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const t = token.trim();
    if (!t) {
      setError("Enter the admin token to connect.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onConnect(t);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.themeBtn}>
        <ThemeToggle theme={theme} onCycle={onCycleTheme} />
      </div>
      <div className={styles.card}>
        <span className={styles.mark}>◇ Autopilot</span>
        <h1 className={styles.title}>Marketing Autopilot</h1>
        <p className={styles.sub}>
          Flight deck for the agency engine. Enter your admin token to connect
          to the API and take the controls.
        </p>

        <form className={styles.form} onSubmit={submit}>
          <Field label="Admin token" htmlFor="admin-token">
            <input
              id="admin-token"
              type="password"
              autoComplete="off"
              placeholder="Bearer admin token"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              disabled={busy}
            />
          </Field>

          {error ? <Notice kind="error">{error}</Notice> : null}

          <div className={styles.row}>
            <button
              type="submit"
              className="primary"
              disabled={busy}
              aria-busy={busy}
            >
              {busy ? <Spinner /> : null}
              {busy ? "Connecting…" : "Connect"}
            </button>
          </div>
        </form>

        <div className={styles.footer}>API · {API_BASE}</div>
      </div>
    </div>
  );
}
