import * as React from "react";
import * as CollapsiblePrimitive from "@radix-ui/react-collapsible";
import { ChevronDown } from "lucide-react";
import { cn } from "../cn";
import { Card, type CardProps } from "./Card";

export interface DisclosureProps extends Omit<CardProps, "title"> {
  title: React.ReactNode;
  /** An icon before the title. */
  icon?: React.ReactNode;
  description?: React.ReactNode;
  /** Right-aligned controls. They sit outside the trigger, so a switch up here never folds the section. */
  action?: React.ReactNode;
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: React.ReactNode;
}

/**
 * A card section that folds: the calculator's Production, Compensation and
 * Team blocks. The title row is one real button (keyboard-reachable, reads
 * as expanded or collapsed), the chevron turns, and the body unmounts when
 * closed.
 */
export const Disclosure = React.forwardRef<HTMLDivElement, DisclosureProps>(
  ({ title, icon, description, action, defaultOpen = true, open, onOpenChange, children, className, ...props }, ref) => (
    <CollapsiblePrimitive.Root defaultOpen={defaultOpen} open={open} onOpenChange={onOpenChange} asChild>
      <Card ref={ref} className={cn("pf-flex pf-flex-col", className)} {...props}>
        <div className="pf-flex pf-items-start pf-justify-between pf-gap-4">
          <div className="pf-min-w-0 pf-flex-1">
            <h3 className="pf-font-display pf-text-lg pf-font-semibold pf-leading-tight pf-text-primary">
              <CollapsiblePrimitive.Trigger
                className={cn(
                  "pf-group pf-inline-flex pf-max-w-full pf-items-center pf-gap-2 pf-rounded pf-text-left pf-outline-none",
                  "focus-visible:pf-ring-2 focus-visible:pf-ring-ring focus-visible:pf-ring-offset-2 focus-visible:pf-ring-offset-surface",
                )}
              >
                <ChevronDown
                  aria-hidden="true"
                  className="pf-size-4 pf-shrink-0 pf-text-ink-subtle pf-transition-transform group-data-[state=closed]:pf--rotate-90"
                />
                {icon ? <span className="pf-inline-flex pf-shrink-0 pf-text-accent [&_svg]:pf-size-4">{icon}</span> : null}
                <span className="pf-min-w-0">{title}</span>
              </CollapsiblePrimitive.Trigger>
            </h3>
            {description ? <p className="pf-mt-1 pf-pl-6 pf-text-sm pf-text-ink-muted">{description}</p> : null}
          </div>
          {action ? <div className="pf-flex pf-shrink-0 pf-items-center pf-gap-2">{action}</div> : null}
        </div>
        <CollapsiblePrimitive.Content className="pf-mt-4 pf-flex pf-flex-col pf-gap-4">{children}</CollapsiblePrimitive.Content>
      </Card>
    </CollapsiblePrimitive.Root>
  ),
);
Disclosure.displayName = "Disclosure";
