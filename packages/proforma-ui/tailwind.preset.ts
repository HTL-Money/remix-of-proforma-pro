import type { Config } from "tailwindcss";

/**
 * The ProFarmA Tailwind preset: every colour, font, radius and shadow maps to
 * a `--pf-*` custom property from `src/tokens.css`, so a host restyles the
 * components by overriding tokens, never by editing classes.
 *
 * Used by this package's own config (with the `pf-` prefix). A host that
 * compiles its own Tailwind can add it as a preset to get the same names.
 */
const c = (name: string) => `rgb(var(--pf-${name}) / <alpha-value>)`;

export const proformaPreset = {
  theme: {
    extend: {
      colors: {
        canvas: c("canvas"),
        surface: { DEFAULT: c("surface"), 2: c("surface-2") },
        border: { DEFAULT: c("border"), strong: c("border-strong") },
        ink: { DEFAULT: c("ink"), muted: c("ink-muted"), subtle: c("ink-subtle") },
        primary: { DEFAULT: c("primary"), hover: c("primary-hover"), fg: c("primary-fg"), soft: c("primary-soft") },
        accent: { DEFAULT: c("accent"), hover: c("accent-hover"), fg: c("accent-fg"), soft: c("accent-soft") },
        mint: c("mint"),
        info: c("info"),
        warning: { DEFAULT: c("warning"), soft: c("warning-soft") },
        danger: { DEFAULT: c("danger"), soft: c("danger-soft") },
        ring: c("ring"),
      },
      borderColor: { DEFAULT: c("border") },
      ringColor: { DEFAULT: c("ring") },
      fontFamily: {
        sans: ["var(--pf-font-sans)"],
        display: ["var(--pf-font-display)"],
      },
      fontSize: {
        // Eyebrows, table headers and stat labels: one step under `xs`.
        "2xs": ["0.6875rem", { lineHeight: "1rem" }],
      },
      borderRadius: {
        sm: "var(--pf-radius-sm)",
        DEFAULT: "var(--pf-radius)",
        md: "var(--pf-radius)",
        lg: "var(--pf-radius-lg)",
        xl: "var(--pf-radius-xl)",
      },
      boxShadow: {
        sm: "var(--pf-shadow-sm)",
        DEFAULT: "var(--pf-shadow)",
        md: "var(--pf-shadow)",
        lg: "var(--pf-shadow-lg)",
      },
      keyframes: {
        "fade-in": { from: { opacity: "0" }, to: { opacity: "1" } },
        "fade-out": { from: { opacity: "1" }, to: { opacity: "0" } },
        "rise-in": { from: { opacity: "0", transform: "translateY(6px)" }, to: { opacity: "1", transform: "translateY(0)" } },
      },
      animation: {
        "fade-in": "fade-in 150ms ease-out",
        "fade-out": "fade-out 120ms ease-in",
        "rise-in": "rise-in 180ms ease-out",
      },
    },
  },
} satisfies Partial<Config>;

export default proformaPreset;
