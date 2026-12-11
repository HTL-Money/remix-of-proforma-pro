import * as React from "react";
import * as TooltipPrimitive from "@radix-ui/react-tooltip";
import { cn } from "../cn";
import { usePfTheme } from "../theme";

export interface TooltipProps {
  content: React.ReactNode;
  /** One focusable element. It becomes the trigger. */
  children: React.ReactElement;
  side?: "top" | "right" | "bottom" | "left";
  align?: "start" | "center" | "end";
  /** Milliseconds before it opens; the provider in `<PfRoot>` sets the default. */
  delayDuration?: number;
  className?: string;
}

/**
 * Hover/focus hint. Needs a `<PfRoot>` ancestor (it provides the Radix
 * tooltip context). Tooltips are supplementary: anything a user must know
 * belongs in visible text, since touch devices never hover.
 */
export function Tooltip({ content, children, side = "top", align = "center", delayDuration, className }: TooltipProps) {
  const theme = usePfTheme();
  return (
    <TooltipPrimitive.Root delayDuration={delayDuration}>
      <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Content
          side={side}
          align={align}
          sideOffset={6}
          collisionPadding={8}
          data-pf-theme={theme}
          className={cn(
            "pf-root pf-z-50 pf-max-w-xs pf-rounded pf-bg-ink pf-px-2.5 pf-py-1.5 pf-text-xs pf-font-normal pf-leading-snug pf-text-surface pf-shadow",
            "data-[state=delayed-open]:pf-animate-fade-in data-[state=closed]:pf-animate-fade-out",
            className,
          )}
        >
          {content}
        </TooltipPrimitive.Content>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  );
}
