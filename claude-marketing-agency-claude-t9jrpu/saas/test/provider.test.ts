import { describe, it, expect, beforeEach, afterEach } from "vitest";
import {
  resolveProvider,
  analysisModel,
  providerStatus,
  DEFAULT_MODEL,
} from "../src/engine/provider.js";

// Env keys the provider resolution reads.
const KEYS = [
  "ANALYSIS_PROVIDER",
  "ANALYSIS_MODEL",
  "ANTHROPIC_API_KEY",
  "CLAUDE_CODE_OAUTH_TOKEN",
  "ANTHROPIC_OAUTH_TOKEN",
  "AI_INTEGRATIONS_ANTHROPIC_API_KEY",
];

describe("analysis provider resolution", () => {
  const saved: Record<string, string | undefined> = {};

  beforeEach(() => {
    for (const k of KEYS) {
      saved[k] = process.env[k];
      delete process.env[k];
    }
  });
  afterEach(() => {
    for (const k of KEYS) {
      if (saved[k] === undefined) delete process.env[k];
      else process.env[k] = saved[k];
    }
  });

  it("auto: API key wins when present", () => {
    process.env.ANTHROPIC_API_KEY = "sk-ant-key";
    process.env.CLAUDE_CODE_OAUTH_TOKEN = "sk-ant-oat01-token";
    expect(resolveProvider()).toEqual({ kind: "api", configured: true });
  });

  it("auto: falls back to subscription token when no API key", () => {
    process.env.CLAUDE_CODE_OAUTH_TOKEN = "sk-ant-oat01-token";
    expect(resolveProvider()).toEqual({ kind: "subscription", configured: true });
  });

  it("auto: reports unconfigured when nothing is set", () => {
    expect(resolveProvider()).toEqual({ kind: "none", configured: false });
  });

  it("forced subscription is unconfigured without a token", () => {
    process.env.ANALYSIS_PROVIDER = "subscription";
    process.env.ANTHROPIC_API_KEY = "sk-ant-key"; // ignored when forced
    expect(resolveProvider()).toEqual({ kind: "subscription", configured: false });
  });

  it("forced api ignores a subscription token", () => {
    process.env.ANALYSIS_PROVIDER = "api";
    process.env.CLAUDE_CODE_OAUTH_TOKEN = "sk-ant-oat01-token";
    expect(resolveProvider()).toEqual({ kind: "api", configured: false });
  });

  it("model defaults to opus and is overridable", () => {
    expect(analysisModel()).toBe(DEFAULT_MODEL);
    process.env.ANALYSIS_MODEL = "claude-sonnet-5";
    expect(analysisModel()).toBe("claude-sonnet-5");
  });

  it("status is secret-free and reports the source", () => {
    process.env.CLAUDE_CODE_OAUTH_TOKEN = "sk-ant-oat01-supersecret";
    const status = providerStatus();
    expect(status.provider).toBe("subscription");
    expect(status.source).toBe("CLAUDE_CODE_OAUTH_TOKEN");
    expect(JSON.stringify(status)).not.toContain("supersecret");
  });
});
