import * as React from "react";
import { Download } from "lucide-react";
import {
  allocateMix,
  BPS_MAX,
  effectiveMixPct,
  fmtNum,
  fmtPct,
  fmtUSD,
  MIX_KEYS,
  MIX_PRESETS,
  mixTotal,
  normalizeNmls,
  OVERRIDE_SPLITS,
  periodLabelTitle,
  RETR_RANGE_OPTIONS,
  type MixKey,
  type RetrDateRange,
} from "@htl/proforma-core";
import { cn } from "../cn";
import { Button, Callout, Card, CardHeader, Field, Input, MoneyInput, Segmented } from "../primitives";
import type { ProForma } from "./useProForma";

export type CalculatorMode = "recruit" | "lo" | "admin";

export interface ProductionSectionProps {
  proforma: ProForma;
  mode: CalculatorMode;
  /** Pull live production for the NMLS in the form. Omit to hide the control. */
  onPull?: (nmls: string, range: RetrDateRange) => void | Promise<void>;
  pulling?: boolean;
  /** Link to the RETR PDF the figures came from, when there is one. */
  retrPdfUrl?: string | null;
  className?: string;
}

const MIX_LABELS: Record<MixKey, string> = { fha: "FHA", va: "VA", conv: "Conventional", nonqm: "Non-QM" };

/** A locked value drawn like a field: RETR-verified figures are read-only. */
function ReadOnly({ children, muted }: { children: React.ReactNode; muted?: boolean }) {
  return (
    <div
      className={cn(
        "pf-flex pf-h-11 pf-items-center pf-rounded pf-border pf-border-border pf-bg-surface-2 pf-px-3 pf-text-base pf-tabular-nums md:pf-h-10 md:pf-text-sm",
        muted ? "pf-text-ink-subtle" : "pf-font-medium pf-text-ink",
      )}
    >
      {children}
    </div>
  );
}

/**
 * Production: who, how much, and the terms. RETR-sourced figures are locked;
 * a manual pro forma is editable and says so. The split is derived from
 * volume; only an admin can pick a higher band.
 */
