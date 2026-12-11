import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ListChecks, RotateCcw } from "lucide-react";
import type { ModelState, RetrDateRange, StoredRetrReport } from "@htl/proforma-core";
import { applyRetrResult, defaultState, fmtUSD, mergeStoredState, normalizeNmls, periodLabel, resumeOrOverwrite } from "@htl/proforma-core";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
  Button,
  PfRoot,
  ProFormaCalculator,
  useProForma,
  type CalculatorMode,
} from "@htl/proforma-ui";
import { toast } from "@/hooks/use-toast";
import { BrandMark } from "@/components/BrandMark";
import { CloudSave } from "@/components/CloudSave";
import { NmlsGate } from "@/components/NmlsGate";
import { useAuth } from "@/lib/auth";
import { bpsToSplit } from "@/lib/bps";
import { submitPublicProforma } from "@/lib/proformaStore";
import { getReferralToken, storeReferralToken } from "@/lib/referral";
import { isCloudConfigured, lookupRetrReport } from "@/lib/retrReportStore";
import { sendFullRecap } from "@/lib/sendFullRecap";

const STORAGE_KEY = "htl_lo_proforma_v7"; // v7: zeroed-out defaults (drop pre-filled v6 drafts)
const GATE_KEY = "htl_nmls_gate_v1";
// Recruits: "I don't have payroll" is remembered for the session only, so a
// fresh visit asks again (a different recruit may be on this device).
const NO_PAYROLL_KEY = "htl_no_payroll_v1";
// Aryan's live Microsoft Bookings page.
const BOOKING_URL = "https://outlook.office.com/bookwithme/user/6ae2ff896ce64b4085b2e829a6228568@hometownlend.com?anonymous&ismsaljsauthenabled&ep=pcard";

const loadState = (): ModelState => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return mergeStoredState(JSON.parse(raw));
  } catch {
    // Corrupt or legacy JSON in localStorage: fall through to defaults rather
    // than white-screening the calculator.
  }
  return defaultState();
};

const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e));

/**
 * The calculator page. The calculator itself is `@htl/proforma-ui`'s; this
 * page owns what is specific to this app: who the visitor is, the NMLS gate
 * and the deep link, the RETR lookups, local persistence, the cloud save and
 * the recap send.
 */
