import type { ChannelProvider, ActionToExecute, ConnectionRow } from "./types.js";
import { LiveNotConfiguredError } from "./types.js";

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
