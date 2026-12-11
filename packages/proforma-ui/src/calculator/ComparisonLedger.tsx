import * as React from "react";
import { CORR_FEE, fmtUSD, periodLabel, type Bucket, type ChannelKey, type Ledger } from "@htl/proforma-core";
import { cn } from "../cn";
import { Card, Label, Segmented, Switch, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../primitives";
import { fmtDiff, fmtLedger, fmtSignedUSD } from "./format";

export interface ChannelStrategyProps {
  corrActive: boolean;
  buckets: Bucket[];
  onCorrEnabled: (on: boolean) => void;
  onBucketActive: (key: ChannelKey, active: boolean) => void;
  disabled?: boolean;
}

/** Broker only, or broker plus the correspondent channel per loan type. */
export function ChannelStrategy({ corrActive, buckets, onCorrEnabled, onBucketActive, disabled }: ChannelStrategyProps) {
  const corr = buckets.filter(b => b.channel === "Correspondent");
  return (
    <div className="pf-flex pf-flex-col pf-gap-3">
      <div className="pf-flex pf-flex-wrap pf-items-center pf-justify-between pf-gap-2">
        <span className="pf-text-sm pf-font-medium pf-text-ink">Channel</span>
        <Segmented
          aria-label="Channel strategy"
          size="sm"
          disabled={disabled}
          options={[
            { value: "broker", label: "Broker only" },
            { value: "corr", label: "Broker + Correspondent" },
          ]}
          value={corrActive ? "corr" : "broker"}
          onValueChange={v => onCorrEnabled(v === "corr")}
        />
      </div>
      {corrActive ? (
        <div className="pf-flex pf-flex-wrap pf-gap-x-5 pf-gap-y-2">
          {corr.map(b => {
            const id = `pf-corr-${b.key}`;
            return (
              <div key={b.key} className="pf-flex pf-items-center pf-gap-2">
                <Switch id={id} checked={b.active} disabled={disabled} onCheckedChange={v => onBucketActive(b.key, v)} />
                <Label htmlFor={id} className="pf-font-normal">
                  {b.label}
                </Label>
              </div>
            );
          })}
        </div>
      ) : null}
      <p className="pf-text-xs pf-text-ink-subtle">
        Correspondent funds VA, Conventional and Non-QM at {fmtUSD(CORR_FEE)} a file. FHA always stays Broker.
      </p>
    </div>
  );
}

export interface ComparisonLedgerProps {
  ledger: Ledger;
  /** Controls for the channel strategy; omit to show the ledger alone. */
  channel?: ChannelStrategyProps;
  /** Hometown-side strategy, named under the column header. */
  strategyLabel?: string;
  /** Rendered under the table: the send card, a note. */
  children?: React.ReactNode;
  id?: string;
  className?: string;
}

/**
 * The hero: one sentence, one number, then Metric · Today · At Hometown ·
 * Difference. The difference column is bold; the gain is the only green
 * number on the screen.
 */
export function ComparisonLedger({ ledger, channel, strategyLabel, children, id = "pf-comparison", className }: ComparisonLedgerProps) {
  const gain = ledger.gainAnnual;
  const period = periodLabel(ledger.periodMonths);
  const annual = ledger.rows.find(r => r.key === "annual");
  return (
    <Card as="section" id={id} aria-labelledby={`${id}-h`} className={cn("pf-flex pf-flex-col pf-gap-5 pf-scroll-mt-20", className)}>
      <div className="pf-flex pf-flex-col pf-gap-2">
        <p className="pf-text-2xs pf-font-semibold pf-uppercase pf-tracking-[0.1em] pf-text-ink-subtle">Comparison</p>
        {ledger.hasComparison && gain != null ? (
          <h2 id={`${id}-h`} className="pf-font-display pf-text-2xl pf-font-semibold pf-leading-tight pf-text-primary md:pf-text-3xl">
            At your current volume, Hometown Lending pays{" "}
            <span className={cn("pf-whitespace-nowrap pf-tabular-nums", gain >= 0 ? "pf-text-accent" : "pf-text-danger")}>{fmtSignedUSD(gain)}</span>{" "}
            {gain >= 0 ? "more" : "less"} {period === "annual" ? "per year" : `over the ${period.replace(/^previous /, "")}`}.
          </h2>
        ) : (
          <h2 id={`${id}-h`} className="pf-font-display pf-text-2xl pf-font-semibold pf-leading-tight pf-text-primary md:pf-text-3xl">
            Your net comp at Hometown Lending: <span className="pf-whitespace-nowrap pf-tabular-nums pf-text-accent">{fmtUSD(annual?.htl ?? 0)}</span>
            {period === "annual" ? " a year" : ` for the ${period.replace(/^previous /, "")}`}.
          </h2>
        )}
        <p className="pf-text-sm pf-text-ink-muted">
          {ledger.hasComparison && ledger.gainMonthly != null
            ? `${fmtSignedUSD(ledger.gainMonthly)} a month, net of fees${strategyLabel ? ` · ${strategyLabel}` : ""}.`
            : "Enter your current comp in BPS to see the difference side by side."}
        </p>
      </div>

      {channel ? <ChannelStrategy {...channel} /> : null}

      <Table>
        <TableHead>
          <TableRow>
            <TableHeader>Metric</TableHeader>
            <TableHeader numeric>Today</TableHeader>
            <TableHeader numeric>At Hometown</TableHeader>
            <TableHeader numeric emphasis>
              Difference
            </TableHeader>
          </TableRow>
        </TableHead>
        <TableBody>
          {ledger.rows.map(r => (
            <TableRow key={r.key}>
              <TableCell className="pf-text-ink-muted">{r.label}</TableCell>
              <TableCell numeric className={cn(r.today == null && "pf-text-ink-subtle")}>
                {fmtLedger(r.today, r.format)}
              </TableCell>
              <TableCell numeric>{fmtLedger(r.htl, r.format)}</TableCell>
              <TableCell numeric emphasis className={cn(r.diff == null && "pf-font-normal pf-text-ink-subtle", r.diff != null && r.diff < 0 && "pf-text-danger")}>
                {fmtDiff(r.diff, r.format)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {children}
    </Card>
  );
}