export function ProductionSection({ proforma, mode, onPull, pulling = false, retrPdfUrl, className }: ProductionSectionProps) {
  const { state, calc, actions, mixPreset } = proforma;
  const [range, setRange] = React.useState<RetrDateRange>(12);
  const [nmlsError, setNmlsError] = React.useState<string | null>(null);
  const period = periodLabelTitle(state.productionPeriodMonths);
  const locked = state.retrSourced;
  const counts = allocateMix(state.annualFiles, state.loanTypeMix);
  const total = Math.max(0, Math.round(state.annualFiles || 0));
  const mixSum = Math.round(mixTotal(state.loanTypeMix));
  const nmls = normalizeNmls(state.nmls);

  const pull = () => {
    if (!onPull) return;
    if (!nmls) {
      setNmlsError("Enter the NMLS number to pull production for.");
      return;
    }
    setNmlsError(null);
    void onPull(nmls, range);
  };

  return (
    <Card as="section" aria-labelledby="pf-production-h" className={cn("pf-flex pf-flex-col pf-gap-5", className)}>
      <CardHeader
        eyebrow="Production"
        title={<span id="pf-production-h">{locked ? "Verified production" : "Your production"}</span>}
        description={locked ? `${period} figures from RETR. They stay as pulled.` : "Enter the figures as you know them; the comparison updates as you type."}
      />

      <div className="pf-grid pf-gap-4 sm:pf-grid-cols-2">
        <Field label="Loan officer" className="sm:pf-col-span-2">
          <Input
            value={state.recruitName}
            onChange={e => actions.patch({ recruitName: e.target.value })}
            placeholder="Name"
            autoComplete="name"
          />
        </Field>

        <Field label={`${period} funded volume`} hint={locked ? undefined : "Shorthand works: 48m, 480k."}>
          {locked ? (
            <ReadOnly muted={!(state.annualVolume > 0)}>{state.annualVolume > 0 ? fmtUSD(state.annualVolume) : "Pull live data"}</ReadOnly>
          ) : (
            <MoneyInput value={state.annualVolume} onChange={v => actions.patch({ annualVolume: v })} placeholder="0" />
          )}
        </Field>

        <Field label={`${period} funded files`}>
          {locked ? (
            <ReadOnly muted={!(state.annualFiles > 0)}>{state.annualFiles > 0 ? fmtNum(state.annualFiles) : "—"}</ReadOnly>
          ) : (
            <Input
              type="number"
              inputMode="numeric"
              min={0}
              step={1}
              align="right"
              value={state.annualFiles || ""}
              placeholder="0"
              onChange={e => actions.patch({ annualFiles: Math.max(0, Math.round(+e.target.value || 0)) })}
            />
          )}
        </Field>

        <Field
          label="Current comp"
          hint={
            state.currentSplit != null
              ? `${Math.round(state.currentSplit * 100)} BPS = ${fmtPct(state.currentSplit, 2)} of volume on your current platform.`
              : `Basis points on your current platform (200 = 2.00%), up to ${BPS_MAX}.`
          }
        >
          <Input
            type="number"
            inputMode="numeric"
            min={0}
            max={BPS_MAX}
            step={1}
            align="right"
            trailing="BPS"
            value={state.currentSplit == null ? "" : Math.round(state.currentSplit * 100)}
            placeholder="e.g. 200"
            onChange={e => actions.setCurrentSplit(e.target.value === "" ? null : Math.min(BPS_MAX, Math.max(0, +e.target.value || 0)) / 100)}
          />
        </Field>

        <Field label="Average loan amount" hint="Volume ÷ files.">
          <ReadOnly muted={!(state.avgLoanAmount > 0)}>{state.avgLoanAmount > 0 ? fmtUSD(Math.round(state.avgLoanAmount)) : "—"}</ReadOnly>
        </Field>

        <Field label="NMLS number" error={nmlsError ?? undefined} hint={onPull ? "Pull live production from RETR for this number." : undefined}>
          <Input
            inputMode="numeric"
            autoComplete="off"
            value={state.nmls}
            onChange={e => {
              setNmlsError(null);
              actions.patch({ nmls: e.target.value });
            }}
            placeholder="123456"
          />
        </Field>

        {onPull ? (
          <div className="pf-flex pf-flex-col pf-gap-1.5 sm:pf-col-span-2">
            <span className="pf-text-sm pf-font-medium pf-text-ink">Live data</span>
            <div className="pf-flex pf-flex-wrap pf-gap-2">
              <Segmented
                aria-label="Look-back window"
                size="md"
                options={RETR_RANGE_OPTIONS.map(o => ({ value: String(o.value), label: o.label }))}
                value={String(range)}
                onValueChange={v => setRange(Number(v) as RetrDateRange)}
              />
              <Button variant="secondary" onClick={pull} loading={pulling} className="pf-shrink-0">
                {pulling ? "Pulling" : "Pull"}
              </Button>
            </div>
            <p className="pf-text-xs pf-text-ink-subtle">Figures reflect the window pulled, never annualized.</p>
          </div>
        ) : null}

        <Field
          label="Hometown Lending split"
          hint={
            mode === "admin"
              ? calc.splitSource === "override"
                ? `Override. This volume earns ${calc.derivedTier.loPct}/${calc.derivedTier.htlPct}; the override is recorded on send.`
                : "Set by annual volume. Pick a higher band to override; it is recorded on send."
              : "Set by annual volume: $24M and $48M a year are the band breaks."
          }
        >
          {mode === "admin" ? (
            <Segmented
              aria-label="Hometown Lending split"
              variant="pills"
              options={OVERRIDE_SPLITS.map(pct => ({ value: String(pct), label: `${pct} / ${100 - pct}` }))}
              value={String(calc.loSplitPct)}
              onValueChange={v => actions.setSplitOverride(Number(v))}
            />
          ) : (
            <ReadOnly>
              {calc.splitTier.loPct} / {calc.splitTier.htlPct}
            </ReadOnly>
          )}
        </Field>
      </div>

      <div className="pf-flex pf-flex-col pf-gap-3">
        <div className="pf-flex pf-flex-wrap pf-items-center pf-justify-between pf-gap-2">
          <span className="pf-text-sm pf-font-medium pf-text-ink">Loan type mix</span>
          {!locked ? (
            <Segmented
              aria-label="Loan mix preset"
              variant="pills"
              size="sm"
              options={MIX_PRESETS.map(p => ({ value: p.key, label: p.label }))}
              value={mixPreset}
              onValueChange={key => actions.setMixPreset(key)}
            />
          ) : null}
        </div>
        <div className="pf-grid pf-grid-cols-2 pf-gap-3 sm:pf-grid-cols-4">
          {MIX_KEYS.map(k => {
            const pct = effectiveMixPct(state.annualFiles, state.loanTypeMix, k);
            return (
              <Field
                key={k}
                label={MIX_LABELS[k]}
                hint={locked ? `${pct.toFixed(1)}%` : total > 0 ? `≈ ${counts[k]} files` : " "}
              >
                {locked ? (
                  <ReadOnly muted={total === 0}>{total > 0 ? fmtNum(counts[k]) : "—"}</ReadOnly>
                ) : (
                  <Input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={100}
                    step={1}
                    align="right"
                    trailing="%"
                    value={state.loanTypeMix[k]}
                    onChange={e => actions.setMixPct(k, +e.target.value)}
                  />
                )}
              </Field>
            );
          })}
        </div>
        {!locked && mixSum !== 100 ? (
          <Callout tone="warning">The mix adds to {mixSum}%. Adjust it so the four types total 100%.</Callout>
        ) : null}
        <p className="pf-text-xs pf-text-ink-subtle">
          FHA stays Broker (2.75% cap). VA and Conventional route to Correspondent when that channel is on; Non-QM routes to Correspondent Non-QM.
        </p>
      </div>

      {retrPdfUrl ? (
        <a
          href={retrPdfUrl}
          target="_blank"
          rel="noreferrer"
          className="pf-inline-flex pf-items-center pf-gap-1.5 pf-self-start pf-text-sm pf-text-primary pf-underline pf-underline-offset-4 pf-outline-none focus-visible:pf-ring-2 focus-visible:pf-ring-ring"
        >
          <Download className="pf-size-4" aria-hidden="true" /> RETR report on file{nmls ? ` for NMLS ${nmls}` : ""}
        </a>
      ) : null}

      {!locked && state.annualVolume > 0 ? (
        <Callout tone="neutral" icon={null}>
          <span className="pf-font-medium pf-text-ink">Self-reported production.</span> These figures were entered by hand, not verified against RETR records
          {onPull ? "; pull live data above to replace them" : ""}.
        </Callout>
      ) : null}
    </Card>
  );
}
