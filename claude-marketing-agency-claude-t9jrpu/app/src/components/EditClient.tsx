import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { api, ApiError } from "../api";
import type { Client } from "../types";
import { prettyJson } from "../lib/format";
import { Card, Field, Notice, SectionHead, Spinner } from "./ui";
import styles from "./panel.module.css";

export function EditClient({
  client,
  onUpdated,
}: {
  client: Client;
  onUpdated: (client: Client) => void;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(client.name);
  const [website, setWebsite] = useState(client.website);
  const [configured, setConfigured] = useState(client.configured);
  const [context, setContext] = useState(prettyJson(client.context));
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<
    { kind: "error" | "success"; text: string } | null
  >(null);

  // Re-sync the form whenever a different client is selected.
  useEffect(() => {
    setName(client.name);
    setWebsite(client.website);
    setConfigured(client.configured);
    setContext(prettyJson(client.context));
    setNotice(null);
  }, [client]);

  // Quick pause/resume toggle without opening the full editor.
  async function quickToggle() {
    setBusy(true);
    setNotice(null);
    try {
      const updated = await api.updateClient(client.id, {
        configured: !client.configured,
      });
      onUpdated(updated);
    } catch (err) {
      setNotice({
        kind: "error",
        text: err instanceof ApiError ? err.message : String(err),
      });
    } finally {
      setBusy(false);
    }
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    setNotice(null);

    let parsed: unknown;
    try {
      parsed = JSON.parse(context);
    } catch {
      setNotice({ kind: "error", text: "Context must be valid JSON." });
      return;
    }
    if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
      setNotice({ kind: "error", text: "Context must be a JSON object." });
      return;
    }

    setBusy(true);
    try {
      const updated = await api.updateClient(client.id, {
        name: name.trim(),
        website: website.trim(),
        configured,
        context: parsed,
      });
      onUpdated(updated);
      setNotice({ kind: "success", text: "Client saved." });
    } catch (err) {
      setNotice({
        kind: "error",
        text: err instanceof ApiError ? err.message : String(err),
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <SectionHead
        eyebrow="Configuration"
        title="Client settings"
        hint="Pause/resume automation and edit the client's context."
        right={
          <div className={styles.row}>
            <button
              type="button"
              className="sm"
              onClick={quickToggle}
              disabled={busy}
            >
              {client.configured ? "⏸ Pause" : "▶ Resume"}
            </button>
            <button
              type="button"
              className="sm ghost"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
            >
              {open ? "Close editor" : "Edit"}
            </button>
          </div>
        }
      />

      {notice ? (
        <div style={{ marginBottom: 12 }}>
          <Notice kind={notice.kind}>{notice.text}</Notice>
        </div>
      ) : null}

      {open ? (
        <form className={styles.editGrid} onSubmit={save}>
          <Field label="Name" htmlFor="ec-name">
            <input
              id="ec-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={busy}
            />
          </Field>
          <Field label="Website" htmlFor="ec-site">
            <input
              id="ec-site"
              type="url"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              disabled={busy}
            />
          </Field>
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
            configured (roles may run on schedule)
          </label>
          <Field label="Context (JSON object)" htmlFor="ec-ctx">
            <textarea
              id="ec-ctx"
              rows={14}
              value={context}
              onChange={(e) => setContext(e.target.value)}
              spellCheck={false}
              disabled={busy}
            />
          </Field>
          <div className={styles.row}>
            <button type="submit" className="primary" disabled={busy}>
              {busy ? <Spinner /> : null}
              {busy ? "Saving…" : "Save changes"}
            </button>
          </div>
        </form>
      ) : null}
    </Card>
  );
}
