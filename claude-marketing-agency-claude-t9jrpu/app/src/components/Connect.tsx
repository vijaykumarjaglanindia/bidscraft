import { useState } from "react";
import type { FormEvent } from "react";
import { API_BASE, ApiError, auth } from "../api";
import { Field, Notice, Spinner } from "./ui";
import { ThemeToggle } from "./ThemeToggle";
import type { Theme } from "../lib/useTheme";
import styles from "./Connect.module.css";

type Mode = "signin" | "token";

export function Connect({
  initialToken,
  onConnect,
  theme,
  onCycleTheme,
}: {
  initialToken: string;
  // Validates + connects with a bearer token (customer JWT or admin token);
  // rejects with an Error whose message is shown.
  onConnect: (token: string) => Promise<void>;
  theme: Theme;
  onCycleTheme: () => void;
}) {
  const [mode, setMode] = useState<Mode>("signin");

  // Sign-in (customer) fields.
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Operator-token field.
  const [token, setToken] = useState(initialToken);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function switchMode(next: Mode) {
    if (next === mode) return;
    setMode(next);
    setError(null);
  }

  async function submitSignIn(e: FormEvent) {
    e.preventDefault();
    const mail = email.trim();
    if (!mail || !password) {
      setError("Enter your email and password to sign in.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const { token: jwt } = await auth.login(mail, password);
      // Validate + enter (onConnect calls GET /roles).
      await onConnect(jwt);
    } catch (err) {
      setError(messageFor(err));
    } finally {
      setBusy(false);
    }
  }

  async function submitToken(e: FormEvent) {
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
      setError(messageFor(err));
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
        <div className={styles.brandRow}>
          <span className={styles.mark} aria-hidden="true">
            <svg
              viewBox="0 0 24 24"
              width="20"
              height="20"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M2 12h4l2.5-7 5 15L18 5l2 7h2" />
            </svg>
          </span>
          <span className={styles.eyebrow}>Marketing Flight Deck</span>
        </div>
        <h1 className={styles.title}>Marketing Autopilot</h1>
        <p className={styles.sub}>
          {mode === "signin"
            ? "Flight deck for the agency engine. Sign in with your account to take the controls."
            : "Advanced access — connect directly with an operator admin token."}
        </p>

        <div className={styles.tabs} role="tablist" aria-label="Sign-in method">
          <button
            type="button"
            role="tab"
            id="tab-signin"
            aria-selected={mode === "signin"}
            aria-controls="panel-signin"
            className={`${styles.tab} ${mode === "signin" ? styles.tabActive : ""}`}
            onClick={() => switchMode("signin")}
            disabled={busy}
          >
            Sign in
          </button>
          <button
            type="button"
            role="tab"
            id="tab-token"
            aria-selected={mode === "token"}
            aria-controls="panel-token"
            className={`${styles.tab} ${mode === "token" ? styles.tabActive : ""}`}
            onClick={() => switchMode("token")}
            disabled={busy}
          >
            Operator token
          </button>
        </div>

        {mode === "signin" ? (
          <form
            className={styles.form}
            onSubmit={submitSignIn}
            id="panel-signin"
            role="tabpanel"
            aria-labelledby="tab-signin"
          >
            <Field label="Email" htmlFor="signin-email">
              <input
                id="signin-email"
                type="email"
                autoComplete="email"
                placeholder="you@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={busy}
                required
              />
            </Field>
            <Field label="Password" htmlFor="signin-password">
              <input
                id="signin-password"
                type="password"
                autoComplete="current-password"
                placeholder="Your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={busy}
                required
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
                {busy ? "Signing in…" : "Sign in"}
              </button>
            </div>
          </form>
        ) : (
          <form
            className={styles.form}
            onSubmit={submitToken}
            id="panel-token"
            role="tabpanel"
            aria-labelledby="tab-token"
          >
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
        )}

        <div className={styles.footer}>API · {API_BASE}</div>
      </div>
    </div>
  );
}

function messageFor(err: unknown): string {
  if (err instanceof ApiError) {
    // Friendlier copy for the common bad-credentials case.
    if (err.status === 401) return "Invalid email or password.";
    return err.message;
  }
  if (err instanceof Error) return err.message;
  return String(err);
}
