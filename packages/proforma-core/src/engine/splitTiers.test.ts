import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { OVERRIDE_SPLITS, SPLIT_TIERS, tierForAnnualVolume } from "./splitTiers";

const here = (rel: string) => fileURLToPath(new URL(rel, import.meta.url));

describe("split tiers — the two copies cannot drift", () => {
  it("packages/proforma-core/src/engine/splitTiers.ts is byte-identical to supabase/functions/send-recap/splitTiers.ts", () => {
    const pkg = readFileSync(here("./splitTiers.ts"), "utf8");
    const deno = readFileSync(here("../../../../supabase/functions/send-recap/splitTiers.ts"), "utf8");
    expect(pkg).toBe(deno);
  });

  it("publishes exactly the three bands, boundaries in the upper band", () => {
    expect(SPLIT_TIERS.map(t => t.loPct)).toEqual([80, 85, 90]);
    expect(OVERRIDE_SPLITS).toEqual([80, 85, 90]);
    expect(tierForAnnualVolume(0).loPct).toBe(80);
    expect(tierForAnnualVolume(23_999_999).loPct).toBe(80);
    expect(tierForAnnualVolume(24_000_000).loPct).toBe(85);
    expect(tierForAnnualVolume(47_999_999).loPct).toBe(85);
    expect(tierForAnnualVolume(48_000_000).loPct).toBe(90);
    expect(tierForAnnualVolume(1e12).loPct).toBe(90);
  });
});
