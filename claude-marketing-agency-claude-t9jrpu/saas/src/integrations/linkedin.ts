import type { ChannelProvider, ActionToExecute, ConnectionRow } from "./types.js";
import { LiveNotConfiguredError } from "./types.js";

// LinkedIn Ads write integration. Per ACTION_POLICY, same limited LOW-tier
// actions as Meta/TikTok and only with a write-capable connection.

function liveConfigured(): boolean {
  return Boolean(process.env.LINKEDIN_CLIENT_ID && process.env.LINKEDIN_CLIENT_SECRET);
}

export const linkedin: ChannelProvider = {
  channel: "linkedin",
  allowedActions: new Set(["pause_ad", "upload_ad_variant"]),
  async live(_action: ActionToExecute, connection: ConnectionRow) {
    if (!liveConfigured() || !connection.externalAccountId) {
      throw new LiveNotConfiguredError("linkedin");
    }
    throw new LiveNotConfiguredError("linkedin");
  },
};
