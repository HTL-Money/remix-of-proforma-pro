import * as React from "react";
import { cn } from "../cn";

export type BadgeTone = "neutral" | "primary" | "accent" | "info" | "warning" | "danger";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  variant?: "soft" | "solid" | "outline";
  size?: "sm" | "md";
}

const SOFT: Record<BadgeTone, string> = {
  neutral: "pf-bg-surface-2 pf-text-ink-muted",
  primary: "pf-bg-primary-soft pf-text-primary",
  accent: "pf-bg-accent-soft pf-text-accent-hover",
  info: "pf-bg-info/20 pf-text-primary",
  warning: "pf-bg-warning-soft pf-text-warning",
  danger: "pf-bg-danger-soft pf-text-danger",
};
const SOLID: Record<BadgeTone, string> = {
  neutral: "pf-bg-ink-muted pf-text-surface",
  primary: "pf-bg-primary pf-text-primary-fg",
  accent: "pf-bg-accent pf-text-accent-fg",
  info: "pf-bg-info pf-text-primary",
  warning: "pf-bg-warning pf-text-white",
  danger: "pf-bg-danger pf-text-white",
};
const OUTLINE: Record<BadgeTone, string> = {
  neutral: "pf-border-border pf-text-ink-muted",
  primary: "pf-border-primary pf-text-primary",
  accent: "pf-border-accent pf-text-accent",
  info: "pf-border-info pf-text-primary",
  warning: "pf-border-warning pf-text-warning",
  danger: "pf-border-danger pf-text-danger",
};

/** A short status word. Not a button: give it no hover state and no click. */
export const Badge = React.forwardRef<HTMLSpanElement, BadgeProps>(
  ({ tone = "neutral", variant = "soft", size = "md", className, ...props }, ref) => (
    <span
      ref={ref}
      className={cn(
        "pf-inline-flex pf-items-center pf-gap-1 pf-whitespace-nowrap pf-rounded-full pf-font-medium pf-tabular-nums",
        size === "sm" ? "pf-h-5 pf-px-2 pf-text-[11px]" : "pf-h-6 pf-px-2.5 pf-text-xs",
        variant === "outline" && "pf-border pf-bg-transparent",
        variant === "soft" ? SOFT[tone] : variant === "solid" ? SOLID[tone] : OUTLINE[tone],
        className,
      )}
      {...props}
    />
  ),
);
Badge.displayName = "Badge";
