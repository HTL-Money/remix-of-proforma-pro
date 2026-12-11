import { useState } from "react";
import type { StoredRetrReport } from "@htl/proforma-core";
import { NmlsGate as GateForm, type NmlsGateSubmission } from "@htl/proforma-ui";
import { toast } from "@/hooks/use-toast";
import { BrandMark } from "@/components/BrandMark";
import { useAuth } from "@/lib/auth";
import { isCloudConfigured, lookupRetrReport } from "@/lib/retrReportStore";

interface NmlsGateProps {
  onEnter: (result: { nmls: string; report: StoredRetrReport | null; currentSplit: number | null }) => void;
  onSkip: () => void;
}

/**
 * The front door, bound to this app: the package renders the form and
 * validates the number; this wrapper does the lookup and the toasts.
 */
export const NmlsGate = ({ onEnter, onSkip }: NmlsGateProps) => {
  const [busy, setBusy] = useState(false);
  const { authRequired, user } = useAuth();
  // Anonymous visitors get the live RETR API only — the shared report store
  // is authenticated-only under RLS and the query would just fail.
  const isTeamMember = !authRequired || !!user;

  const submit = async ({ nmls, currentSplit }: NmlsGateSubmission) => {
    if (!isCloudConfigured()) {
      toast({ title: "Working locally", description: "Supabase isn't configured, so no RETR data could be pulled for this NMLS." });
      onEnter({ nmls, report: null, currentSplit });
      return;
    }
    setBusy(true);
    try {
      const report = await lookupRetrReport(nmls, { sharedStore: isTeamMember });
      onEnter({ nmls, report, currentSplit });
    } catch (e) {
      toast({ title: "Lookup failed", description: e instanceof Error ? e.message : String(e), variant: "destructive" });
      onEnter({ nmls, report: null, currentSplit });
    } finally {
      setBusy(false);
    }
  };

  return (
    <GateForm
      onSubmit={submit}
      onSkip={onSkip}
      busy={busy}
      logo={<BrandMark size="lg" />}
      subtitle="Enter the loan officer's NMLS number to pull in their production."
    />
  );
};
