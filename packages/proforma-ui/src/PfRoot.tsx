import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import * as TooltipPrimitive from "@radix-ui/react-tooltip";
import { cn } from "./cn";
import { PfThemeContext, type PfTheme } from "./theme";

export interface PfRootProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Light by default. Dark is token-complete but not switched on in the app. */
  theme?: PfTheme;
  /** Render the root attributes onto the child instead of a wrapping div. */
  asChild?: boolean;
}

/**
 * Wrap everything from this package in one `<PfRoot>`. It scopes the reset
 * and the font stack (`.pf-root`), sets the theme, and provides the tooltip
 * context so a host does not need Radix's provider of its own.
 */
export const PfRoot = React.forwardRef<HTMLDivElement, PfRootProps>(
  ({ theme = "light", asChild = false, className, ...props }, ref) => {
    const Comp = asChild ? Slot : "div";
    return (
      <PfThemeContext.Provider value={theme}>
        <TooltipPrimitive.Provider delayDuration={250} skipDelayDuration={400}>
          <Comp ref={ref} className={cn("pf-root", className)} data-pf-theme={theme} {...props} />
        </TooltipPrimitive.Provider>
      </PfThemeContext.Provider>
    );
  },
);
PfRoot.displayName = "PfRoot";
