import * as React from "react";
import { cn } from "../cn";

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  /** `primary` is the navy panel used for the comparison hero. */
  variant?: "default" | "subtle" | "primary";
  padding?: "none" | "sm" | "md" | "lg";
  as?: "div" | "section" | "article" | "aside";
}

const PADDING = { none: "", sm: "pf-p-4", md: "pf-p-5 md:pf-p-6", lg: "pf-p-6 md:pf-p-8" } as const;

/** A plain bordered surface. One shadow level, one radius, no gradients. */
export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className, variant = "default", padding = "md", as: Comp = "div", ...props }, ref) => (
    <Comp
      ref={ref}
      className={cn(
        "pf-rounded-lg pf-border",
        variant === "default" && "pf-border-border pf-bg-surface pf-text-ink pf-shadow-sm",
        variant === "subtle" && "pf-border-border pf-bg-surface-2 pf-text-ink",
        variant === "primary" && "pf-border-primary pf-bg-primary pf-text-primary-fg",
        PADDING[padding],
        className,
      )}
      {...props}
    />
  ),
);
Card.displayName = "Card";

export interface CardHeaderProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "title"> {
  title?: React.ReactNode;
  description?: React.ReactNode;
  /** Right-aligned controls (a button, a segmented toggle). */
  action?: React.ReactNode;
  /** Small uppercase line above the title. */
  eyebrow?: React.ReactNode;
  /** Heading level of the title. A card straight under the page's h1 is an
   *  h2 (the default); a card inside a titled section is an h3. */
  level?: 2 | 3 | 4;
}

export const CardHeader = ({ className, title, description, action, eyebrow, level = 2, children, ...props }: CardHeaderProps) => {
  const Heading = `h${level}` as const;
  return (
  <div className={cn("pf-flex pf-items-start pf-justify-between pf-gap-4", className)} {...props}>
    <div className="pf-min-w-0 pf-flex pf-flex-col pf-gap-1">
      {eyebrow ? <p className="pf-text-2xs pf-font-semibold pf-uppercase pf-tracking-[0.1em] pf-text-ink-subtle [.pf-bg-primary_&]:pf-text-primary-fg/70">{eyebrow}</p> : null}
      {title ? <Heading className="pf-font-display pf-text-lg pf-font-semibold pf-leading-tight pf-text-primary [.pf-bg-primary_&]:pf-text-primary-fg">{title}</Heading> : null}
      {description ? <p className="pf-text-sm pf-text-ink-muted [.pf-bg-primary_&]:pf-text-primary-fg/75">{description}</p> : null}
      {children}
    </div>
    {action ? <div className="pf-flex pf-shrink-0 pf-items-center pf-gap-2">{action}</div> : null}
  </div>
  );
};
CardHeader.displayName = "CardHeader";

export const CardBody = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("pf-mt-4 pf-flex pf-flex-col pf-gap-4", className)} {...props} />
);
CardBody.displayName = "CardBody";

export const CardFooter = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("pf-mt-5 pf-flex pf-flex-wrap pf-items-center pf-justify-end pf-gap-2 pf-border-t pf-border-border pf-pt-4", className)} {...props} />
);
CardFooter.displayName = "CardFooter";
