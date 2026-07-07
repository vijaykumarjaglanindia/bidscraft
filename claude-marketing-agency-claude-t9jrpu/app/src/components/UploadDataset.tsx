import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { api, ApiError } from "../api";
import type { DatasetKind } from "../types";
import { Card, Field, Notice, SectionHead, Spinner } from "./ui";
import styles from "./panel.module.css";

const KINDS: DatasetKind[] = [
  "search_terms",
  "campaigns",
  "asset_groups",
  "meta_ads",
  "other",
];

export function UploadDataset({ clientId }: { clientId: number }) {
  const [kind, setKind] = useState<DatasetKind>("search_terms");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<
    { kind: "success" | "error"; text: string } | null
  >(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setStatus(null);
    if (!file) {
      setStatus({ kind: "error", text: "Choose a CSV file to upload." });
      return;
    }
    setBusy(true);
    try {
      const res = await api.uploadDataset(clientId, file, kind);
      setStatus({
        kind: "success",
        text: `Uploaded “${res.filename}” as ${res.kind} (dataset #${res.id}).`,
      });
      setFile(null);
      if (fileRef.current) fileRef.current.value = "";
    } catch (err) {
      setStatus({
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
        eyebrow="Data"
        title="Upload dataset"
        hint="CSV fallback data for the data-driven roles (Google Ads / Meta exports)."
      />
      <form className={styles.uploadRow} onSubmit={submit}>
        <Field label="Kind" htmlFor="ds-kind">
          <select
            id="ds-kind"
            className={styles.selectInline}
            value={kind}
            onChange={(e) => setKind(e.target.value as DatasetKind)}
            disabled={busy}
          >
            {KINDS.map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>
        </Field>
        <Field label="CSV file" htmlFor="ds-file">
          <input
            id="ds-file"
            ref={fileRef}
            type="file"
            accept=".csv,text/csv"
            className={styles.fileInput}
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            disabled={busy}
          />
        </Field>
        <button type="submit" disabled={busy}>
          {busy ? <Spinner /> : null}
          {busy ? "Uploading…" : "Upload"}
        </button>
      </form>
      {status ? (
        <div style={{ marginTop: 12 }}>
          <Notice kind={status.kind}>{status.text}</Notice>
        </div>
      ) : null}
    </Card>
  );
}
