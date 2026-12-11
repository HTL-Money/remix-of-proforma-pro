import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../cn";
import { Spinner } from "./Spinner";

const buttonVariants = cva(
  [
    "pf-inline-flex pf-items-center pf-justify-center pf-gap-2 pf-whitespace-nowrap pf-rounded pf-font-medium",
    "pf-select-none pf-transition-colors pf-duration-150 pf-outline-none",
    "focus-visible:pf-ring-2 focus-visible:pf-ring-ring focus-visible:pf-ring-offset-2 focus-visible:pf-ring-offset-surface",
    "disabled:pf-pointer-events-none disabled:pf-opacity-50 aria-busy:pf-pointer-events-none",
    "[&_svg]:pf-size-4 [&_svg]:pf-shrink-0",
  ].join(" "),
  {
    variants: {
      variant: {
        primary: "pf-bg-primary pf-text-primary-fg hover:pf-bg-primary-hover",
        accent: "pf-bg-accent pf-text-accent-fg hover:pf-bg-accent-hover",
        secondary: "pf-bg-surface pf-text-ink pf-border pf-border-border hover:pf-bg-surface-2 hover:pf-border-strong",
        ghost: "pf-text-ink-muted hover:pf-bg-surface-2 hover:pf-text-ink",
        danger: "pf-bg-danger pf-text-white hover:pf-bg-danger/90",
        link: "pf-h-auto pf-rounded-none pf-px-0 pf-text-primary pf-underline-offset-4 hover:pf-underline",
      },
      size: {
        sm: "pf-h-8 pf-px-3 pf-text-xs",
        md: "pf-h-10 pf-px-4 pf-text-sm",
        lg: "pf-h-11 pf-px-5 pf-text-base",
        icon: "pf-h-10 pf-w-10 pf-p-0",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  /** Render the styles onto the child (a router `<Link>`, an `<a>`). */
  asChild?: boolean;
  /** Shows a spinner, sets `aria-busy` and blocks clicks. Keeps the label. */
  loading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, loading = false, disabled, children, type, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        ref={ref}
        className={cn(buttonVariants({ variant, size }), className)}
        aria-busy={loading || undefined}
        data-loading={loading || undefined}
        disabled={asChild ? undefined : disabled || loading}
        type={asChild ? undefined : (type ?? "button")}
        {...props}
      >
        {asChild ? (
          children
        ) : (
          <>
            {loading ? <Spinner size="sm" className="pf-text-current" /> : null}
            {children}
          </>
        )}
      </Comp>
    );
  },
);
Button.displayName = "Button";
