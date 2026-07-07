import type { ActionToExecute, ConnectionRow, ChannelProvider, ExecOutcome } from "./types.js";
import { googleAds } from "./googleAds.js";
import { meta } from "./meta.js";
import { tiktok } from "./tiktok.js";
import { linkedin } from "./linkedin.js";

const PROVIDERS: Record<string, ChannelProvider> = {
  google_ads: googleAds,
  meta,
  tiktok,
  linkedin,
};

// Default to simulation so approved actions can be exercised end-to-end without
// touching a live ad account. Flip SIMULATE_EXECUTION=false only once a
// provider's credentials are wired and you intend real writes.
export function simulationMode(): boolean {
  return process.env.SIMULATE_EXECUTION !== "false";
}

// Execute one approved action against its channel. Enforces, in order:
// known channel → action allowed for that channel (ACTION_POLICY) → a
// write-enabled connection exists → then simulate or perform the live call.
// Never throws; always returns an outcome the caller records on the action.
export async function executeAction(
  action: ActionToExecute,
  connection: ConnectionRow | undefined,
): Promise<ExecOutcome> {
  const provider = PROVIDERS[action.channel];
  if (!provider) {
    return { ok: false, status: "blocked", message: `no integration for channel '${action.channel}'` };
  }
  if (!provider.allowedActions.has(action.action)) {
    return {
      ok: false,
      status: "blocked",
      message: `action '${action.action}' is not permitted on ${action.channel} by ACTION_POLICY`,
    };
  }
  if (!connection || connection.status !== "write_enabled") {
    return {
      ok: false,
      status: "blocked",
      message: `no write-enabled ${action.channel} connection for this client — connect and enable writes first`,
    };
  }

  if (simulationMode()) {
    return {
      ok: true,
      status: "simulated",
      message: `simulated ${action.action} on ${action.channel} (account ${connection.externalAccountId ?? "n/a"}). Set SIMULATE_EXECUTION=false to apply for real.`,
      providerRef: `sim-${action.id}`,
    };
  }

  try {
    const { providerRef } = await provider.live(action, connection);
    return {
      ok: true,
      status: "executed",
      message: `applied ${action.action} on ${action.channel}`,
      providerRef,
    };
  } catch (err) {
    return {
      ok: false,
      status: "failed",
      message: err instanceof Error ? err.message : String(err),
    };
  }
}
