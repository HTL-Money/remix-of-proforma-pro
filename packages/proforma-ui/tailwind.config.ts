import type { Config } from "tailwindcss";
import { proformaPreset } from "./tailwind.preset";

/**
 * Tailwind config for the package's own stylesheet (`src/styles.css` points
 * at it with `@config`). Everything is prefixed `pf-` and preflight is off,
 * so the compiled CSS can sit next to a host's Tailwind, Bootstrap or plain
 * CSS without touching the host's elements. `src/styles.css` carries a reset
 * scoped to `.pf-root` instead.
 */
export default {
  presets: [proformaPreset],
  prefix: "pf-",
  corePlugins: { preflight: false },
  darkMode: ["selector", '[data-pf-theme="dark"]'],
  // Relative to this file, not to whichever directory the host compiles from.
  content: { relative: true, files: ["./src/**/*.{ts,tsx}"] },
} satisfies Config;
