// Turn a percentage loan-type mix into whole file counts that always sum to
// the total: the first three types round independently and the last one
// (Non-QM) takes the remainder, so the display, the engine's bucket routing
// and the recap all agree on the same integers.

import type { LoanTypeMix } from "../engine/proforma";

export const MIX_KEYS = ["fha", "va", "conv", "nonqm"] as const;
export type MixKey = (typeof MIX_KEYS)[number];

export const allocateMix = (annualFiles: number, mix: LoanTypeMix): Record<MixKey, number> => {
  const total = Math.max(0, Math.round(annualFiles || 0));
  const counts: Record<MixKey, number> = { fha: 0, va: 0, conv: 0, nonqm: 0 };
  let used = 0;
  MIX_KEYS.forEach((key, i) => {
    if (i === MIX_KEYS.length - 1) counts[key] = Math.max(0, total - used);
    else {
      counts[key] = Math.round(total * ((mix[key] || 0) / 100));
      used += counts[key];
    }
  });
  return counts;
};

/** Sum of the four mix percentages (should be 100). */
export const mixTotal = (mix: LoanTypeMix): number =>
  MIX_KEYS.reduce((sum, k) => sum + (mix[k] || 0), 0);

/** The percentage a type actually represents once rounded to whole files;
 *  falls back to the entered percentage when there are no files yet. */
export const effectiveMixPct = (annualFiles: number, mix: LoanTypeMix, key: MixKey): number => {
  const total = Math.max(0, Math.round(annualFiles || 0));
  if (total <= 0) return mix[key];
  return (allocateMix(total, mix)[key] / total) * 100;
};
