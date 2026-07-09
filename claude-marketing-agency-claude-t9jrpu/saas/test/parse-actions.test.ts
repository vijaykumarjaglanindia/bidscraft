import { describe, it, expect } from "vitest";
import { parseActions } from "../src/engine/runner.js";

// parseActions turns the model's fenced ```actions block into structured rows
// that get inserted into the DB. It is the riskiest untested function in the
// codebase, so we pin its real behaviour and edge cases here.

const wrap = (body: string) => `Some report text.\n\n\`\`\`actions\n${body}\n\`\`\`\n`;

describe("parseActions", () => {
  it("returns [] when there is no actions block", () => {
    expect(parseActions("# A report with no actions")).toEqual([]);
  });

  it("parses a single action with a flat params object", () => {
    const out = parseActions(
      wrap(
        `- channel: google_ads\n  action: add_negative_keyword\n  params: { term: "cheap", match: phrase, level: shared_list }\n  risk: low`,
      ),
    );
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({
      channel: "google_ads",
      action: "add_negative_keyword",
      risk: "low",
    });
    expect(out[0].params).toEqual({
      term: "cheap",
      match: "phrase",
      level: "shared_list",
    });
  });

  it("parses multiple actions in one block", () => {
    const out = parseActions(
      wrap(
        `- channel: google_ads\n  action: add_negative_keyword\n  params: { term: "foo" }\n  risk: low\n- channel: meta\n  action: pause_ad\n  params: { adId: 123 }\n  risk: high`,
      ),
    );
    expect(out).toHaveLength(2);
    expect(out[1]).toMatchObject({ channel: "meta", action: "pause_ad", risk: "high" });
    // Numeric values are preserved as numbers, not stringified.
    expect(out[1].params).toEqual({ adId: 123 });
  });

  it("defaults risk to low when omitted", () => {
    const out = parseActions(
      wrap(`- channel: google_ads\n  action: add_negative_keyword\n  params: { term: "x" }`),
    );
    expect(out[0].risk).toBe("low");
  });

  it("skips entries missing channel or action", () => {
    const out = parseActions(
      wrap(`- channel: google_ads\n  params: { term: "x" }\n  risk: low`),
    );
    expect(out).toEqual([]);
  });

  it("does not truncate params on a brace inside a quoted value", () => {
    const out = parseActions(
      wrap(
        `- channel: google_ads\n  action: update_copy\n  params: { headline: "Save 50%} today", cta: buy }\n  risk: medium`,
      ),
    );
    expect(out).toHaveLength(1);
    expect(out[0].params.headline).toBe("Save 50%} today");
    expect(out[0].params.cta).toBe("buy");
  });

  it("handles an action with no params object", () => {
    const out = parseActions(
      wrap(`- channel: google_ads\n  action: enable_campaign\n  risk: low`),
    );
    expect(out).toHaveLength(1);
    expect(out[0].params).toEqual({});
  });

  it("preserves boolean values as booleans", () => {
    const out = parseActions(
      wrap(`- channel: meta\n  action: toggle\n  params: { enabled: true, paused: false }\n  risk: low`),
    );
    expect(out[0].params).toEqual({ enabled: true, paused: false });
  });
});
