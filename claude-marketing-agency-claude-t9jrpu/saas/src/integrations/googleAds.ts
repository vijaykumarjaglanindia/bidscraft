import type { ChannelProvider, ActionToExecute, ConnectionRow } from "./types.js";
import { LiveNotConfiguredError } from "./types.js";
import { accessTokenFromRefresh } from "./googleOAuth.js";

// Google Ads write integration. Allowed actions mirror the ACTION_POLICY LOW +
// MEDIUM tiers for Google. The live() method is where the Google Ads API
// (google-ads-api / REST v17+) call goes; it needs a developer token, OAuth
// client, and the client's refresh token (from the connection). Until those
// env vars are present it throws so the executor records a clear failure and
// SIMULATE_EXECUTION stays the safe default.

function liveConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_ADS_DEVELOPER_TOKEN &&
      process.env.GOOGLE_ADS_CLIENT_ID &&
      process.env.GOOGLE_ADS_CLIENT_SECRET,
  );
}

export const googleAds: ChannelProvider = {
  channel: "google_ads",
  allowedActions: new Set([
    "add_negative_keyword",
    "pause_keyword",
    "pause_ad",
    "upload_rsa",
    "add_exact_keyword",
    "adjust_budget",
    "adjust_tcpa",
    "enable_paused_ad",
  ]),
  async live(_action: ActionToExecute, connection: ConnectionRow) {
    if (!liveConfigured() || !connection.externalAccountId) {
      throw new LiveNotConfiguredError("google_ads");
    }
    // TODO: instantiate the Google Ads client with the developer token + this
    // connection's refresh token, then mutate per _action.action / _action.params.
    // Enforce ACTION_POLICY bounds here too (never trust the queue row alone).
    throw new LiveNotConfiguredError("google_ads");
  },
};

// ---------------------------------------------------------------------------
// Live READ — pull the search-terms report so data-driven roles get real
// numbers without a CSV upload. Requires GOOGLE_ADS_DEVELOPER_TOKEN plus the
// connection's decrypted refresh token and its externalAccountId (the Google
// Ads customer id, digits only).
// ---------------------------------------------------------------------------

const API_VERSION = "v17";

const SEARCH_TERMS_GAQL = `
  SELECT
    search_term_view.search_term,
    segments.keyword.info.text,
    campaign.name,
    metrics.clicks,
    metrics.cost_micros,
    metrics.conversions
  FROM search_term_view
  WHERE segments.date DURING LAST_30_DAYS
  ORDER BY metrics.cost_micros DESC
  LIMIT 500
`;

interface SearchTermRow {
  searchTermView?: { searchTerm?: string };
  segments?: { keyword?: { info?: { text?: string } } };
  campaign?: { name?: string };
  metrics?: { clicks?: string; costMicros?: string; conversions?: number };
}

// Returns a CSV string in the shape the search-terms role expects, or null if
// live read isn't configured for this connection.
export async function readSearchTermsCsv(
  connection: ConnectionRow,
  refreshToken: string,
): Promise<string | null> {
  const devToken = process.env.GOOGLE_ADS_DEVELOPER_TOKEN;
  const customerId = connection.externalAccountId?.replace(/\D/g, "");
  if (!devToken || !customerId) return null;

  const accessToken = await accessTokenFromRefresh(refreshToken);
  const headers: Record<string, string> = {
    Authorization: `Bearer ${accessToken}`,
    "developer-token": devToken,
    "Content-Type": "application/json",
  };
  // Manager (MCC) accounts must pass login-customer-id.
  if (process.env.GOOGLE_ADS_LOGIN_CUSTOMER_ID) {
    headers["login-customer-id"] = process.env.GOOGLE_ADS_LOGIN_CUSTOMER_ID.replace(/\D/g, "");
  }

  const res = await fetch(
    `https://googleads.googleapis.com/${API_VERSION}/customers/${customerId}/googleAds:searchStream`,
    { method: "POST", headers, body: JSON.stringify({ query: SEARCH_TERMS_GAQL }) },
  );
  if (!res.ok) {
    throw new Error(`Google Ads searchStream failed: ${res.status} ${await res.text()}`);
  }

  // searchStream returns an array of batches, each with `results`.
  const batches = (await res.json()) as Array<{ results?: SearchTermRow[] }>;
  const rows = batches.flatMap((b) => b.results ?? []);
  const header = "search_term,matched_keyword,campaign,clicks,cost,conversions";
  const csv = rows.map((r) => {
    const cost = r.metrics?.costMicros ? Number(r.metrics.costMicros) / 1_000_000 : 0;
    const cells = [
      r.searchTermView?.searchTerm ?? "",
      r.segments?.keyword?.info?.text ?? "",
      r.campaign?.name ?? "",
      r.metrics?.clicks ?? "0",
      cost.toFixed(2),
      String(r.metrics?.conversions ?? 0),
    ].map((c) => `"${String(c).replace(/"/g, '""')}"`);
    return cells.join(",");
  });
  return [header, ...csv].join("\n");
}
