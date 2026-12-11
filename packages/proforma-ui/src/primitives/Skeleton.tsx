import * as React from "react";
import { cn } from "../cn";

/** A placeholder block. Size it with width/height classes to match what loads. */
export const Skeleton = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(({ className, ...props }, ref) => (
  <div ref={ref} aria-hidden="true" className={cn("pf-animate-pulse pf-rounded pf-bg-surface-2", className)} {...props} />
));
Skeleton.displayName = "Skeleton";
