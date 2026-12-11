// The comparison ledger: Metric · Today · At Hometown · Difference. The one
// table every surface shows — the calculator, the hosted recap and the email
// — so the rows and their arithmetic live here, not in a component.
//
// Both sides are NET figures: `Calc` already subtracts broker-paid payroll
// from the current platform and channel fees plus payroll from Hometown, so
// the BPS row is "net comp per dollar of volume" on both sides. Without a
// team it equals the BPS the recruit typed; with one it is honestly lower.

import type { Calc, ModelState } from "../engine/proforma";
import { periodLabelTitle } from "../retr/api";

export type LedgerKey = "volume" | "bps" | "monthly" | "annual" | "units";
export type LedgerFormat = "usd" | "bps" | "count";

export interface LedgerRow {
  key: LedgerKey;
  label: string;
  /** Null when the recruit gave no current comp (no "today" column). */
  today: number | null;
  htl: number;
  /** Null when either side is unknown, or when the metric is the same by
   *  construction (volume, units) and a "+0" would only add noise. */
  diff: number | null;
  format: LedgerFormat;
}

export interface Ledger {
  rows: LedgerRow[];
  /** True when the recruit entered a current comp, so a comparison exists. */
  hasComparison: boolean;
  gainAnnual: number | null;
  gainMonthly: number | null;
  /** Months the production (and therefore the "annual" row) covers. */
  periodMonths: number;
}

/** Net comp per dollar of volume, in basis points. */
export const effectiveBps = (net: number, volume: number): number =>
  volume > 0 ? (net / volume) * 10_000 : 0;

export const buildLedger = (s: ModelState, c: Calc): Ledger => {
  const hasComparison = c.currentPlatformAnnual != null;
  const volume = s.annualVolume;
  const period = periodLabelTitle(c.periodMonths);
  const todayAnnual = c.currentPlatformAnnual;
  const todayMonthly = c.currentPlatformMonthly;
  const diff = (a: number | null, b: number): number | null => (a == null ? null : b - a);
  return {
    rows: [
      { key: "volume", label: `${period} volume`, today: hasComparison ? volume : null, htl: volume, diff: null, format: "usd" },
      {
        key: "bps",
        label: "Net comp (BPS)",
        today: todayAnnual == null ? null : effectiveBps(todayAnnual, volume),
        htl: effectiveBps(c.finalLoNetComp, volume),
        diff: todayAnnual == null ? null : effectiveBps(c.finalLoNetComp, volume) - effectiveBps(todayAnnual, volume),
        format: "bps",
      },
      { key: "monthly", label: "Monthly net comp", today: todayMonthly, htl: c.monthlyLoNet, diff: diff(todayMonthly, c.monthlyLoNet), format: "usd" },
      { key: "annual", label: `${period} net comp`, today: todayAnnual, htl: c.finalLoNetComp, diff: diff(todayAnnual, c.finalLoNetComp), format: "usd" },
      { key: "units", label: "Funded units", today: hasComparison ? s.annualFiles : null, htl: s.annualFiles, diff: null, format: "count" },
    ],
    hasComparison,
    gainAnnual: c.diffAnnual,
    gainMonthly: c.diffMonthly,
    periodMonths: c.periodMonths,
  };
};
