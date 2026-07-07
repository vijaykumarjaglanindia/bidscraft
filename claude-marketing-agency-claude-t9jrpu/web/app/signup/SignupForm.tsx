"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { APP_URL } from "@/lib/site";
import {
  signup,
  checkout,
  fetchPlans,
  storeToken,
  ApiError,
  BillingNotConfiguredError,
  type BillingPlan,
} from "@/lib/apiClient";
import styles from "./signup.module.css";

type FieldErrors = {
  email?: string;
  password?: string;
  name?: string;
  accountName?: string;
};

type View =
  | { kind: "form" }
  | { kind: "done" }
  | { kind: "billing-soon" };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Friendly labels for the plan a pricing CTA can hand off via ?plan=. */
const PLAN_LABELS: Record<string, string> = {
  trying: "Just trying it — $10 / week",
  pro: "Pro — 7-day free trial",
  seo: "SEO Autopilot — $599 / month",
};

// Hand the session token to the app via the URL fragment so the dashboard can
// pick it up and sign the user in without re-entering credentials. The fragment
// is not sent to the server and is cleared by the app on arrival.
function appHandoff(token: string): string {
  return token ? `${APP_URL}#token=${encodeURIComponent(token)}` : APP_URL;
}

export default function SignupForm() {
  const params = useSearchParams();
  const planKey = params.get("plan")?.trim() || "";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [accountName, setAccountName] = useState("");

  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<React.ReactNode>(null);
  const [submitting, setSubmitting] = useState(false);
  const [view, setView] = useState<View>({ kind: "form" });
  const [sessionToken, setSessionToken] = useState("");

  const [plan, setPlan] = useState<BillingPlan | null>(null);

  // Look up the selected plan so we know whether to start checkout after signup.
  useEffect(() => {
    if (!planKey) return;
    let active = true;
    fetchPlans()
      .then((data) => {
        if (!active) return;
        const match = data.plans.find((p) => p.key === planKey) ?? null;
        setPlan(match);
      })
      .catch(() => {
        /* plan lookup is best-effort — signup still works without it */
      });
    return () => {
      active = false;
    };
  }, [planKey]);

  function validate(): boolean {
    const next: FieldErrors = {};
    if (!EMAIL_RE.test(email)) next.email = "Enter a valid email address.";
    if (password.length < 8)
      next.password = "Use at least 8 characters.";
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    if (!validate()) return;

    setSubmitting(true);
    try {
      const { token } = await signup({
        email: email.trim(),
        password,
        name: name.trim() || undefined,
        accountName: accountName.trim() || undefined,
      });
      storeToken(token);
      setSessionToken(token);

      // Only attempt checkout when a plan was chosen and it's purchasable.
      // If we couldn't load the plan catalog, fall back to attempting checkout
      // whenever a plan key is present — the backend will 501 if billing is off.
      const shouldCheckout = planKey && (plan ? plan.purchasable : true);
      if (shouldCheckout) {
        try {
          const { url } = await checkout(planKey, token);
          window.location.href = url;
          return;
        } catch (err) {
          if (err instanceof BillingNotConfiguredError) {
            setView({ kind: "billing-soon" });
            return;
          }
          // Account exists; checkout just failed. Land them on success with a note.
          setFormError(
            err instanceof Error
              ? `Account created, but checkout couldn't start: ${err.message}`
              : "Account created, but checkout couldn't start."
          );
          setView({ kind: "done" });
          return;
        }
      }

      setView({ kind: "done" });
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setFormError(
          <>
            That email is already registered.{" "}
            <Link href="/login">Sign in instead</Link>.
          </>
        );
      } else if (err instanceof ApiError && err.status === 400) {
        setFormError(err.message);
      } else {
        setFormError(
          err instanceof Error ? err.message : "Something went wrong."
        );
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (view.kind === "billing-soon") {
    return (
      <div className={styles.card}>
        <div className={styles.done}>
          <span className={styles.doneIcon} aria-hidden="true">
            <CheckIcon />
          </span>
          <h2>You&rsquo;re all set on the free plan</h2>
          <p>
            Your account is ready. Paid billing opens soon &mdash; until then you
            can start exploring the autopilot right away.
          </p>
          <div className={styles.doneActions}>
            <a href={appHandoff(sessionToken)} className="btn btn-primary">
              Open the app
            </a>
            <Link href="/pricing" className="btn btn-secondary">
              See plans
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (view.kind === "done") {
    return (
      <div className={styles.card}>
        <div className={styles.done}>
          <span className={styles.doneIcon} aria-hidden="true">
            <CheckIcon />
          </span>
          <h2>Your account is ready</h2>
          {formError ? (
            <p className={styles.formError}>{formError}</p>
          ) : (
            <p>Jump into the app to connect your accounts and get started.</p>
          )}
          <div className={styles.doneActions}>
            <a href={appHandoff(sessionToken)} className="btn btn-primary">
              Open the app
            </a>
          </div>
        </div>
      </div>
    );
  }

  const planLabel = planKey ? PLAN_LABELS[planKey] : undefined;

  return (
    <div className={styles.card}>
      {planLabel && (
        <p className={styles.planTag}>
          <span>Selected plan:</span> <b>{planLabel}</b>
        </p>
      )}
      <form className={styles.form} onSubmit={onSubmit} noValidate>
        {formError && (
          <p className={styles.formError} role="alert">
            {formError}
          </p>
        )}

        <div className={styles.field}>
          <label className={styles.label} htmlFor="email">
            Work email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            className={`${styles.input} ${
              fieldErrors.email ? styles.inputError : ""
            }`}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={fieldErrors.email ? true : undefined}
            aria-describedby={fieldErrors.email ? "email-error" : undefined}
          />
          {fieldErrors.email && (
            <span id="email-error" className={styles.fieldError}>
              {fieldErrors.email}
            </span>
          )}
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="password">
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            className={`${styles.input} ${
              fieldErrors.password ? styles.inputError : ""
            }`}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={fieldErrors.password ? true : undefined}
            aria-describedby={
              fieldErrors.password ? "password-error" : "password-hint"
            }
          />
          {fieldErrors.password ? (
            <span id="password-error" className={styles.fieldError}>
              {fieldErrors.password}
            </span>
          ) : (
            <span id="password-hint" className={styles.hint}>
              At least 8 characters.
            </span>
          )}
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="name">
            Your name <span className={styles.optional}>(optional)</span>
          </label>
          <input
            id="name"
            name="name"
            type="text"
            autoComplete="name"
            className={styles.input}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="accountName">
            Workspace name <span className={styles.optional}>(optional)</span>
          </label>
          <input
            id="accountName"
            name="accountName"
            type="text"
            autoComplete="organization"
            className={styles.input}
            value={accountName}
            onChange={(e) => setAccountName(e.target.value)}
          />
        </div>

        <button
          type="submit"
          className={`btn btn-primary ${styles.submit}`}
          disabled={submitting}
        >
          {submitting ? "Creating your account…" : "Create account"}
        </button>
      </form>

      <p className={styles.foot}>
        Already have an account? <Link href="/login">Sign in</Link>
      </p>
      <p className={styles.terms}>
        Nothing goes live without you. Every action is logged and reversible.
      </p>
    </div>
  );
}

function CheckIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M5 12.5l4 4 10-10.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
