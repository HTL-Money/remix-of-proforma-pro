import * as React from "react";
import { cn } from "../cn";
import { inputClasses, type InputSize } from "./inputClasses";

export type { InputSize };

export interface InputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "size"> {
  size?: InputSize;
  /** Sets `aria-invalid`; the border and ring turn red. */
  invalid?: boolean;
  /** An icon or a short string ("$") shown inside the field at the left. */
  leading?: React.ReactNode;
  /** A unit ("%", "bps") or icon shown inside the field at the right. */
  trailing?: React.ReactNode;
  /** Right-align the text, for money and counts. Tabular figures are on by default. */
  align?: "left" | "right";
  /** Class for the wrapper that appears when `leading` or `trailing` is set. */
  wrapperClassName?: string;
}

const adornment =
  "pf-pointer-events-none pf-absolute pf-top-1/2 pf--translate-y-1/2 pf-flex pf-items-center pf-text-sm pf-text-ink-subtle [&_svg]:pf-size-4";

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, size = "md", invalid, leading, trailing, align = "left", wrapperClassName, type = "text", ...props }, ref) => {
    const input = (
      <input
        ref={ref}
        type={type}
        aria-invalid={invalid || props["aria-invalid"] ? true : undefined}
        className={cn(
          inputClasses.base,
          inputClasses.size[size],
          align === "right" && "pf-text-right",
          leading != null && "pf-pl-9",
          trailing != null && "pf-pr-10",
          className,
        )}
        {...props}
      />
    );
    if (leading == null && trailing == null) return input;
    return (
      <div className={cn("pf-relative pf-w-full", wrapperClassName)}>
        {leading != null && <span className={cn(adornment, "pf-left-3")}>{leading}</span>}
        {input}
        {trailing != null && <span className={cn(adornment, "pf-right-3")}>{trailing}</span>}
      </div>
    );
  },
);
Input.displayName = "Input";
