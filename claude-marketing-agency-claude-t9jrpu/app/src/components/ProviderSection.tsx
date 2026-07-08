import { useCallback, useEffect, useState } from "react";
import { api, ApiError } from "../api";
import type { ProviderStatus, ProviderTest } from "../api";
import { Card, Notice, SectionHead, Spinner } from "./ui";
import panel from "./ProviderSection.module.css";

// Human labels for the resolved analysis backend.
const PROVIDER_LABEL: Record<ProviderStatus["provider"], string> = {
  api: "Claude API key",
  subscription: "Claude subscription (Pro / Max)",
  replit: "Replit AI Integrations",
  none: "Not configured",
};

const PROVIDER_HINT: Record<ProviderStatus["provider"], string> = {
  api: "Analysis is billed per token against your Anthropic API key.",
  subscription:
    "Analysis runs on your Claude Pro / Max plan via a setup token — no per-token API billing.",
  replit: "Using the Replit-provided Anthropic credentials.",
  none: "Set ANTHROPIC_API_KEY, or a Claude subscription token in CLAUDE_CODE_OAUTH_TOKEN.",
};

const OPERATOR_NOTICE =
  "The AI Engine is managed by the operator. Sign in with the operator (admin) " +
  "token to view or test which Claude backend runs your analysis.";

export function ProviderSection() {
  const [loading, setLoading] = useState(true);
  const [operator, setOperator] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [status, setStatus] = useState<ProviderStatus | null>(null);

  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<ProviderTest | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    setOperator(true);
    try {
      setStatus(await api.provider());
    } catch (err) {
      // 403 → a customer JWT hit the operator-only endpoint.
      if (err instanceof ApiError && err.status === 403) {
        setOperator(false);
      } else {
        setLoadError(err instanceof Error ? err.message : String(err));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function runTest() {
    setTesting(true);
    setTestResult(null);
    try {
      setTestResult(await api.testProvider());
    } catch (err) {
      setTestResult({
        ok: false,
        provider: status?.provider ?? "none",
        model: status?.model ?? "",
        error: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setTesting(false);
    }
  }

  if (loading) {
    return (
      <div className={panel.wrap}>
        <Spinner />
      </div>
    );
  }

  if (!operator) {
    return (
      <div className={panel.wrap}>
        <Notice kind="info">{OPERATOR_NOTICE}</Notice>
      </div>
    );
  }

  if (loadError || !status) {
    return (
      <div className={panel.wrap}>
        <Notice kind="error">
          Could not load the AI Engine status: {loadError ?? "unknown error"}{" "}
          <button
            type="button"
            className="sm ghost"
            onClick={() => void load()}
            style={{ marginLeft: 8 }}
          >
            Retry
          </button>
        </Notice>
      </div>
    );
  }

  const pill = status.configured ? "executed" : "failed";

  return (
    <div className={panel.wrap}>
      <Card>
        <SectionHead
          eyebrow="Analysis engine"
          title={PROVIDER_LABEL[status.provider]}
          hint={PROVIDER_HINT[status.provider]}
          right={
            <span className={`pill ${pill}`}>
              {status.configured ? "Configured" : "Not configured"}
            </span>
          }
        />

        <dl className={panel.metaGrid} style={{ marginTop: 12 }}>
          <div>
            <dt>Backend</dt>
            <dd>{PROVIDER_LABEL[status.provider]}</dd>
          </div>
          <div>
            <dt>Model</dt>
            <dd>
              <code>{status.model}</code>
            </dd>
          </div>
          <div>
            <dt>Credential source</dt>
            <dd>
              <code>{status.source}</code>
            </dd>
          </div>
          <div>
            <dt>Selection</dt>
            <dd>{status.forced ? "Forced (ANALYSIS_PROVIDER)" : "Auto"}</dd>
          </div>
        </dl>

        <div style={{ marginTop: 16, display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <button
            type="button"
            className="primary"
            onClick={() => void runTest()}
            disabled={testing || !status.configured}
          >
            {testing ? "Testing…" : "Test connection"}
          </button>
          <button
            type="button"
            className="sm ghost"
            onClick={() => void load()}
            disabled={loading}
          >
            Refresh
          </button>
          {testResult ? (
            <span className={`pill ${testResult.ok ? "executed" : "failed"}`}>
              {testResult.ok ? "Connection OK" : "Connection failed"}
            </span>
          ) : null}
        </div>

        {testResult && !testResult.ok ? (
          <div style={{ marginTop: 12 }}>
            <Notice kind="error">{testResult.error ?? "Unknown error"}</Notice>
          </div>
        ) : null}
        {testResult && testResult.ok ? (
          <div style={{ marginTop: 12 }}>
            <Notice kind="success">
              Authenticated with {PROVIDER_LABEL[status.provider]} — model{" "}
              <code>{testResult.model}</code> responded.
            </Notice>
          </div>
        ) : null}
      </Card>

      <Card className={panel.mt}>
        <SectionHead
          eyebrow="How to switch"
          title="Run analysis on your Claude subscription"
          hint="Use your Claude Pro / Max plan instead of paying per token."
        />
        <ol className={panel.steps}>
          <li>
            Install the Claude Code CLI and sign in with your Pro / Max account.
          </li>
          <li>
            Run <code>claude setup-token</code> and copy the{" "}
            <code>sk-ant-oat01-…</code> token it prints.
          </li>
          <li>
            Set <code>CLAUDE_CODE_OAUTH_TOKEN</code> to that token (and leave{" "}
            <code>ANTHROPIC_API_KEY</code> unset), then redeploy.
          </li>
          <li>
            Come back here and hit <strong>Test connection</strong> to confirm.
          </li>
        </ol>
        <Notice kind="warn">
          A personal Pro / Max plan is intended for your own use. For large
          multi-tenant customer volume, use an API key — a subscription can hit
          plan limits and Anthropic&apos;s usage terms.
        </Notice>
      </Card>
    </div>
  );
}
