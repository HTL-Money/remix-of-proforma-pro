import { fmtNum, fmtUSD, type LedgerFormat } from "@htl/proforma-core";

/** One ledger cell. Money is whole dollars, BPS whole points, counts plain. */
export const fmtLedger = (value: number | null, format: LedgerFormat): string => {
  if (value == null) return "—";
  switch (format) {
    case "usd":
      return fmtUSD(value);
    case "bps":
      return fmtNum(value);
    case "count":
      return fmtNum(value);
  }
};

/** A difference: "+$12,000", "−$400", "+40". Zero reads as "0" with no sign. */
export const fmtDiff = (value: number | null, format: LedgerFormat): string => {
  if (value == null) return "—";
  const rounded = Math.round(value);
  if (rounded === 0) return format === "usd" ? "$0" : "0";
  const sign = rounded > 0 ? "+" : "−";
  return `${sign}${fmtLedger(Math.abs(rounded), format)}`;
};

/** "+$192,000" / "−$4,000" for the headline figures. */
export const fmtSignedUSD = (n: number): string => `${n < 0 ? "−" : "+"}${fmtUSD(Math.abs(n))}`;
