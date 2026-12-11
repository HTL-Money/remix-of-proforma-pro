import * as React from "react";
import { Users } from "lucide-react";
import type { RetrDateRange } from "@htl/proforma-core";
import { cn } from "../cn";
import { Button, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../primitives";
import { BucketsTable } from "./BucketsTable";
import { ComparisonLedger } from "./ComparisonLedger";
import { ProductionSection, type CalculatorMode } from "./ProductionSection";
import { ResultsBar } from "./ResultsBar";
import { SendRecapCard, type SendRecapCardProps } from "./SendRecapCard";
import { TeamCard, TeamDialog } from "./TeamDialog";
import type { ProForma } from "./useProForma";

export interface ProFormaCalculatorProps {
  proforma: ProForma;
  /** `recruit`: self-serve, with the send card. `lo`: a signed-in loan officer.
   *  `admin`: adds the split override. Chrome only; the server re-checks. */
  mode: CalculatorMode;
  /** Pull live production for an NMLS. Omit to hide the control. */
  onPull?: (nmls: string, range: RetrDateRange) => void | Promise<void>;
  pulling?: boolean;
  retrPdfUrl?: string | null;
  /** The recruit's send action. Omit to hide the send card. */
  send?: Pick<SendRecapCardProps, "onSend" | "bookingUrl" | "bookingLabel" | "emptyReason">;
  /** Show the team card. Off for a recruit who said they have no payroll. */
  showTeam?: boolean;
  /** Ask "Do you have current payroll?" once. The answer comes back here;
   *  "yes" also opens the team editor. */
  askPayroll?: boolean;
  onPayrollAnswer?: (hasPayroll: boolean) => void;
  /** The sticky phone bar with the headline figure. */
  resultsBar?: boolean;
  className?: string;
}

/**
 * The whole calculator: production and buckets on the left, the comparison
 * on the right (sticky), one column with a results bar on a phone. Every
 * piece is also exported alone for a host that wants a different layout.
 */
export function ProFormaCalculator({
  proforma,
  mode,
  onPull,
  pulling,
  retrPdfUrl,
  send,
  showTeam = true,
  askPayroll = false,
  onPayrollAnswer,
  resultsBar = true,
  className,
}: ProFormaCalculatorProps) {
  const { state, calc, actions, ledger, corrActive, hasPayroll } = proforma;
  const [teamOpen, setTeamOpen] = React.useState(false);
  const promptOpen = askPayroll && !hasPayroll && !teamOpen;

  return (
    <div className={cn("pf-flex pf-flex-col pf-gap-6", resultsBar && "pf-pb-20 lg:pf-pb-0", className)}>
      {/* minmax(0, …) columns and min-w-0 items: a wide table inside a card
          scrolls within the card instead of widening the whole page. The
          comparison spans the production and team rows and sticks beside
          them; the six-column buckets table takes the full width below. */}
      <div className="pf-grid pf-grid-cols-[minmax(0,1fr)] pf-items-start pf-gap-6 lg:pf-grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <ProductionSection proforma={proforma} mode={mode} onPull={onPull} pulling={pulling} retrPdfUrl={retrPdfUrl} className="pf-order-1 pf-min-w-0 lg:pf-col-start-1" />

        <div className={cn("pf-order-2 pf-min-w-0 lg:pf-col-start-2 lg:pf-row-start-1 lg:pf-self-start lg:pf-sticky lg:pf-top-6", showTeam && "lg:pf-row-span-2")}>
          <ComparisonLedger
            ledger={ledger}
            strategyLabel={corrActive ? "Broker + Correspondent" : "Broker only"}
            channel={{
              corrActive,
              buckets: state.buckets,
              onCorrEnabled: actions.setCorrEnabled,
              onBucketActive: (key, active) => actions.setBucket(key, { active }),
            }}
          >
            {send ? <SendRecapCard {...send} /> : null}
          </ComparisonLedger>
        </div>

        {showTeam ? <TeamCard employees={state.employees} calc={calc} onEdit={() => setTeamOpen(true)} className="pf-order-3 pf-min-w-0 lg:pf-col-start-1" /> : null}

        <BucketsTable proforma={proforma} className="pf-order-4 pf-min-w-0 lg:pf-col-span-2" />
      </div>

      <TeamDialog
        open={teamOpen}
        onOpenChange={setTeamOpen}
        employees={state.employees}
        calc={calc}
        onAdd={actions.addEmployee}
        onUpdate={actions.updateEmployee}
        onRemove={actions.removeEmployee}
      />

      {/* "No" lands on a pro forma with no payroll concept anywhere; "yes"
          chains into the team editor. Dismissing is "not now", not "no". */}
      <Dialog open={promptOpen} onOpenChange={open => { if (!open) onPayrollAnswer?.(false); }}>
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle className="pf-flex pf-items-center pf-gap-2">
              <Users className="pf-size-5 pf-text-accent" aria-hidden="true" /> Team and payroll
            </DialogTitle>
            <DialogDescription>Do you have current payroll: a processor, an assistant or a loan partner you pay for?</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="secondary" onClick={() => onPayrollAnswer?.(false)}>
              No
            </Button>
            <Button
              onClick={() => {
                onPayrollAnswer?.(true);
                setTeamOpen(true);
              }}
            >
              Yes, add my team
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {resultsBar ? <ResultsBar ledger={ledger} /> : null}
    </div>
  );
}
