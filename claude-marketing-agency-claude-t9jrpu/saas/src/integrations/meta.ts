import type { ChannelProvider, ActionToExecute, ConnectionRow } from "./types.js";
import { LiveNotConfiguredError } from "./types.js";

// Meta (Facebook/Instagram) Marketing API write integration. Allowed actions
// mirror the ACTION_POLICY Meta rows. live() needs a system-user access token
// per client (stored on the connection); until META_APP_ID/SECRET are set it
// throws and the executor falls back to simulation.

function liveConfigured(): boolean {
  return Boolean(process.env.META_APP_ID && process.env.META_APP_SECRET);
}

export const meta: ChannelProvider = {
  channel: "meta",
  allowedActions: new Set([
    "pause_ad",
    "upload_ad_variant",
    "duplicate_winning_ad",
    "create_audience",
    "adjust_budget",
    "enable_paused_ad",
  ]),
  async live(_action: ActionToExecute, connection: ConnectionRow) {
    if (!liveConfigured() || !connection.externalAccountId) {
      throw new LiveNotConfiguredError("meta");
    }
    // TODO: call the Meta Marketing API with this connection's token; new ads
    // always created paused; enforce ACTION_POLICY bounds server-side.
    throw new LiveNotConfiguredError("meta");
  },
};
