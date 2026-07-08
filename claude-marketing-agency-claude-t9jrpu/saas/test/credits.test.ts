import { describe, it, expect } from "vitest";
import { creditsForUsage } from "../src/billing/credits.js";
import { publicPlans, getPlan, PLANS } from "../src/billing/plans.js";

describe("creditsForUsage", () => {
  it("floors at 1 credit for tiny usage", () => {
    expect(creditsForUsage({ input_tokens: 1, output_tokens: 1 })).toBe(1);
    expect(creditsForUsage({})).toBe(1);
    expect(creditsForUsage({ input_tokens: 0, output_tokens: 0 })).toBe(1);
  });

  it("scales with total tokens (ceil of total / 2000)", () => {
    // 10000 + 10000 = 20000 total → ceil(20000 / 2000) = 10
    expect(creditsForUsage({ input_tokens: 10_000, output_tokens: 10_000 })).toBe(10);
    // 2001 + 0 = 2001 → ceil(2001 / 2000) = 2
    expect(creditsForUsage({ input_tokens: 2001, output_tokens: 0 })).toBe(2);
    // exactly 2000 → 1
    expect(creditsForUsage({ input_tokens: 2000, output_tokens: 0 })).toBe(1);
  });

  it("tolerates null token fields", () => {
    expect(creditsForUsage({ input_tokens: null, output_tokens: 4000 })).toBe(2);
  });
});

describe("plans", () => {
  it("excludes the free plan from the public view", () => {
    const keys = publicPlans().map((p) => p.key);
    expect(keys).not.toContain("free");
    expect(keys).toContain("pro");
  });

  it("never leaks stripePriceId in the public view", () => {
    for (const p of publicPlans()) {
      expect(p).not.toHaveProperty("stripePriceId");
      expect(p).toHaveProperty("purchasable");
    }
  });

  it("getPlan resolves known keys and returns undefined for unknown", () => {
    expect(getPlan("pro")?.name).toBe("Pro");
    expect(getPlan("free")?.key).toBe("free");
    expect(getPlan("does-not-exist")).toBeUndefined();
  });

  it("public view exposes exactly the non-free plans", () => {
    expect(publicPlans()).toHaveLength(PLANS.filter((p) => p.key !== "free").length);
  });
});
