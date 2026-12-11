/**
 * Design tokens — the one place the Hometown Lending palette is written down.
 *
 * `tokens.css` carries the same values as `--pf-*` custom properties (RGB
 * channels, so Tailwind's alpha modifiers work), and the recap email's
 * `BRAND` object in `supabase/functions/send-recap/template.ts` carries the
 * hex values a Deno function cannot import. `tokens.test.ts` fails if any of
 * the three drift.
 */

export type PfColorName =
  | "canvas"
  | "surface"
  | "surface-2"
  | "border"
  | "border-strong"
  | "ink"
  | "ink-muted"
  | "ink-subtle"
  | "primary"
  | "primary-hover"
  | "primary-fg"
  | "primary-soft"
  | "accent"
  | "accent-hover"
  | "accent-fg"
  | "accent-soft"
  | "mint"
  | "info"
  | "warning"
  | "warning-soft"
  | "danger"
  | "danger-soft"
  | "ring";

export type PfPalette = Record<PfColorName, string>;

/** Light theme — the brand as it appears on paper, in the app and in email. */
export const PF_LIGHT: PfPalette = {
  canvas: "#F2F2F2",
  surface: "#FFFFFF",
  "surface-2": "#F7F7F7",
  border: "#D6D6D6",
  "border-strong": "#B3B3B3",
  ink: "#1A1A1A",
  "ink-muted": "#4A4A4A",
  "ink-subtle": "#7A7A7A",
  // Deep navy — Hometown Lending's primary colour.
  primary: "#13294B",
  "primary-hover": "#0E1F3A",
  "primary-fg": "#FFFFFF",
  "primary-soft": "#ECF0F6",
  // HTL green — the one accent, used for the gain and for primary actions
  // that advance the recruit (send, continue).
  accent: "#4F8F77",
  "accent-hover": "#427A65",
  "accent-fg": "#FFFFFF",
  "accent-soft": "#D5ECE2",
  // Light mint — highlights on navy surfaces (email bars, chart series).
  mint: "#6FBF9E",
  // Soft blue — informational, never for actions.
  info: "#8DA8D1",
  warning: "#B45309",
  "warning-soft": "#FEF3C7",
  danger: "#B91C1C",
  "danger-soft": "#FEE2E2",
  ring: "#4F8F77",
};

/**
 * Dark theme. Not switched on anywhere in v1 — it exists so the tokens are
 * proven dark-ready (the /design page has a toggle) and a host that runs dark
 * can set `data-pf-theme="dark"` on any ancestor.
 */
export const PF_DARK: PfPalette = {
  canvas: "#0B1322",
  surface: "#121F38",
  "surface-2": "#1A2A48",
  border: "#2A3B5C",
  "border-strong": "#3D5280",
  ink: "#F2F4F8",
  "ink-muted": "#B7C0D1",
  "ink-subtle": "#8391A8",
  primary: "#E6ECF5",
  "primary-hover": "#FFFFFF",
  "primary-fg": "#13294B",
  "primary-soft": "#1F3358",
  accent: "#6FBF9E",
  "accent-hover": "#8ACDB2",
  "accent-fg": "#0B1322",
  "accent-soft": "#1C3A33",
  mint: "#6FBF9E",
  info: "#8DA8D1",
  warning: "#F5B544",
  "warning-soft": "#3A2A0C",
  danger: "#F08A8A",
  "danger-soft": "#3F1414",
  ring: "#6FBF9E",
};

export const PF_FONTS = {
  sans: '"Inter", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  display: '"Playfair Display", Georgia, "Times New Roman", serif',
} as const;

export const PF_RADIUS = {
  sm: "0.25rem",
  md: "0.5rem",
  lg: "0.75rem",
  xl: "1rem",
} as const;

/**
 * The recap email's palette, named the way `template.ts` names it. The email
 * is HTML with inline hex colours, so it reads these as literals; the test
 * keeps the literals equal to this.
 */
export const PF_BRAND = {
  navy: PF_LIGHT.primary,
  green: PF_LIGHT.accent,
  mint: PF_LIGHT.mint,
  grayBg: PF_LIGHT.canvas,
  grayDark: PF_LIGHT["ink-muted"],
  grayMid: PF_LIGHT["ink-subtle"],
} as const;

/** `#13294B` → `"19 41 75"`, the channel form `tokens.css` stores. */
export function hexToRgbChannels(hex: string): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) throw new Error(`Not a 6-digit hex colour: ${hex}`);
  const n = parseInt(m[1], 16);
  return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`;
}

/** Read a token at runtime (e.g. for a canvas chart) with its hex fallback. */
export function pfColor(name: PfColorName, el?: Element | null): string {
  if (typeof window === "undefined" || typeof getComputedStyle !== "function") return PF_LIGHT[name];
  const target = el ?? document.documentElement;
  const channels = getComputedStyle(target).getPropertyValue(`--pf-${name}`).trim();
  return channels ? `rgb(${channels})` : PF_LIGHT[name];
}
