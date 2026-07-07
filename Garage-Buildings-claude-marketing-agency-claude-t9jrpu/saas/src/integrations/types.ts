// Shared types for ad-platform execution. The executor (routes/api.ts) hands an
// approved action + the client's connection to a ChannelProvider, which either
// simulates the change (default, safe) or performs the live API call once
// credentials are wired.

export interface ActionToExecute {
  id: number;
  clientId: number;
  channel: string; // google_ads | meta | tiktok | linkedin
  action: string; // must be in the provider's allowed set (mirrors ACTION_POLICY)
  params: Record<string, unknown>;
  risk: string;
}

export interface ConnectionRow {
  id: number;
  provider: string;
  status: string; // disconnected | read_only | write_enabled | error
  externalAccountId: string | null;
}

export type ExecStatus = "executed" | "simulated" | "blocked" | "failed";

export interface ExecOutcome {
  ok: boolean;
  status: ExecStatus;
  message: string;
  providerRef?: string; // id returned by the platform (or a simulated one)
}

export interface ChannelProvider {
  channel: string;
  // Action types this channel may perform, mirroring ACTION_POLICY tiers.
  allowedActions: Set<string>;
  // Perform the real platform mutation. Throws LiveNotConfiguredError until the
  // provider's credentials/SDK are wired. Only called for write_enabled
  // connections when SIMULATE_EXECUTION=false.
  live(action: ActionToExecute, connection: ConnectionRow): Promise<{ providerRef?: string }>;
}

export class LiveNotConfiguredError extends Error {
  constructor(channel: string) {
    super(
      `live ${channel} write API is not configured — set its credentials in ` +
        `src/integrations/${channel}.ts, or keep SIMULATE_EXECUTION=true`,
    );
    this.name = "LiveNotConfiguredError";
  }
}
