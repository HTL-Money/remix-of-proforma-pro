import * as React from "react";
import { cn } from "../cn";

export interface SeparatorProps extends React.HTMLAttributes<HTMLDivElement> {
  orientation?: "horizontal" | "vertical";
  /** Short text in the middle of a horizontal rule ("or", "Team"). */
  label?: React.ReactNode;
}

export const Separator = React.forwardRef<HTMLDivElement, SeparatorProps>(
  ({ orientation = "horizontal", label, className, ...props }, ref) => {
    if (orientation === "vertical") {
      return <div ref={ref} role="separator" aria-orientation="vertical" className={cn("pf-h-full pf-w-px pf-self-stretch pf-bg-border", className)} {...props} />;
    }
    if (label) {
      return (
        <div ref={ref} role="separator" className={cn("pf-flex pf-items-center pf-gap-3 pf-text-[11px] pf-font-semibold pf-uppercase pf-tracking-[0.1em] pf-text-ink-subtle", className)} {...props}>
          <span className="pf-h-px pf-flex-1 pf-bg-border" />
          {label}
          <span className="pf-h-px pf-flex-1 pf-bg-border" />
        </div>
      );
    }
    return <div ref={ref} role="separator" className={cn("pf-h-px pf-w-full pf-bg-border", className)} {...props} />;
  },
);
Separator.displayName = "Separator";
