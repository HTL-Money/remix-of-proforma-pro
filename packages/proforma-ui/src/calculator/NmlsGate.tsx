import * as React from "react";
import { ArrowRight, Percent, Search } from "lucide-react";
import { BPS_MAX, bpsToSplit, normalizeNmls } from "@htl/proforma-core";
import { cn } from "../cn";
import { PfRoot } from "../PfRoot";
import { Button, Field, Input } from "../primitives";

export interface NmlsGateSubmission {
  /** Digits only. */
  nmls: string;
  /** Current comp as a percent (BPS ÷ 100), or null when left blank. */
  currentSplit: number | null;
}

export interface NmlsGateProps {
  onSubmit: (entry: NmlsGateSubmission) => void | Promise<void>;
  onSkip?: () => void;
  busy?: boolean;
  /** Brand mark above the title. */
  logo?: React.ReactNode;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  /** Fill the viewport (the page), or sit inline (a host's panel, the gallery). */
  fullScreen?: boolean;
  className?: string;
}

/**
 * The front door: an NMLS number, optionally the recruit's current comp, and
 * one button. The host looks the number up; this form only validates it.
 */
export function NmlsGate({
  onSubmit,
  onSkip,
  busy = false,
  logo,
  title = "LO Pro Forma",
  subtitle = "Enter your NMLS number and we pull your production.",
  fullScreen = true,
  className,
}: NmlsGateProps) {
  const [nmls, setNmls] = React.useState("");
  const [bps, setBps] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  // The page's one h1 when it is the page; a section heading when inline.
  const Heading = fullScreen ? "h1" : "h2";

  const submit = () => {
    const clean = normalizeNmls(nmls);
    if (!clean) {
      setError("Enter the NMLS number, digits only (123456).");
      return;
    }
    setError(null);
    void onSubmit({ nmls: clean, currentSplit: bpsToSplit(bps) });
  };

  return (
    <PfRoot className={cn("pf-flex pf-items-center pf-justify-center pf-bg-primary pf-px-4 pf-py-12 pf-text-primary-fg", fullScreen && "pf-min-h-screen", className)}>
      <div className="pf-flex pf-w-full pf-max-w-md pf-flex-col pf-gap-8">
        <div className="pf-flex pf-flex-col pf-items-center pf-gap-4 pf-text-center">
          {logo}
          <div className="pf-flex pf-flex-col pf-gap-1.5">
            <Heading className="pf-font-display pf-text-3xl pf-font-semibold pf-leading-tight pf-text-primary-fg md:pf-text-4xl">{title}</Heading>
            <p className="pf-text-sm pf-text-primary-fg/75">{subtitle}</p>
          </div>
        </div>
        <form
          className="pf-flex pf-flex-col pf-gap-4 pf-rounded-lg pf-border pf-border-border pf-bg-surface pf-p-5 pf-text-ink pf-shadow-lg md:pf-p-6"
          onSubmit={e => {
            e.preventDefault();
            submit();
          }}
        >
          <Field label="NMLS number" error={error ?? undefined}>
            <Input
              autoFocus
              inputMode="numeric"
              autoComplete="off"
              size="lg"
              leading={<Search aria-hidden="true" />}
              value={nmls}
              disabled={busy}
              placeholder="123456"
              onChange={e => {
                setNmls(e.target.value);
                setError(null);
              }}
            />
          </Field>
          <Field label="Current comp in BPS (optional)" hint={`200 = 2.00%, up to ${BPS_MAX}. It powers the side-by-side; skip it if you're not sure.`}>
            <Input
              inputMode="numeric"
              autoComplete="off"
              size="lg"
              leading={<Percent aria-hidden="true" />}
              value={bps}
              disabled={busy}
              placeholder="e.g. 200"
              onChange={e => setBps(e.target.value)}
            />
          </Field>
          <Button type="submit" variant="accent" size="lg" loading={busy} className="pf-w-full">
            {busy ? "Looking up" : "Continue"} {!busy ? <ArrowRight aria-hidden="true" /> : null}
          </Button>
        </form>
        {onSkip ? (
          <div className="pf-text-center">
            <Button variant="link" onClick={onSkip} disabled={busy} className="pf-text-primary-fg/70 hover:pf-text-primary-fg">
              Start without an NMLS number
            </Button>
          </div>
        ) : null}
      </div>
    </PfRoot>
  );
}
