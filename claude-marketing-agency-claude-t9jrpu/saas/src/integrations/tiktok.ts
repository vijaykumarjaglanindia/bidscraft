import type { ChannelProvider, ActionToExecute, ConnectionRow } from "./types.js";
import { LiveNotConfiguredError } from "./types.js";

// TikTok Ads write integration. Per ACTION_POLICY, TikTok gets the same limited
// LOW-tier actions as Meta and only when a write-capable connection exists.

function liveConfigured(): boolean {
  return Boolean(process.env.TIKTOK_APP_ID && process.env.TIKTOK_APP_SECRET);
}

export const tiktok: ChannelProvider = {
  channel: "tiktok",
  allowedActions: new Set(["pause_ad", "upload_ad_variant"]),
  async live(_action: ActionToExecute, connection: ConnectionRow) {
    if (!liveConfigured() || !connection.externalAccountId) {
      throw new LiveNotConfiguredError("tiktok");
    }
    throw new LiveNotConfiguredError("tiktok");
  },
};
