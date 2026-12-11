import * as React from "react";
import * as TabsPrimitive from "@radix-ui/react-tabs";
import { cn } from "../cn";

export const Tabs = TabsPrimitive.Root;

export const TabsList = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.List>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.List>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.List
    ref={ref}
    className={cn("pf-flex pf-gap-6 pf-overflow-x-auto pf-border-b pf-border-border", className)}
    {...props}
  />
));
TabsList.displayName = "TabsList";

export const TabsTrigger = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Trigger
    ref={ref}
    className={cn(
      "pf-relative pf--mb-px pf-inline-flex pf-h-10 pf-shrink-0 pf-items-center pf-gap-2 pf-whitespace-nowrap pf-border-b-2 pf-border-transparent pf-text-sm pf-font-medium pf-text-ink-muted",
      "pf-transition-colors pf-outline-none hover:pf-text-ink focus-visible:pf-ring-2 focus-visible:pf-ring-ring focus-visible:pf-ring-offset-2 focus-visible:pf-ring-offset-surface",
      "disabled:pf-pointer-events-none disabled:pf-opacity-50 data-[state=active]:pf-border-primary data-[state=active]:pf-text-primary",
      className,
    )}
    {...props}
  />
));
TabsTrigger.displayName = "TabsTrigger";

export const TabsContent = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Content>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Content
    ref={ref}
    className={cn("pf-pt-4 pf-outline-none focus-visible:pf-ring-2 focus-visible:pf-ring-ring", className)}
    {...props}
  />
));
TabsContent.displayName = "TabsContent";
