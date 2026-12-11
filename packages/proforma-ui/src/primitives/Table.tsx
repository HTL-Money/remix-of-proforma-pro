import * as React from "react";
import { cn } from "../cn";

export interface TableProps extends React.TableHTMLAttributes<HTMLTableElement> {
  /** Class for the scrolling wrapper. */
  wrapperClassName?: string;
}

/**
 * The ledger. Numbers right-aligned in tabular figures (`numeric`), a hairline
 * between rows, no zebra striping, no vertical rules. Wraps itself in a
 * horizontal scroller, with a scroll shadow on whichever edge has more table
 * past it, so a six-column table survives a phone and says so.
 */
export const Table = React.forwardRef<HTMLTableElement, TableProps>(({ className, wrapperClassName, ...props }, ref) => {
  const wrap = React.useRef<HTMLDivElement>(null);
  // A region that actually scrolls has to be reachable from the keyboard
  // (WCAG 2.1.1); one that does not should not be an extra tab stop.
  const [scrolls, setScrolls] = React.useState(false);
  React.useEffect(() => {
    const el = wrap.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const check = () => setScrolls(el.scrollWidth > el.clientWidth + 1);
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => ro.disconnect();
  }, []);
  return (
    <div
      ref={wrap}
      tabIndex={scrolls ? 0 : undefined}
      className={cn(
        "pf-scroll-x pf-w-full pf-overflow-x-auto pf-rounded-sm pf-outline-none focus-visible:pf-ring-2 focus-visible:pf-ring-ring focus-visible:pf-ring-offset-2 focus-visible:pf-ring-offset-surface",
        wrapperClassName,
      )}
    >
      <table ref={ref} className={cn("pf-w-full pf-caption-bottom pf-text-sm pf-text-ink", className)} {...props} />
    </div>
  );
});
Table.displayName = "Table";

export const TableHead = React.forwardRef<HTMLTableSectionElement, React.HTMLAttributes<HTMLTableSectionElement>>(
  ({ className, ...props }, ref) => <thead ref={ref} className={cn("[&_tr]:pf-border-b [&_tr]:pf-border-border", className)} {...props} />,
);
TableHead.displayName = "TableHead";

export const TableBody = React.forwardRef<HTMLTableSectionElement, React.HTMLAttributes<HTMLTableSectionElement>>(
  ({ className, ...props }, ref) => <tbody ref={ref} className={cn("[&_tr:last-child]:pf-border-0", className)} {...props} />,
);
TableBody.displayName = "TableBody";

export const TableFoot = React.forwardRef<HTMLTableSectionElement, React.HTMLAttributes<HTMLTableSectionElement>>(
  ({ className, ...props }, ref) => (
    <tfoot ref={ref} className={cn("pf-border-t-2 pf-border-primary pf-font-semibold [&>tr]:pf-border-0", className)} {...props} />
  ),
);
TableFoot.displayName = "TableFoot";

export interface TableRowProps extends React.HTMLAttributes<HTMLTableRowElement> {
  /** Highlight (the current tier, the selected recruit). */
  selected?: boolean;
}

export const TableRow = React.forwardRef<HTMLTableRowElement, TableRowProps>(({ className, selected, ...props }, ref) => (
  <tr
    ref={ref}
    data-selected={selected || undefined}
    className={cn("pf-border-b pf-border-border", selected && "pf-bg-primary-soft", className)}
    {...props}
  />
));
TableRow.displayName = "TableRow";

export interface TableCellProps extends React.TdHTMLAttributes<HTMLTableCellElement> {
  /** Right-align with tabular figures. Numbers never wrap: a wide ledger scrolls sideways on a phone instead. */
  numeric?: boolean;
  /** Bold: the column the reader should land on (the difference). */
  emphasis?: boolean;
}

export const TableHeader = React.forwardRef<HTMLTableCellElement, TableCellProps>(({ className, numeric, emphasis, ...props }, ref) => (
  <th
    ref={ref}
    scope={props.scope ?? "col"}
    className={cn(
      "pf-px-3 pf-py-2.5 pf-text-left pf-align-bottom pf-text-2xs pf-font-semibold pf-uppercase pf-tracking-[0.08em] pf-text-ink-subtle",
      "first:pf-pl-0 last:pf-pr-0",
      numeric && "pf-whitespace-nowrap pf-text-right pf-tabular-nums",
      emphasis && "pf-text-ink",
      className,
    )}
    {...props}
  />
));
TableHeader.displayName = "TableHeader";

export const TableCell = React.forwardRef<HTMLTableCellElement, TableCellProps>(({ className, numeric, emphasis, ...props }, ref) => (
  <td
    ref={ref}
    className={cn(
      "pf-px-3 pf-py-3 pf-align-middle",
      "first:pf-pl-0 last:pf-pr-0",
      numeric && "pf-whitespace-nowrap pf-text-right pf-tabular-nums",
      emphasis && "pf-font-semibold pf-text-ink",
      className,
    )}
    {...props}
  />
));
TableCell.displayName = "TableCell";

export const TableCaption = React.forwardRef<HTMLTableCaptionElement, React.HTMLAttributes<HTMLTableCaptionElement>>(
  ({ className, ...props }, ref) => (
    <caption ref={ref} className={cn("pf-mt-3 pf-text-left pf-text-xs pf-text-ink-subtle", className)} {...props} />
  ),
);
TableCaption.displayName = "TableCaption";
