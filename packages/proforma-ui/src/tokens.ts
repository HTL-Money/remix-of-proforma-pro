/**
 * Design tokens — the one place the Hometown Lending palette is written down.
 *
 * `tokens.css` carries the same values as `--pf-*` custom properties (RGB
 * channels, so Tailwind's alpha modifiers work), and the recap email's
 * `BRAND` constants in `supabase/functions/send-recap/template.ts` carry the
 * hex values a Deno function cannot import. `tokens.test.ts` fails if any of
 * the three drift.
 *
 * There is one palette. The names are semantic (surface, ink, primary-fg…)
 * rather than literal, so a host that runs dark overrides the variables on
 * `.pf-root` and every component follows; nothing here switches a theme.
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

/** The brand as it appears on paper, in the app and in email. */
export const PF_PALETTE: PfPalette = {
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
  // Light mint — highlights on navy surfaces (email bars, the hero card).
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
 * The recap email's palette, named the way `template.ts` names it. The email
 * is HTML with inline hex colours, so it reads these as literals; the test
 * keeps the literals equal to this.
 */
export const PF_BRAND = {
  navy: PF_PALETTE.primary,
  green: PF_PALETTE.accent,
  mint: PF_PALETTE.mint,
  grayBg: PF_PALETTE.canvas,
  grayDark: PF_PALETTE["ink-muted"],
  grayMid: PF_PALETTE["ink-subtle"],
} as const;
