import * as React from "react";
import * as MenuPrimitive from "@radix-ui/react-dropdown-menu";
import { cn } from "../cn";

export interface MenuItem {
  label: React.ReactNode;
  onSelect: () => void;
  disabled?: boolean;
  /** Draw in the danger colour (delete, remove). */
  danger?: boolean;
}

export interface MenuProps {
  /** The button that opens the menu. It receives the trigger props. */
  trigger: React.ReactElement;
  items: MenuItem[];
  align?: "start" | "center" | "end";
}

/** A small action menu: one trigger, a flat list of items. Portalled, so it carries `pf-root`. */
export function Menu({ trigger, items, align = "end" }: MenuProps) {
  return (
    <MenuPrimitive.Root modal={false}>
      <MenuPrimitive.Trigger asChild>{trigger}</MenuPrimitive.Trigger>
      <MenuPrimitive.Portal>
        <MenuPrimitive.Content
          align={align}
          sideOffset={4}
          className={cn(
            "pf-root pf-z-50 pf-min-w-[10rem] pf-overflow-hidden pf-rounded-lg pf-border pf-bg-surface pf-p-1 pf-text-ink pf-shadow-lg",
            "data-[state=open]:pf-animate-fade-in data-[state=closed]:pf-animate-fade-out",
          )}
        >
          {items.map((item, i) => (
            <MenuPrimitive.Item
              key={i}
              disabled={item.disabled}
              onSelect={item.onSelect}
              className={cn(
                "pf-flex pf-cursor-default pf-select-none pf-items-center pf-rounded-sm pf-px-3 pf-py-2 pf-text-sm pf-outline-none",
                "data-[highlighted]:pf-bg-surface-2 data-[disabled]:pf-pointer-events-none data-[disabled]:pf-opacity-50",
                item.danger && "pf-text-danger data-[highlighted]:pf-bg-danger-soft",
              )}
            >
              {item.label}
            </MenuPrimitive.Item>
          ))}
        </MenuPrimitive.Content>
      </MenuPrimitive.Portal>
    </MenuPrimitive.Root>
  );
}
