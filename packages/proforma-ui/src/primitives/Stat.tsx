import * as React from "react";
import { cn } from "../cn";

export interface StatProps extends React.HTMLAttributes<HTMLDivElement> {
  label: React.ReactNode;
  value: React.ReactNode;
  /** A line under the value: the basis, the period, a caveat. */
  sub?: React.ReactNode;
  size?: "md" | "lg";
  align?: "left" | "right";
  /** The one highlighted number on a screen, drawn in the accent. */
  emphasis?: boolean;
}

/** A labelled number. Tabular figures, one accent at most per screen. */
export const Stat = React.forwardRef<HTMLDivElement, StatProps>(
  ({ label, value, sub, size = "md", align = "left", emphasis = false, className, ...props }, ref) => (
    <div ref={ref} className={cn("pf-flex pf-flex-col pf-gap-1", align === "right" && "pf-items-end pf-text-right", className)} {...props}>
      {/* On a navy (`pf-bg-primary`) card the ink flips to the card's foreground and the accent to mint. */}
      <p className="pf-text-2xs pf-font-semibold pf-uppercase pf-tracking-[0.1em] pf-text-ink-subtle [.pf-bg-primary_&]:pf-text-primary-fg/70">{label}</p>
      <p
        className={cn(
          "pf-font-semibold pf-leading-none pf-tabular-nums",
          size === "lg" ? "pf-text-3xl md:pf-text-4xl" : "pf-text-2xl",
          emphasis ? "pf-text-accent [.pf-bg-primary_&]:pf-text-mint" : "pf-text-ink [.pf-bg-primary_&]:pf-text-primary-fg",
        )}
      >
        {value}
      </p>
      {sub ? <p className="pf-text-xs pf-text-ink-subtle [.pf-bg-primary_&]:pf-text-primary-fg/70">{sub}</p> : null}
    </div>
  ),
);
Stat.displayName = "Stat";
