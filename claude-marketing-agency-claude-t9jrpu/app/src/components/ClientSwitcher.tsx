import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { api, ApiError } from "../api";
import type { Client } from "../types";
import { Field, Notice, Spinner } from "./ui";
import { ClientContextFields } from "./ClientContextFields";
import styles from "./ClientSwitcher.module.css";

// Strip protocol / www / trailing slash for a compact host label.
function siteLabel(website: string): string {
  return website
    .replace(/^https?:\/\//i, "")
    .replace(/^www\./i, "")
    .replace(/\/$/, "");
}

// Compact client control for the sidebar: shows the selected client and opens a
// menu to switch clients or start "+ New client". The create form (and its
// exact submit/validation behavior) is preserved from the old sidebar roster.
export function ClientSwitcher({
  clients,
  selectedId,
  selected,
  openCreateSignal,
  onSelect,
  onCreated,
}: {
  clients: Client[];
  selectedId: number | null;
  selected: Client | null;
  // Incremented by the parent to open the "New client" modal from elsewhere
  // (e.g. the empty-state CTA in the main content).
  openCreateSignal?: number;
  onSelect: (id: number) => void;
  onCreated: (client: Client) => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);

  // ---- create-client form state (ported verbatim from Sidebar) ----
  const [name, setName] = useState("");
  const [website, setWebsite] = useState("");
  const [context, setContext] = useState<Record<string, unknown>>({});
  // Bump to remount the context fields (and thus clear them) on reset.
  const [ctxSeq, setCtxSeq] = useState(0);
  const [configured, setConfigured] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const wrapRef = useRef<HTMLDivElement | null>(null);
  const modalRef = useRef<HTMLDivElement | null>(null);
  const firstFieldRef = useRef<HTMLInputElement | null>(null);
  // Remembers what was focused before the modal opened, to restore on close.
  const returnFocusRef = useRef<HTMLElement | null>(null);

  // Open the create modal when the parent bumps the signal (skip the initial
  // mount value so it doesn't pop open on load).
  const firstSignal = useRef(true);
  useEffect(() => {
    if (firstSignal.current) {
      firstSignal.current = false;
      return;
    }
    openCreate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openCreateSignal]);

  // Close the switcher menu on outside click or Escape.
  useEffect(() => {
    if (!menuOpen) return;
    function onDown(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setMenuOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  // Modal keyboard behaviour: Escape closes; Tab is trapped inside the dialog so
  // keyboard/screen-reader users can't wander into the page behind it. Focus the
  // first field on open and restore focus to the trigger on close.
  useEffect(() => {
    if (!createOpen) return;
    returnFocusRef.current = document.activeElement as HTMLElement | null;
    // Focus the first field after the modal paints.
    const t = setTimeout(() => firstFieldRef.current?.focus(), 0);

    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        closeCreate();
        return;
      }
      if (e.key !== "Tab" || !modalRef.current) return;
      const focusable = modalRef.current.querySelectorAll<HTMLElement>(
        'a[href],button:not([disabled]),input:not([disabled]),textarea:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])',
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const activeEl = document.activeElement as HTMLElement | null;
      if (e.shiftKey && activeEl === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && activeEl === last) {
        e.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      document.removeEventListener("keydown", onKey);
      // Restore focus to whatever opened the modal.
      returnFocusRef.current?.focus?.();
    };
  }, [createOpen]);

  function reset() {
    setName("");
    setWebsite("");
    setContext({});
    setCtxSeq((n) => n + 1);
    setConfigured(false);
    setError(null);
  }

  function openCreate() {
    setMenuOpen(false);
    setCreateOpen(true);
  }

  function closeCreate() {
    reset();
    setCreateOpen(false);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    setBusy(true);
    try {
      const created = await api.createClient({
        name: name.trim(),
        website: website.trim(),
        context,
        configured,
      });
      onCreated(created);
      reset();
      setCreateOpen(false);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={styles.wrap} ref={wrapRef}>
      <span className={styles.eyebrow}>Client</span>
      <button
        type="button"
        className={`${styles.trigger} ${
          selected && !selected.configured ? styles.triggerPaused : ""
        }`}
        onClick={() => setMenuOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={menuOpen}
      >
        <span className={styles.avatar} aria-hidden="true">
          {selected ? selected.name.trim().slice(0, 1).toUpperCase() || "?" : "•"}
        </span>
        <span className={styles.triggerText}>
          <span className={styles.triggerName}>
            {selected ? selected.name : "Select a client"}
          </span>
          <span className={styles.triggerSite}>
            {selected
              ? siteLabel(selected.website)
              : `${clients.length} on roster`}
          </span>
        </span>
        <span className={styles.chevron} aria-hidden="true">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </span>
      </button>

      {menuOpen ? (
        <div className={styles.menu} role="menu">
          <div className={styles.menuHead}>Roster</div>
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
                    role="menuitemradio"
                    aria-checked={active}
                    className={`${styles.client} ${
                      active ? styles.clientActive : ""
                    } ${c.configured ? "" : styles.clientPaused}`}
                    onClick={() => {
                      onSelect(c.id);
                      setMenuOpen(false);
                    }}
                  >
                    <span className={styles.rail} aria-hidden="true" />
                    <span className={styles.avatarSm} aria-hidden="true">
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
          <button type="button" className={styles.newBtn} onClick={openCreate}>
            + New client
          </button>
        </div>
      ) : null}

      {createOpen ? (
        <div className={styles.modalBackdrop} onMouseDown={closeCreate}>
          <div
            ref={modalRef}
            className={styles.modal}
            role="dialog"
            aria-modal="true"
            aria-label="New client"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className={styles.modalHead}>
              <h2 className={styles.modalTitle}>New client</h2>
              <button
                type="button"
                className="ghost sm"
                onClick={closeCreate}
                aria-label="Close"
              >
                ✕
              </button>
            </div>
            <form className={styles.form} onSubmit={submit}>
              <Field label="Client name" htmlFor="nc-name">
                <input
                  ref={firstFieldRef}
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
              <div>
                <div
                  style={{ fontSize: 13, fontWeight: 600, marginBottom: 4 }}
                >
                  Business context
                </div>
                <div
                  style={{
                    fontSize: 12,
                    color: "var(--ink-faint)",
                    marginBottom: 12,
                  }}
                >
                  Tell the AI about this business. Everything is optional — fill
                  in what you know and refine it later.
                </div>
                <ClientContextFields
                  key={ctxSeq}
                  disabled={busy}
                  onChange={setContext}
                />
              </div>
              <label
                style={{
                  display: "inline-flex",
                  gap: 8,
                  alignItems: "center",
                  fontSize: 13,
                }}
              >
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
                  onClick={closeCreate}
                  disabled={busy}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
