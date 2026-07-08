import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { executeAction } from "../src/integrations/index.js";
import type { ActionToExecute, ConnectionRow } from "../src/integrations/types.js";

function action(overrides: Partial<ActionToExecute> = {}): ActionToExecute {
  return {
    id: 1,
    clientId: 1,
    channel: "google_ads",
    action: "add_negative_keyword",
    params: {},
    risk: "low",
    ...overrides,
  };
}

function writeEnabledConn(overrides: Partial<ConnectionRow> = {}): ConnectionRow {
  return {
    id: 1,
    provider: "google_ads",
    status: "write_enabled",
    externalAccountId: "1234567890",
    ...overrides,
  };
}

describe("executeAction", () => {
  const originalSim = process.env.SIMULATE_EXECUTION;
  // Google Ads live() would throw LiveNotConfiguredError without creds; make
  // sure no ambient creds leak in and change the "failed" expectation.
  const googleEnvKeys = [
    "GOOGLE_ADS_DEVELOPER_TOKEN",
    "GOOGLE_ADS_CLIENT_ID",
    "GOOGLE_ADS_CLIENT_SECRET",
  ] as const;
  const originalGoogle: Record<string, string | undefined> = {};

  beforeEach(() => {
    for (const k of googleEnvKeys) {
      originalGoogle[k] = process.env[k];
      delete process.env[k];
    }
  });

  afterEach(() => {
    if (originalSim === undefined) delete process.env.SIMULATE_EXECUTION;
    else process.env.SIMULATE_EXECUTION = originalSim;
    for (const k of googleEnvKeys) {
      if (originalGoogle[k] === undefined) delete process.env[k];
      else process.env[k] = originalGoogle[k]!;
    }
  });

  it("blocks an unknown channel", async () => {
    const out = await executeAction(action({ channel: "unknown_channel" }), writeEnabledConn());
    expect(out.status).toBe("blocked");
    expect(out.ok).toBe(false);
  });

  it("blocks an action not in the channel's allowedActions", async () => {
    const out = await executeAction(action({ action: "delete_account" }), writeEnabledConn());
    expect(out.status).toBe("blocked");
    expect(out.ok).toBe(false);
  });

  it("blocks when the connection is missing", async () => {
    const out = await executeAction(action(), undefined);
    expect(out.status).toBe("blocked");
    expect(out.ok).toBe(false);
  });

  it("blocks when the connection is not write_enabled", async () => {
    const out = await executeAction(action(), writeEnabledConn({ status: "read_only" }));
    expect(out.status).toBe("blocked");
    expect(out.ok).toBe(false);
  });

  it("simulates when SIMULATE_EXECUTION is unset", async () => {
    delete process.env.SIMULATE_EXECUTION;
    const out = await executeAction(action(), writeEnabledConn());
    expect(out).toMatchObject({ ok: true, status: "simulated" });
  });

  it("simulates when SIMULATE_EXECUTION is 'true'", async () => {
    process.env.SIMULATE_EXECUTION = "true";
    const out = await executeAction(action(), writeEnabledConn());
    expect(out).toMatchObject({ ok: true, status: "simulated" });
  });

  it("fails (LiveNotConfigured) when SIMULATE_EXECUTION='false' and no creds", async () => {
    process.env.SIMULATE_EXECUTION = "false";
    const out = await executeAction(action(), writeEnabledConn());
    expect(out.ok).toBe(false);
    expect(out.status).toBe("failed");
  });
});
