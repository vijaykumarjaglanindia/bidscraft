"use client";

import { useState } from "react";
import styles from "./WaitlistForm.module.css";

/** Shopify waitlist form. Client-only: shows an inline success state, no backend. */
export default function WaitlistForm() {
  const [email, setEmail] = useState("");
  const [store, setStore] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Please enter a valid email address.");
      return;
    }
    setError("");
    setSubmitted(true);
  }

  if (submitted) {
    return (
      <div className={styles.success} role="status">
        <span className={styles.badge} aria-hidden="true">
          ✓
        </span>
        <div>
          <h3 className={styles.successTitle}>You&rsquo;re on the list.</h3>
          <p className={styles.successBody}>
            Thanks — we&rsquo;ll email <strong>{email}</strong> the moment Shopify
            Autopilot opens for early access.
          </p>
        </div>
      </div>
    );
  }

  return (
    <form className={styles.form} onSubmit={onSubmit} noValidate>
      <div className={styles.field}>
        <label htmlFor="wl-email">Work email</label>
        <input
          id="wl-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="you@store.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "wl-error" : undefined}
        />
      </div>
      <div className={styles.field}>
        <label htmlFor="wl-store">Store URL (optional)</label>
        <input
          id="wl-store"
          name="store"
          type="text"
          autoComplete="url"
          placeholder="mystore.myshopify.com"
          value={store}
          onChange={(e) => setStore(e.target.value)}
        />
      </div>
      {error && (
        <p id="wl-error" className={styles.error} role="alert">
          {error}
        </p>
      )}
      <button type="submit" className="btn btn-primary">
        Join the waitlist
      </button>
      <p className={styles.fine}>No spam. Early-access invites only.</p>
    </form>
  );
}
