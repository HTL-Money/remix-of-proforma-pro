import * as React from "react";
import { cn } from "../cn";

export type BadgeTone = "neutral" | "primary" | "accent" | "info" | "warning" | "danger";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
}

const TONE: Record<BadgeTone, string> = {
  neutral: "pf-bg-surface-2 pf-text-ink-muted",
  primary: "pf-bg-primary-soft pf-text-primary",
  accent: "pf-bg-accent-soft pf-text-accent-hover",
  info: "pf-bg-info/20 pf-text-primary",
  warning: "pf-bg-warning-soft pf-text-warning",
  danger: "pf-bg-danger-soft pf-text-danger",
};

/** A short status word on a tinted pill. Not a button: no hover state, no click. */
export const Badge = React.forwardRef<HTMLSpanElement, BadgeProps>(({ tone = "neutral", className, ...props }, ref) => (
  <span
    ref={ref}
    className={cn(
      "pf-inline-flex pf-h-6 pf-items-center pf-gap-1 pf-whitespace-nowrap pf-rounded-full pf-px-2.5 pf-text-xs pf-font-medium pf-tabular-nums",
      TONE[tone],
      className,
    )}
    {...props}
  />
));
Badge.displayName = "Badge";
