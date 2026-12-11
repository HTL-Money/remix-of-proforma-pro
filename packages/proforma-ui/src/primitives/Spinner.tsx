import * as React from "react";
import { cn } from "../cn";

export interface SpinnerProps extends React.SVGAttributes<SVGSVGElement> {
  size?: "sm" | "md" | "lg";
  /** Read by screen readers. Pass an empty string when a parent already announces. */
  label?: string;
}

const SIZE = { sm: "pf-size-4", md: "pf-size-6", lg: "pf-size-8" } as const;

export const Spinner = React.forwardRef<SVGSVGElement, SpinnerProps>(
  ({ size = "md", label = "Loading", className, ...props }, ref) => (
    <svg
      ref={ref}
      role={label ? "status" : undefined}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : true}
      viewBox="0 0 24 24"
      fill="none"
      className={cn("pf-animate-spin pf-text-primary", SIZE[size], className)}
      {...props}
    >
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2.5" className="pf-opacity-20" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  ),
);
Spinner.displayName = "Spinner";
