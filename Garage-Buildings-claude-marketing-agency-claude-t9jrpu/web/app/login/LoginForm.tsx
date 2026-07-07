"use client";

import { useState } from "react";
import Link from "next/link";
import { APP_URL } from "@/lib/site";
import { login, storeToken } from "@/lib/apiClient";
import styles from "./login.module.css";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setEmailError(null);

    if (!EMAIL_RE.test(email)) {
      setEmailError("Enter a valid email address.");
      return;
    }

    setSubmitting(true);
    try {
      const { token } = await login({ email: email.trim(), password });
      storeToken(token);
      // Hand the session to the app via the URL fragment (not sent to the
      // server); the dashboard reads it, signs in, and clears the hash.
      window.location.href = `${APP_URL}#token=${encodeURIComponent(token)}`;
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : "Could not sign you in. Check your details and try again."
      );
      setSubmitting(false);
    }
  }

  return (
    <div className={styles.card}>
      <form className={styles.form} onSubmit={onSubmit} noValidate>
        {formError && (
          <p className={styles.formError} role="alert">
            {formError}
          </p>
        )}

        <div className={styles.field}>
          <label className={styles.label} htmlFor="email">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            className={`${styles.input} ${emailError ? styles.inputError : ""}`}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={emailError ? true : undefined}
            aria-describedby={emailError ? "email-error" : undefined}
          />
          {emailError && (
            <span id="email-error" className={styles.fieldError}>
              {emailError}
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
            autoComplete="current-password"
            required
            className={styles.input}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        <button
          type="submit"
          className={`btn btn-primary ${styles.submit}`}
          disabled={submitting}
        >
          {submitting ? "Signing in…" : "Sign in"}
        </button>
      </form>

      <p className={styles.foot}>
        New here? <Link href="/signup">Create an account</Link>
      </p>
    </div>
  );
}
