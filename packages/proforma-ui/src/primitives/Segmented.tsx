import * as React from "react";
import * as ToggleGroupPrimitive from "@radix-ui/react-toggle-group";
import { cn } from "../cn";

export interface SegmentedOption<T extends string = string> {
  value: T;
  label: React.ReactNode;
  disabled?: boolean;
}

export interface SegmentedProps<T extends string = string> {
  options: SegmentedOption<T>[];
  /** `null` lights nothing — a typed custom value, for example. */
  value: T | null;
  onValueChange: (value: T) => void;
  /** `segment` is one joined control; `pills` is a wrapping row of chips. */
  variant?: "segment" | "pills";
  size?: "sm" | "md";
  /** Segment variant only: stretch to the container width. */
  fullWidth?: boolean;
  disabled?: boolean;
  className?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
}

/**
 * One-of-N choice shown as buttons, for the places the pro forma offers a
 * preset (loan mix, look-back range, comp chips). Clicking the selected item
 * keeps it selected: a segmented control never goes empty.
 */
export function Segmented<T extends string = string>({
  options,
  value,
  onValueChange,
  variant = "segment",
  size = "md",
  fullWidth = false,
  disabled,
  className,
  ...aria
}: SegmentedProps<T>) {
  const pills = variant === "pills";
  return (
    <ToggleGroupPrimitive.Root
      type="single"
      value={value ?? ""}
      onValueChange={v => {
        if (v) onValueChange(v as T);
      }}
      disabled={disabled}
      aria-label={aria["aria-label"]}
      aria-labelledby={aria["aria-labelledby"]}
      className={cn(
        pills
          ? "pf-flex pf-flex-wrap pf-gap-1.5"
          : "pf-inline-flex pf-gap-0.5 pf-rounded pf-border pf-bg-surface-2 pf-p-0.5",
        !pills && fullWidth && "pf-flex pf-w-full",
        className,
      )}
    >
      {options.map(o => (
        <ToggleGroupPrimitive.Item
          key={o.value}
          value={o.value}
          disabled={o.disabled}
          className={cn(
            "pf-inline-flex pf-items-center pf-justify-center pf-whitespace-nowrap pf-font-medium pf-tabular-nums pf-select-none",
            "pf-transition-colors pf-outline-none focus-visible:pf-ring-2 focus-visible:pf-ring-ring focus-visible:pf-ring-offset-1 focus-visible:pf-ring-offset-surface",
            "disabled:pf-pointer-events-none disabled:pf-opacity-50",
            size === "sm" ? "pf-h-7 pf-px-2.5 pf-text-xs" : "pf-h-9 pf-px-3 pf-text-xs md:pf-h-8",
            pills
              ? "pf-rounded-full pf-border pf-bg-surface pf-text-ink-muted hover:pf-border-strong hover:pf-text-ink data-[state=on]:pf-border-primary data-[state=on]:pf-bg-primary data-[state=on]:pf-text-primary-fg"
              : "pf-rounded-sm pf-text-ink-muted hover:pf-text-ink data-[state=on]:pf-bg-surface data-[state=on]:pf-text-ink data-[state=on]:pf-shadow-sm",
            !pills && fullWidth && "pf-flex-1",
          )}
        >
          {o.label}
        </ToggleGroupPrimitive.Item>
      ))}
    </ToggleGroupPrimitive.Root>
  );
}
