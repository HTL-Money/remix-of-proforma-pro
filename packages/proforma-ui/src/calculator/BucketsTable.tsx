import * as React from "react";
import { BROKER_CAP, CORR_FEE, CORR_MAX, CORR_MIN, fmtPct, fmtUSD, NONQM_FEE, QM_FEE } from "@htl/proforma-core";
import { cn } from "../cn";
import { Card, CardHeader, Input, Table, TableBody, TableCaption, TableCell, TableFoot, TableHead, TableHeader, TableRow } from "../primitives";
import type { ProForma } from "./useProForma";

export interface BucketsTableProps {
  proforma: ProForma;
  className?: string;
}

/** Where the files go and what each bucket nets. Correspondent comp is editable inside its band. */
export function BucketsTable({ proforma, className }: BucketsTableProps) {
  const { state, calc, actions, hasPayroll } = proforma;
  const rows = state.buckets.filter(b => b.active && b.key !== "broker_nonqm");
  return (
    <Card as="section" aria-labelledby="pf-buckets-h" className={cn("pf-flex pf-flex-col pf-gap-4", className)}>
      <CardHeader eyebrow="Production buckets" title={<span id="pf-buckets-h">By channel and loan type</span>} />
      <Table>
        <TableHead>
          <TableRow>
            <TableHeader>Bucket</TableHeader>
            <TableHeader numeric>Files</TableHeader>
            <TableHeader numeric>Volume</TableHeader>
            <TableHeader numeric>Comp</TableHeader>
            <TableHeader numeric>{hasPayroll ? "Net before payroll" : "LO net"}</TableHeader>
            {hasPayroll ? <TableHeader numeric emphasis>Net after payroll</TableHeader> : null}
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map(b => {
            const c = calc.buckets.find(x => x.bucket.key === b.key);
            const broker = b.channel === "Broker";
            const fee = b.channel === "Correspondent" ? CORR_FEE : b.loanType === "QM" ? QM_FEE : NONQM_FEE;
            return (
              <TableRow key={b.key}>
                <TableCell>
                  <div className="pf-font-medium pf-text-ink">{b.label}</div>
                  <div className="pf-text-xs pf-text-ink-subtle">
                    {b.channel} · {b.loanType} · {fmtUSD(fee)}/file
                  </div>
                </TableCell>
                {/* The allocated count lives on the calc's resolved bucket;
                    the state's own fileCount is a stale back-compat field. */}
                <TableCell numeric>{c ? c.bucket.fileCount : "—"}</TableCell>
                <TableCell numeric>{c ? fmtUSD(c.dollarVolume, { compact: true }) : "—"}</TableCell>
                <TableCell numeric>
                  {broker ? (
                    <span title={`Broker comp is capped at ${BROKER_CAP}%`}>{fmtPct(b.compPct, 2)}</span>
                  ) : (
                    <Input
                      aria-label={`${b.label} comp percent`}
                      type="number"
                      inputMode="decimal"
                      size="sm"
                      align="right"
                      trailing="%"
                      step={0.05}
                      min={CORR_MIN}
                      max={CORR_MAX}
                      value={b.compPct}
                      title={`Correspondent comp between ${CORR_MIN}% and ${CORR_MAX}%`}
                      onChange={e => actions.setBucket(b.key, { compPct: +e.target.value || 0 })}
                      className="pf-ml-auto pf-w-24"
                    />
                  )}
                </TableCell>
                <TableCell numeric emphasis={!hasPayroll}>{c ? fmtUSD(c.loNetBeforeHoldback) : "—"}</TableCell>
                {hasPayroll ? <TableCell numeric emphasis>{c ? fmtUSD(c.initialLoCash) : "—"}</TableCell> : null}
              </TableRow>
            );
          })}
        </TableBody>
        <TableFoot>
          <TableRow>
            <TableCell>Total</TableCell>
            <TableCell numeric>{calc.totals.totalActiveFiles}</TableCell>
            <TableCell numeric>{fmtUSD(state.annualVolume, { compact: true })}</TableCell>
            <TableCell numeric />
            <TableCell numeric>{fmtUSD(calc.totals.loNetBeforeHoldback)}</TableCell>
            {hasPayroll ? <TableCell numeric>{fmtUSD(calc.totals.initialLoCash)}</TableCell> : null}
          </TableRow>
        </TableFoot>
        <TableCaption>
          Files follow the loan type mix. Broker fees are {fmtUSD(QM_FEE)} (QM) and {fmtUSD(NONQM_FEE)} (Non-QM) a file; Correspondent is a flat{" "}
          {fmtUSD(CORR_FEE)} funding fee. Broker comp is capped at {BROKER_CAP}%; Correspondent comp runs {CORR_MIN}% to {CORR_MAX}%.
        </TableCaption>
      </Table>
    </Card>
  );
}
