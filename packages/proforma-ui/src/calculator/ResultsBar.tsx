import * as React from "react";
import { fmtUSD, type Ledger } from "@htl/proforma-core";
import { cn } from "../cn";
import { fmtSignedUSD } from "./format";

export interface ResultsBarProps {
  ledger: Ledger;
  /** The element to scroll to on tap; defaults to the comparison card. */
  targetId?: string;
  className?: string;
}

/**
 * The headline follows you while you edit on a phone: a fixed bar with the
 * Hometown net figure and the difference. Hidden from `lg` up, where the
 * comparison card is already on screen.
 */
export function ResultsBar({ ledger, targetId = "pf-comparison", className }: ResultsBarProps) {
  const annual = ledger.rows.find(r => r.key === "annual");
  const gain = ledger.gainAnnual;
  return (
    <button
      type="button"
      aria-label="Jump to the comparison"
      onClick={() => document.getElementById(targetId)?.scrollIntoView({ behavior: "smooth", block: "start" })}
      className={cn(
        "pf-root pf-fixed pf-inset-x-0 pf-bottom-0 pf-z-40 pf-flex pf-items-center pf-justify-between pf-gap-3 pf-border-t pf-border-primary-hover pf-bg-primary pf-px-4 pf-pt-2.5 pf-text-left pf-text-primary-fg pf-shadow-lg",
        "pf-outline-none focus-visible:pf-ring-2 focus-visible:pf-ring-inset focus-visible:pf-ring-mint lg:pf-hidden",
        className,
      )}
      style={{ paddingBottom: "max(env(safe-area-inset-bottom), 0.625rem)" }}
    >
      <span className="pf-min-w-0">
        <span className="pf-block pf-text-2xs pf-font-semibold pf-uppercase pf-tracking-[0.1em] pf-text-primary-fg/70">At Hometown · net</span>
        <span className="pf-block pf-text-xl pf-font-semibold pf-leading-tight pf-tabular-nums pf-text-mint">{fmtUSD(annual?.htl ?? 0)}</span>
      </span>
      {gain != null ? (
        <span
          className={cn(
            "pf-shrink-0 pf-rounded-full pf-px-3 pf-py-1.5 pf-text-sm pf-font-semibold pf-tabular-nums",
            gain >= 0 ? "pf-bg-accent pf-text-accent-fg" : "pf-bg-danger pf-text-white",
          )}
        >
          {fmtSignedUSD(gain)}
        </span>
      ) : null}
    </button>
  );
}