const Index = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const deepLinkNmls = normalizeNmls(searchParams.get("nmls") ?? "");
  // The consent redirect carries the recruit's current comp (typed by the
  // inviting LO) so the comparison they asked for has a "today" column.
  const deepLinkSplit = bpsToSplit(searchParams.get("bps") ?? "");
  const deepLinkRef = searchParams.get("ref");
  // Recruit PURL: stash ?ref= for the whole session BEFORE anything strips
  // query params (the deep-link effect below replaces them), so the token
  // survives the gate and rides along when the recap is sent.
  storeReferralToken(deepLinkRef);

  const { authRequired, loading: authLoading, user, isAdmin } = useAuth();
  // Cloud saves, the team RETR store and the split override are for the
  // team. When Supabase isn't configured there is no login, so everyone's
  // "team". `isAdmin` is chrome only — the server re-checks every write.
  const isTeamMember = !authRequired || !!user;
  const mode: CalculatorMode = !isTeamMember ? "recruit" : isAdmin === true ? "admin" : "lo";

  const proforma = useProForma(loadState);
  const { state, calc, actions, hasPayroll } = proforma;
  const [gated, setGated] = useState(() => !sessionStorage.getItem(GATE_KEY) && !deepLinkNmls);
  const [retrPdfUrl, setRetrPdfUrl] = useState<string | null>(null);
  const [pulling, setPulling] = useState(false);
  // What the deep-link pull produced: "none"/"error" with no production on
  // the page means the recruit is looking at a $0 calculator, and the send
  // card says so instead of offering to mail an empty recap.
  const [deepLinkPull, setDeepLinkPull] = useState<"idle" | "ok" | "none" | "error">("idle");
  const [noPayroll, setNoPayroll] = useState(() => sessionStorage.getItem(NO_PAYROLL_KEY) === "1");
  const [askPayroll, setAskPayroll] = useState(false);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  // Everything that happens AROUND a freshly applied report: the PDF link
  // and the toast. The state itself comes from the engine.
  const announceReport = (nmls: string, report: StoredRetrReport) => {
    setRetrPdfUrl(report.pdfUrl);
    const period = periodLabel(report.parsed.periodMonths ?? 12);
    toast({
      title: "RETR data pulled",
      description: `${report.loName ?? "Loan Officer"} (NMLS ${nmls}) — ${period}: ${report.parsed.annualFiles} files, ${fmtUSD(report.parsed.annualVolume, { compact: true })}`,
    });
  };
  const announceNoReport = (nmls: string) =>
    toast(isTeamMember
      ? { title: "No RETR report on file", description: `No production on file yet for NMLS ${nmls}.` }
      : { title: "No RETR data found", description: `No data came back for NMLS ${nmls} — enter your production below.` });

  // Deep link from the Targets page or a consent redirect: ?nmls=… loads that
  // LO and skips the gate. Waits out authLoading so a signed-in user's session
  // (still resolving on first paint) isn't mistaken for an anonymous visitor.
  useEffect(() => {
    if (!deepLinkNmls || authLoading) return;
    sessionStorage.setItem(GATE_KEY, "1");
    setGated(false);
    (async () => {
      let report: StoredRetrReport | null = null;
      if (isCloudConfigured()) {
        // Everyone gets the live RETR API; the shared report store fallback
        // is team-only (its RLS is authenticated-only and would just fail).
        try {
          report = await lookupRetrReport(deepLinkNmls, { sharedStore: isTeamMember });
          setDeepLinkPull(report ? "ok" : "none");
          if (!report) announceNoReport(deepLinkNmls);
        } catch (e) {
          setDeepLinkPull("error");
          toast({ title: "Lookup failed", description: errorText(e), variant: "destructive" });
        }
      }
      // A deep link always starts fresh (no draft to resume). The invite
      // carried their current comp: it rides on top of whatever the pull
      // produced, so the comparison has a "today" column from the start.
      const outcome = resumeOrOverwrite(null, { nmls: deepLinkNmls, report, currentSplit: deepLinkSplit });
      actions.replace(outcome.state);
      if (outcome.action === "apply" && report) announceReport(deepLinkNmls, report);
      // Strip nmls/bps (consumed) but KEEP ?ref= in the address bar, so a
      // reload or a copied URL still carries the attribution.
      setSearchParams(deepLinkRef ? { ref: deepLinkRef } : {}, { replace: true });
    })();
  }, [deepLinkNmls, authLoading]); // eslint-disable-line

  const handleGateEnter = ({ nmls, report, currentSplit }: { nmls: string; report: StoredRetrReport | null; currentSplit: number | null }) => {
    sessionStorage.setItem(GATE_KEY, "1");
    setGated(false);
    // Ask the payroll question the moment their data lands — recruits only,
    // once per session, never re-asked after an answer.
    if (!isTeamMember && !noPayroll) setAskPayroll(true);
    // resume / apply / blank — the rule (and its reasons) lives in the engine.
    const outcome = resumeOrOverwrite(state, { nmls, report, currentSplit });
    actions.replace(outcome.state);
    if (outcome.action === "resume") {
      toast({ title: "Resumed", description: `Continuing your in-progress pro forma for NMLS ${nmls}.` });
    } else if (outcome.action === "apply" && report) {
      announceReport(nmls, report);
    } else if (outcome.action === "blank" && isCloudConfigured()) {
      // When unconfigured the gate already toasted "Working locally" — don't
      // replace it (TOAST_LIMIT is 1).
      announceNoReport(nmls);
    }
  };

  const handleGateSkip = () => {
    sessionStorage.setItem(GATE_KEY, "1");
    setGated(false);
  };

  const pullRetr = async (nmls: string, range: RetrDateRange) => {
    if (!isCloudConfigured()) {
      toast({ title: "Supabase not configured", description: "Add credentials to .env to pull shared RETR data." });
      return;
    }
    setPulling(true);
    try {
      const report = await lookupRetrReport(nmls, { sharedStore: isTeamMember, dateRange: range });
      if (!report) {
        toast(isTeamMember
          ? { title: "No RETR report on file", description: `Nothing stored yet for NMLS ${nmls}.` }
          : { title: "No RETR data found", description: `No live RETR data for NMLS ${nmls} yet — try again once a report is on file.` });
        return;
      }
      // A pull replaces the production, not the comparison: the comp they
      // typed next to the number stays.
      actions.replace({ ...applyRetrResult({ ...defaultState(), nmls }, report.parsed), currentSplit: state.currentSplit });
      announceReport(nmls, report);
    } catch (e) {
      toast({ title: "Lookup failed", description: errorText(e), variant: "destructive" });
    } finally {
      setPulling(false);
    }
  };

  const reset = () => {
    actions.reset();
    setRetrPdfUrl(null);
    setDeepLinkPull("idle");
    sessionStorage.removeItem(GATE_KEY);
    setGated(true);
    toast({ title: "Model reset", description: "All inputs restored to defaults." });
  };

  // The recruit's one action. The save (tagged source: 'public') and the
  // email are independent best-effort steps: one failing never blocks the
  // other. Errors surface inline in the card, which is why this throws.
  const sendPublicRecap = async (to: string) => {
    const name = state.recruitName || "Untitled Pro Forma";
    // PURL the visitor arrived through, if any — the CRM link between this
    // submission and the LO who gets the HTL5 sourcing claim for it.
    const referralToken = getReferralToken();
    try {
      await submitPublicProforma(name, state, to, referralToken);
    } catch (e) {
      console.warn("Public submission not stored:", e);
    }
    await sendFullRecap(name, state, calc, to, { referralToken });
  };

  const answerPayroll = (yes: boolean) => {
    setAskPayroll(false);
    if (!yes) {
      sessionStorage.setItem(NO_PAYROLL_KEY, "1");
      setNoPayroll(true);
    }
  };

  if (gated) return <NmlsGate onEnter={handleGateEnter} onSkip={handleGateSkip} />;

  const send = isCloudConfigured() && mode === "recruit"
    ? {
        onSend: sendPublicRecap,
        bookingUrl: BOOKING_URL,
        bookingLabel: "Book a call with AJ",
        // Never mail a $0 recap: the card explains instead of asking for an email.
        emptyReason: state.annualVolume > 0
          ? undefined
          : deepLinkPull === "none" || deepLinkPull === "error"
            ? `We couldn't pull your production${state.nmls ? ` for NMLS ${state.nmls}` : ""}. Enter your funded volume and file count and the recap sends from those.`
            : "Enter your funded volume and file count first. The recap sends once there are numbers in it.",
      }
    : undefined;

  return (
    <PfRoot className="min-h-screen bg-pf-canvas text-pf-ink">
      <header className="border-b border-pf-border bg-pf-surface">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4 md:px-8">
          <div className="flex min-w-0 items-center gap-4">
            <BrandMark size="sm" className="border border-pf-border shadow-none" />
            <div className="min-w-0">
              <p className="text-2xs font-semibold uppercase tracking-[0.12em] text-pf-ink-subtle">Hometown Lending</p>
              <h1 className="font-display text-2xl font-semibold leading-tight text-pf-primary">LO Pro Forma</h1>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {/* Target LOs and cloud save read admin-gated tables (target_los,
                proformas select); LO accounts don't get the buttons. */}
            {isCloudConfigured() && mode === "admin" ? (
              <Button asChild variant="secondary" size="sm">
                <Link to="/targets"><ListChecks aria-hidden="true" /> Target LOs</Link>
              </Button>
            ) : null}
            {mode === "admin" ? <CloudSave state={state} onLoad={actions.replace} /> : null}
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="secondary" size="sm">
                  <RotateCcw aria-hidden="true" /> Reset
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Reset all inputs?</AlertDialogTitle>
                  <AlertDialogDescription>This clears everything you've entered and cannot be undone.</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={reset}>Reset</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>
      </header>

      {/* The shell owns the <main> landmark; a second one inside it is a
          nested-main violation. */}
      <div className="mx-auto max-w-6xl px-4 py-6 md:px-8 md:py-8">
        <ProFormaCalculator
          proforma={proforma}
          mode={mode}
          onPull={pullRetr}
          pulling={pulling}
          retrPdfUrl={retrPdfUrl}
          send={send}
          // A recruit who said "no payroll" never sees a team concept; one who
          // has not answered yet is asked once, right after the gate.
          showTeam={isTeamMember || hasPayroll || !noPayroll}
          askPayroll={askPayroll}
          onPayrollAnswer={answerPayroll}
        />
      </div>
    </PfRoot>
  );
};

export default Index;
