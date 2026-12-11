import * as React from "react";
import * as CheckboxPrimitive from "@radix-ui/react-checkbox";
import { Check, Minus } from "lucide-react";
import { cn } from "../cn";

export type CheckboxProps = React.ComponentPropsWithoutRef<typeof CheckboxPrimitive.Root>;

export const Checkbox = React.forwardRef<React.ElementRef<typeof CheckboxPrimitive.Root>, CheckboxProps>(
  ({ className, ...props }, ref) => (
    <CheckboxPrimitive.Root
      ref={ref}
      className={cn(
        "pf-peer pf-flex pf-size-4 pf-shrink-0 pf-items-center pf-justify-center pf-rounded-sm pf-border pf-border-strong pf-bg-surface",
        "pf-transition-colors pf-outline-none focus-visible:pf-ring-2 focus-visible:pf-ring-ring focus-visible:pf-ring-offset-2 focus-visible:pf-ring-offset-surface",
        "disabled:pf-cursor-not-allowed disabled:pf-opacity-50",
        "data-[state=checked]:pf-border-primary data-[state=checked]:pf-bg-primary data-[state=checked]:pf-text-primary-fg",
        "data-[state=indeterminate]:pf-border-primary data-[state=indeterminate]:pf-bg-primary data-[state=indeterminate]:pf-text-primary-fg",
        className,
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator className="pf-flex pf-items-center pf-justify-center pf-text-current">
        {props.checked === "indeterminate" ? (
          <Minus className="pf-size-3" strokeWidth={3} aria-hidden="true" />
        ) : (
          <Check className="pf-size-3" strokeWidth={3} aria-hidden="true" />
        )}
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  ),
);
Checkbox.displayName = "Checkbox";
