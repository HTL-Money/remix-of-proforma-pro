import * as React from "react";
import * as SwitchPrimitive from "@radix-ui/react-switch";
import { cn } from "../cn";

export interface SwitchProps extends React.ComponentPropsWithoutRef<typeof SwitchPrimitive.Root> {
  size?: "sm" | "md";
}

const TRACK = {
  sm: "pf-h-5 pf-w-9",
  md: "pf-h-6 pf-w-11",
} as const;
const THUMB = {
  sm: "pf-size-4 data-[state=checked]:pf-translate-x-4",
  md: "pf-size-5 data-[state=checked]:pf-translate-x-5",
} as const;

export const Switch = React.forwardRef<React.ElementRef<typeof SwitchPrimitive.Root>, SwitchProps>(
  ({ className, size = "md", ...props }, ref) => (
    <SwitchPrimitive.Root
      ref={ref}
      className={cn(
        "pf-peer pf-inline-flex pf-shrink-0 pf-cursor-pointer pf-items-center pf-rounded-full pf-border-2 pf-border-transparent",
        "pf-transition-colors pf-outline-none focus-visible:pf-ring-2 focus-visible:pf-ring-ring focus-visible:pf-ring-offset-2 focus-visible:pf-ring-offset-surface",
        "disabled:pf-cursor-not-allowed disabled:pf-opacity-50",
        "data-[state=unchecked]:pf-bg-border-strong data-[state=checked]:pf-bg-accent",
        TRACK[size],
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        className={cn(
          "pf-pointer-events-none pf-block pf-rounded-full pf-bg-white pf-shadow-sm pf-transition-transform data-[state=unchecked]:pf-translate-x-0",
          THUMB[size],
        )}
      />
    </SwitchPrimitive.Root>
  ),
);
Switch.displayName = "Switch";
