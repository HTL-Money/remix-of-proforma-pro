import * as React from "react";
import { cn } from "../cn";

export interface TableProps extends React.TableHTMLAttributes<HTMLTableElement> {
  /** Class for the scrolling wrapper. */
  wrapperClassName?: string;
  /** Tighter rows for dense ledgers. */
  density?: "comfortable" | "compact";
}

const DensityContext = React.createContext<"comfortable" | "compact">("comfortable");

/**
 * The ledger. Numbers right-aligned in tabular figures (`numeric`), a hairline
 * between rows, no zebra striping, no vertical rules. Wraps itself in a
 * horizontal scroller so a six-column table survives a phone.
 */
export const Table = React.forwardRef<HTMLTableElement, TableProps>(
  ({ className, wrapperClassName, density = "comfortable", ...props }, ref) => (
    <DensityContext.Provider value={density}>
      <div className={cn("pf-w-full pf-overflow-x-auto", wrapperClassName)}>
        <table ref={ref} className={cn("pf-w-full pf-caption-bottom pf-text-sm pf-text-ink", className)} {...props} />
      </div>
    </DensityContext.Provider>
  ),
);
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
  /** Hover tint, for rows that open something. Pair it with a click handler and a focusable cell. */
  interactive?: boolean;
  /** Highlight (the current tier, the selected recruit). */
  selected?: boolean;
}

export const TableRow = React.forwardRef<HTMLTableRowElement, TableRowProps>(
  ({ className, interactive, selected, ...props }, ref) => (
    <tr
      ref={ref}
      data-selected={selected || undefined}
      className={cn(
        "pf-border-b pf-border-border pf-transition-colors",
        interactive && "hover:pf-bg-surface-2",
        selected && "pf-bg-primary-soft",
        className,
      )}
      {...props}
    />
  ),
);
TableRow.displayName = "TableRow";

export interface TableCellProps extends React.TdHTMLAttributes<HTMLTableCellElement> {
  /** Right-align with tabular figures. */
  numeric?: boolean;
  /** Bold: the column the reader should land on (the difference). */
  emphasis?: boolean;
}

export const TableHeader = React.forwardRef<HTMLTableCellElement, TableCellProps>(
  ({ className, numeric, emphasis, ...props }, ref) => {
    const density = React.useContext(DensityContext);
    return (
      <th
        ref={ref}
        scope={props.scope ?? "col"}
        className={cn(
          "pf-px-3 pf-text-left pf-align-bottom pf-text-[11px] pf-font-semibold pf-uppercase pf-tracking-[0.08em] pf-text-ink-subtle",
          density === "compact" ? "pf-py-1.5" : "pf-py-2.5",
          "first:pf-pl-0 last:pf-pr-0",
          numeric && "pf-whitespace-nowrap pf-text-right pf-tabular-nums",
          emphasis && "pf-text-ink",
          className,
        )}
        {...props}
      />
    );
  },
);
TableHeader.displayName = "TableHeader";

export const TableCell = React.forwardRef<HTMLTableCellElement, TableCellProps>(
  ({ className, numeric, emphasis, ...props }, ref) => {
    const density = React.useContext(DensityContext);
    return (
      <td
        ref={ref}
        className={cn(
          "pf-px-3 pf-align-middle",
          density === "compact" ? "pf-py-1.5" : "pf-py-3",
          "first:pf-pl-0 last:pf-pr-0",
          // Numbers never wrap: a six-column ledger scrolls sideways on a phone instead.
          numeric && "pf-whitespace-nowrap pf-text-right pf-tabular-nums",
          emphasis && "pf-font-semibold pf-text-ink",
          className,
        )}
        {...props}
      />
    );
  },
);
TableCell.displayName = "TableCell";

export const TableCaption = React.forwardRef<HTMLTableCaptionElement, React.HTMLAttributes<HTMLTableCaptionElement>>(
  ({ className, ...props }, ref) => (
    <caption ref={ref} className={cn("pf-mt-3 pf-text-left pf-text-xs pf-text-ink-subtle", className)} {...props} />
  ),
);
TableCaption.displayName = "TableCaption";
