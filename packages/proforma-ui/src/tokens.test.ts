import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { PF_BRAND, PF_DARK, PF_LIGHT, hexToRgbChannels, type PfColorName } from "./tokens";

const here = (rel: string) => fileURLToPath(new URL(rel, import.meta.url));
const css = readFileSync(here("./tokens.css"), "utf8");
const emailTemplate = readFileSync(here("../../../supabase/functions/send-recap/template.ts"), "utf8");

/** `--pf-name: r g b;` pairs inside one `{ … }` block of tokens.css. */
function coloursIn(block: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of block.matchAll(/--pf-([a-z0-9-]+):\s*(\d{1,3} \d{1,3} \d{1,3});/g)) out[m[1]] = m[2];
  return out;
}

function block(selector: string): string {
  const start = css.indexOf(selector);
  expect(start, `tokens.css has a ${selector} block`).toBeGreaterThan(-1);
  const open = css.indexOf("{", start);
  const close = css.indexOf("}", open);
  return css.slice(open + 1, close);
}

const NAMES = Object.keys(PF_LIGHT) as PfColorName[];

describe("tokens.css mirrors tokens.ts", () => {
  it("converts hex to the channel form", () => {
    expect(hexToRgbChannels("#13294B")).toBe("19 41 75");
    expect(hexToRgbChannels("ffffff")).toBe("255 255 255");
    expect(() => hexToRgbChannels("#fff")).toThrow();
  });

  it("light theme: every token present with the same value", () => {
    const light = coloursIn(block(":root"));
    for (const name of NAMES) expect(light[name], `--pf-${name} (light)`).toBe(hexToRgbChannels(PF_LIGHT[name]));
    expect(Object.keys(light).sort()).toEqual([...NAMES].sort());
  });

  it("dark theme: every token present with the same value", () => {
    const dark = coloursIn(block('[data-pf-theme="dark"]'));
    for (const name of NAMES) expect(dark[name], `--pf-${name} (dark)`).toBe(hexToRgbChannels(PF_DARK[name]));
    expect(Object.keys(dark).sort()).toEqual([...NAMES].sort());
  });

  it("dark and light define the same set of names", () => {
    expect(Object.keys(PF_DARK).sort()).toEqual([...NAMES].sort());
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
