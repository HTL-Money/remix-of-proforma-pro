// Average loan amount follows volume ÷ files unless the user has pinned it
// (avgLoanOverride). Returns the value to store, or null when nothing should
// change — including the half-dollar dead band that stops a float round-trip
// from re-rendering forever.

import type { ModelState } from "../engine/proforma";

export type AvgLoanInputs = Pick<ModelState, "avgLoanOverride" | "annualFiles" | "annualVolume" | "avgLoanAmount">;

export const deriveAvgLoan = (s: AvgLoanInputs): number | null => {
  if (s.avgLoanOverride || !(s.annualFiles > 0)) return null;
  const v = s.annualVolume / s.annualFiles;
  return Math.abs(v - s.avgLoanAmount) > 0.5 ? v : null;
};
