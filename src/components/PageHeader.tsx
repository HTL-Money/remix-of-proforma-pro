import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface PageHeaderProps {
  /** Small uppercase line above the title ("Recruiting", "Hometown Lending"). */
  eyebrow?: ReactNode;
  title: ReactNode;
  /** One plain sentence on what the page is for. */
  description?: ReactNode;
  /** Right-aligned controls; they wrap under the title on a phone. */
  actions?: ReactNode;
  className?: string;
}

/** The top of every team page: title on the left, actions on the right. */
export const PageHeader = ({ eyebrow, title, description, actions, className }: PageHeaderProps) => (
  <header className={cn("flex flex-wrap items-end justify-between gap-x-6 gap-y-4", className)}>
    <div className="min-w-0 flex flex-col gap-1">
      {eyebrow ? <p className="text-2xs font-semibold uppercase tracking-[0.12em] text-pf-ink-subtle">{eyebrow}</p> : null}
      <h1 className="font-display text-2xl font-semibold leading-tight text-pf-primary md:text-3xl">{title}</h1>
      {description ? <p className="max-w-2xl text-sm text-pf-ink-muted">{description}</p> : null}
    </div>
    {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
  </header>
);
