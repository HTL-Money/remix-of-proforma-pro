import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { PF_BRAND, PF_PALETTE, type PfColorName } from "./tokens";

const here = (rel: string) => fileURLToPath(new URL(rel, import.meta.url));
const css = readFileSync(here("./tokens.css"), "utf8");
const emailTemplate = readFileSync(here("../../../supabase/functions/send-recap/template.ts"), "utf8");

/** `#13294B` → `"19 41 75"`, the channel form `tokens.css` stores. */
function hexToRgbChannels(hex: string): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) throw new Error(`Not a 6-digit hex colour: ${hex}`);
  const n = parseInt(m[1], 16);
  return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`;
}

/** `--pf-name: r g b;` pairs inside the `:root { … }` block of tokens.css. */
function coloursIn(block: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of block.matchAll(/--pf-([a-z0-9-]+):\s*(\d{1,3} \d{1,3} \d{1,3});/g)) out[m[1]] = m[2];
  return out;
}

const NAMES = Object.keys(PF_PALETTE) as PfColorName[];

describe("tokens.css mirrors tokens.ts", () => {
  it("converts hex to the channel form", () => {
    expect(hexToRgbChannels("#13294B")).toBe("19 41 75");
    expect(hexToRgbChannels("ffffff")).toBe("255 255 255");
    expect(() => hexToRgbChannels("#fff")).toThrow();
  });

  it("every token is present with the same value, and nothing extra", () => {
    const open = css.indexOf("{", css.indexOf(":root"));
    const vars = coloursIn(css.slice(open + 1, css.indexOf("}", open)));
    for (const name of NAMES) expect(vars[name], `--pf-${name}`).toBe(hexToRgbChannels(PF_PALETTE[name]));
    expect(Object.keys(vars).sort()).toEqual([...NAMES].sort());
  });
});

describe("the recap email's BRAND is the same palette", () => {
  // template.ts is Deno and cannot import this package, so it carries the hex
  // literals. Edit both, or this fails.
  const literal = (name: string) => {
    const m = new RegExp(`const ${name} = "(#[0-9a-fA-F]{6})";`).exec(emailTemplate);
    expect(m, `template.ts declares const ${name}`).not.toBeNull();
    return m![1].toLowerCase();
  };

  it.each([
    ["NAVY", PF_BRAND.navy],
    ["GREEN", PF_BRAND.green],
    ["MINT", PF_BRAND.mint],
    ["GRAY_BG", PF_BRAND.grayBg],
    ["GRAY_DARK", PF_BRAND.grayDark],
    ["GRAY_MID", PF_BRAND.grayMid],
  ])("%s", (name, expected) => {
    expect(literal(name)).toBe(expected.toLowerCase());
  });
});
