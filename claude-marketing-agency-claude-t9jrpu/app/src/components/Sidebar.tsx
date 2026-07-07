import { useState } from "react";
import type { FormEvent } from "react";
import { api, ApiError } from "../api";
import type { Client } from "../types";
import { Field, Notice, Spinner } from "./ui";
import styles from "./Sidebar.module.css";

// Strip protocol / www / trailing slash for a compact host label.
function siteLabel(website: string): string {
  return website
    .replace(/^https?:\/\//i, "")
    .replace(/^www\./i, "")
    .replace(/\/$/, "");
}

const CONTEXT_PLACEHOLDER = `{
  "business": "…",
  "products": [],
  "conversions": [],
  "targets": {},
  "competitors": [],
  "brand": { "voice": "", "verifiedClaims": [] }
}`;

export function Sidebar({
  clients,
  selectedId,
  onSelect,
  onCreated,
}: {
  clients: Client[];
  selectedId: number | null;
  onSelect: (id: number) => void;
  onCreated: (client: Client) => void;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [website, setWebsite] = useState("");
  const [context, setContext] = useState("");
  const [configured, setConfigured] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function reset() {
    setName("");
    setWebsite("");
    setContext("");
    setConfigured(false);
    setError(null);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    let parsed: unknown;
    try {
      parsed = JSON.parse(context);
    } catch {
      setError("Context must be valid JSON.");
      return;
    }
    if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
      setError("Context must be a JSON object.");
      return;
    }

    setBusy(true);
    try {
      const created = await api.createClient({
        name: name.trim(),
        website: website.trim(),
        context: parsed,
        configured,
      });
      onCreated(created);
      reset();
      setOpen(false);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className={styles.head}>
        <span className={styles.headTitle}>Roster</span>
        <button
          type="button"
          className="ghost sm"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
        >
          {open ? "Close" : "+ New client"}
        </button>
      </div>

      <div className={styles.list}>
        {clients.length === 0 ? (
          <div className={styles.empty}>
            No clients yet. Add your first from “+ New client”.
          </div>
        ) : (
          clients.map((c) => {
            const active = c.id === selectedId;
            return (
              <button
                key={c.id}
                type="button"
                className={`${styles.client} ${active ? styles.clientActive : ""} ${
                  c.configured ? "" : styles.clientPaused
                }`}
                onClick={() => onSelect(c.id)}
                aria-current={active ? "true" : undefined}
              >
                <span className={styles.rail} aria-hidden="true" />
                <span className={styles.avatar} aria-hidden="true">
                  {c.name.trim().slice(0, 1).toUpperCase() || "?"}
                </span>
                <span className={styles.clientText}>
                  <span className={styles.clientName}>{c.name}</span>
                  <span className={styles.clientSite}>
                    {siteLabel(c.website)}
                  </span>
                </span>
                {!c.configured ? (
                  <span
                    className={styles.paused}
                    title="paused — roles will not run on schedule"
                  >
                    ⏸
                  </span>
                ) : null}
              </button>
            );
          })
        )}
      </div>

      {open ? (
        <form className={styles.form} onSubmit={submit}>
          <Field label="Client name" htmlFor="nc-name">
            <input
              id="nc-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Acme Garages"
              required
              disabled={busy}
            />
          </Field>
          <Field label="Website" htmlFor="nc-site">
            <input
              id="nc-site"
              type="url"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              placeholder="https://example.com"
              required
              disabled={busy}
            />
          </Field>
          <Field label="Context (JSON object)" htmlFor="nc-ctx">
            <textarea
              id="nc-ctx"
              rows={9}
              value={context}
              onChange={(e) => setContext(e.target.value)}
              placeholder={CONTEXT_PLACEHOLDER}
              spellCheck={false}
              disabled={busy}
            />
          </Field>
          <label className="" style={{ display: "inline-flex", gap: 8, alignItems: "center", fontSize: 13 }}>
            <input
              type="checkbox"
              checked={configured}
              onChange={(e) => setConfigured(e.target.checked)}
              disabled={busy}
              style={{ width: "auto" }}
            />
            configured (roles may run)
          </label>

          {error ? <Notice kind="error">{error}</Notice> : null}

          <div className={styles.actions}>
            <button type="submit" className="primary" disabled={busy}>
              {busy ? <Spinner /> : null}
              {busy ? "Creating…" : "Create"}
            </button>
            <button
              type="button"
              className="ghost"
              onClick={() => {
                reset();
                setOpen(false);
              }}
              disabled={busy}
            >
              Cancel
            </button>
          </div>
        </form>
      ) : null}
    </>
  );
}
