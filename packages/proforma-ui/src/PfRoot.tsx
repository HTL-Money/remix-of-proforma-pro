import * as React from "react";
import { cn } from "./cn";

export type PfRootProps = React.HTMLAttributes<HTMLDivElement>;

/**
 * Wrap everything from this package in one `<PfRoot>`. It scopes the reset
 * and the font stack (`.pf-root`); overlays that portal to `<body>` carry the
 * class with them.
 */
export const PfRoot = React.forwardRef<HTMLDivElement, PfRootProps>(({ className, ...props }, ref) => (
  <div ref={ref} className={cn("pf-root", className)} {...props} />
));
PfRoot.displayName = "PfRoot";
