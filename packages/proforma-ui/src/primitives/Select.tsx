import * as React from "react";
import * as SelectPrimitive from "@radix-ui/react-select";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "../cn";
import { usePfTheme } from "../theme";
import { inputClasses, type InputSize } from "./inputClasses";

export interface SelectOption {
  value: string;
  label: React.ReactNode;
  disabled?: boolean;
}

export interface SelectProps {
  options: SelectOption[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  invalid?: boolean;
  size?: Exclude<InputSize, "lg">;
  name?: string;
  id?: string;
  className?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean | "true" | "false";
}

/**
 * A single-value select on Radix, with a flat `options` prop instead of the
 * seven-part composition. The menu is portalled, so it carries `pf-root` and
 * the current theme with it.
 */
export const Select = React.forwardRef<HTMLButtonElement, SelectProps>(
  ({ options, placeholder = "Select…", invalid, size = "md", className, id, ...props }, ref) => {
    const theme = usePfTheme();
    const { "aria-invalid": ariaInvalid, ...rootProps } = props;
    return (
      <SelectPrimitive.Root {...rootProps}>
        <SelectPrimitive.Trigger
          ref={ref}
          id={id}
          aria-label={props["aria-label"]}
          aria-labelledby={props["aria-labelledby"]}
          aria-describedby={props["aria-describedby"]}
          aria-invalid={invalid || ariaInvalid === true || ariaInvalid === "true" ? true : undefined}
          className={cn(
            inputClasses.base,
            inputClasses.size[size],
            "pf-items-center pf-justify-between pf-gap-2 pf-text-left data-[placeholder]:pf-text-ink-subtle [&>span]:pf-truncate",
            className,
          )}
        >
          <SelectPrimitive.Value placeholder={placeholder} />
          <SelectPrimitive.Icon asChild>
            <ChevronDown className="pf-size-4 pf-shrink-0 pf-text-ink-subtle" aria-hidden="true" />
          </SelectPrimitive.Icon>
        </SelectPrimitive.Trigger>
        <SelectPrimitive.Portal>
          <SelectPrimitive.Content
            position="popper"
            sideOffset={4}
            data-pf-theme={theme}
            className={cn(
              "pf-root pf-z-50 pf-max-h-[var(--radix-select-content-available-height)] pf-min-w-[8rem] pf-w-[var(--radix-select-trigger-width)]",
              "pf-overflow-hidden pf-rounded-lg pf-border pf-bg-surface pf-text-ink pf-shadow-lg",
              "data-[state=open]:pf-animate-fade-in data-[state=closed]:pf-animate-fade-out",
            )}
          >
            <SelectPrimitive.Viewport className="pf-p-1">
              {options.map(o => (
                <SelectPrimitive.Item
                  key={o.value}
                  value={o.value}
                  disabled={o.disabled}
                  className={cn(
                    "pf-relative pf-flex pf-w-full pf-cursor-default pf-select-none pf-items-center pf-rounded-sm pf-py-2 pf-pl-8 pf-pr-3 pf-text-sm pf-outline-none",
                    "data-[highlighted]:pf-bg-surface-2 data-[state=checked]:pf-font-medium data-[disabled]:pf-pointer-events-none data-[disabled]:pf-opacity-50",
                  )}
                >
                  <span className="pf-absolute pf-left-2 pf-flex pf-size-4 pf-items-center pf-justify-center pf-text-accent">
                    <SelectPrimitive.ItemIndicator>
                      <Check className="pf-size-4" aria-hidden="true" />
                    </SelectPrimitive.ItemIndicator>
                  </span>
                  <SelectPrimitive.ItemText>{o.label}</SelectPrimitive.ItemText>
                </SelectPrimitive.Item>
              ))}
            </SelectPrimitive.Viewport>
          </SelectPrimitive.Content>
        </SelectPrimitive.Portal>
      </SelectPrimitive.Root>
    );
  },
);
Select.displayName = "Select";
