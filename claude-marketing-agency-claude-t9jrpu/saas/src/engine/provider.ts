import Anthropic from "@anthropic-ai/sdk";

// Single source of truth for the Claude client used by every analysis path
// (role runs and account chat). The platform can talk to Claude two ways:
//
//   • "api"          — a standard Anthropic API key (ANTHROPIC_API_KEY),
//                      billed per token. The reliable, fully-supported path.
//   • "subscription" — a Claude Pro / Max subscription OAuth token generated
//                      with `claude setup-token`, sent as a Bearer token with
//                      the oauth beta header. Lets a solo operator run the tool
//                      on their existing plan instead of paying per token.
//
// Pick one with ANALYSIS_PROVIDER=api|subscription, or leave it on "auto"
// (default): an API key wins when present, otherwise a subscription token is
// used, otherwise the Replit AI Integrations fallback, otherwise unconfigured.

export type ProviderKind = "api" | "subscription" | "replit" | "none";

const OAUTH_BETA = "oauth-2025-04-20";

export const DEFAULT_MODEL = "claude-opus-4-8";

// Which model the analysis runs on. Overridable so operators on a subscription
// (or anyone watching cost/latency) can drop to Sonnet/Haiku without a rebuild.
export function analysisModel(): string {
  return process.env.ANALYSIS_MODEL?.trim() || DEFAULT_MODEL;
}

function subscriptionToken(): string | undefined {
  return (
    process.env.CLAUDE_CODE_OAUTH_TOKEN?.trim() ||
    process.env.ANTHROPIC_OAUTH_TOKEN?.trim() ||
    undefined
  );
}

function apiKey(): string | undefined {
  return process.env.ANTHROPIC_API_KEY?.trim() || undefined;
}

function replitConfigured(): boolean {
  return Boolean(process.env.AI_INTEGRATIONS_ANTHROPIC_API_KEY);
}

// Resolve which provider a request should use, honouring an explicit override
// and falling back sensibly. `configured` is false only when nothing at all is
// set up — the server still boots so the rest of the app works.
export function resolveProvider(): { kind: ProviderKind; configured: boolean } {
  const forced = process.env.ANALYSIS_PROVIDER?.trim().toLowerCase();

  if (forced === "subscription") {
    return { kind: "subscription", configured: Boolean(subscriptionToken()) };
  }
  if (forced === "api") {
    return { kind: "api", configured: Boolean(apiKey()) };
  }

  // auto (default): API key → subscription → Replit → none.
  if (apiKey()) return { kind: "api", configured: true };
  if (subscriptionToken()) return { kind: "subscription", configured: true };
  if (replitConfigured()) return { kind: "replit", configured: true };
  return { kind: "none", configured: false };
}

let cached: { signature: string; client: Anthropic } | null = null;

// Bound every Claude request so a hung upstream call can't hang a run (or, for
// cron, a whole tick) indefinitely, and let the SDK transparently retry the
// transient failures (429/500/network) that would otherwise lose a run. Both
// are tunable via env for slow models / flaky links.
function requestTimeoutMs(): number {
  const n = Number(process.env.ANALYSIS_TIMEOUT_MS);
  return Number.isFinite(n) && n > 0 ? n : 300_000; // 5 min default
}
function maxRetries(): number {
  const n = Number(process.env.ANALYSIS_MAX_RETRIES);
  return Number.isFinite(n) && n >= 0 ? n : 2;
}

function buildClient(kind: ProviderKind): Anthropic {
  const common = { timeout: requestTimeoutMs(), maxRetries: maxRetries() };
  if (kind === "subscription") {
    const token = subscriptionToken();
    return new Anthropic({
      ...common,
      apiKey: null,
      authToken: token ?? "not-configured",
      // Claude subscription (OAuth) tokens require this beta header.
      defaultHeaders: { "anthropic-beta": OAUTH_BETA },
    });
  }
  if (kind === "replit") {
    return new Anthropic({
      ...common,
      apiKey: process.env.AI_INTEGRATIONS_ANTHROPIC_API_KEY ?? "not-configured",
      baseURL: process.env.AI_INTEGRATIONS_ANTHROPIC_BASE_URL,
    });
  }
  // "api" and "none" both go through the standard key path. When the key is
  // absent the client still constructs; the first request fails with a clear
  // auth error rather than crashing the server at boot.
  return new Anthropic(apiKey() ? common : { ...common, apiKey: "not-configured" });
}

// The shared Claude client for the resolved provider. Memoized, but keyed on a
// signature of the relevant env so a changed configuration (e.g. in tests or a
// hot reload) rebuilds it rather than serving a stale client.
export function getClient(): Anthropic {
  const { kind } = resolveProvider();
  const signature = [
    kind,
    apiKey() ? "k" : "-",
    subscriptionToken() ? "t" : "-",
    process.env.AI_INTEGRATIONS_ANTHROPIC_BASE_URL ?? "",
  ].join("|");
  if (!cached || cached.signature !== signature) {
    cached = { signature, client: buildClient(kind) };
  }
  return cached.client;
}

// For tests / config changes: drop the memoized client.
export function resetProviderCache(): void {
  cached = null;
}

// A safe, secret-free snapshot of the analysis configuration for the operator
// status endpoint and the startup log.
export function providerStatus(): {
  provider: ProviderKind;
  configured: boolean;
  model: string;
  source:
    | "ANTHROPIC_API_KEY"
    | "CLAUDE_CODE_OAUTH_TOKEN"
    | "AI_INTEGRATIONS_ANTHROPIC_API_KEY"
    | "none";
  forced: boolean;
} {
  const { kind, configured } = resolveProvider();
  const source =
    kind === "api"
      ? ("ANTHROPIC_API_KEY" as const)
      : kind === "subscription"
        ? ("CLAUDE_CODE_OAUTH_TOKEN" as const)
        : kind === "replit"
          ? ("AI_INTEGRATIONS_ANTHROPIC_API_KEY" as const)
          : ("none" as const);
  return {
    provider: kind,
    configured,
    model: analysisModel(),
    source,
    forced: Boolean(process.env.ANALYSIS_PROVIDER?.trim()),
  };
}

// Live one-token ping to confirm the resolved provider actually authenticates.
// Never throws — returns a structured result for the status endpoint.
export async function testProvider(): Promise<{
  ok: boolean;
  provider: ProviderKind;
  model: string;
  error?: string;
}> {
  const { kind, configured } = resolveProvider();
  const model = analysisModel();
  if (!configured) {
    return { ok: false, provider: kind, model, error: "no credentials configured" };
  }
  try {
    await getClient().messages.create({
      model,
      max_tokens: 1,
      messages: [{ role: "user", content: "ping" }],
    });
    return { ok: true, provider: kind, model };
  } catch (err) {
    return {
      ok: false,
      provider: kind,
      model,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}
