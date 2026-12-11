// The recap payload: structured numbers only. The send-recap Edge Function
// owns the HTML template and re-validates every figure.
//
// RecapBucketRow and RecapPayload below are kept byte-identical to the two
// interfaces at the top of supabase/functions/send-recap/template.ts (a Deno
// function cannot import from this package). recapPayload.test.ts fails the
// moment either side is edited alone, so the app and the email cannot drift.

import type { Calc, ModelState } from "../engine/proforma";
import type { ProFormaTransport } from "../client";

export interface RecapBucketRow {
  label: string;
  files: number;
  volume: number;
  compPct: number;
  loNet: number;
}

export interface RecapPayload {
  savedName: string;
  loName: string;
  nmls: string;
  volume: number;
  files: number;
  avgLoan: number;
  currentBps: number | null;
  loSplit: number;
  corrActive: boolean;
  current: { annual: number | null; monthly: number | null };
  htl: { annual: number; monthly: number };
  gain: { annual: number | null; monthly: number | null };
  buckets: RecapBucketRow[];
  totals: {
    loNetBeforeHoldback: number;
    brokerPaidTotal: number;
    finalLoNetComp: number;
  };
  proformaId?: string;
  /** One personalized opening paragraph, written per recruit. Carries NO
   *  figures by construction — every number in this email is rendered from the
   *  fields above, so the comp claims stay deterministic and reviewable.
   *  Generated best-effort (see narrativePrompt.ts + index.ts); absent whenever
   *  generation failed, timed out, or produced text that broke the rules. */
  narrative?: string;
  /** Months the production figures cover (the RETR pull window). 12 = a true
   *  year. Optional for backward-compat with older payloads → defaults to 12. */
  periodMonths?: number;
  /** True when the production figures were typed in by the recipient instead
   *  of pulled from RETR (the manual-entry fallback). Renders an honest
   *  "self-reported" note so a hand-entered pro forma is never mistaken for
   *  verified data. Optional for backward-compat → old payloads are RETR-era. */
  selfReported?: boolean;
  /** How the split was arrived at. "override" = an admin granted a band the
   *  volume doesn't earn on its own; the documents then stop asserting the
   *  tier table (its sentence would contradict the number beside it) and say
   *  the split was agreed for this offer instead. Absent = "derived" — every
   *  payload predating the override feature. */
  splitSource?: "derived" | "override";
  /** The band the volume earns by itself — travels alongside so the server can
   *  cross-check and an audit never has to re-derive it. */
  derivedSplit?: number;
}

export const isValidEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim());

/** Structured numbers only — the Edge Function owns the HTML template. */
export const buildRecapPayload = (savedName: string, state: ModelState, calc: Calc, proformaId?: string): RecapPayload => ({
  savedName,
  loName: state.recruitName,
  nmls: state.nmls,
  volume: state.annualVolume,
  files: state.annualFiles,
  avgLoan: Math.round(state.avgLoanAmount),
  currentBps: state.currentSplit == null ? null : Math.round(state.currentSplit * 100),
  // Derived from volume (never chosen), but still a plain number in the
  // payload — the function validates it with isNum, which also closes an
  // HTML-injection hole. Do not make this nullable.
  loSplit: calc.loSplitPct,
  splitSource: calc.splitSource,
  derivedSplit: calc.derivedTier.loPct,
  corrActive: state.buckets.some(b => b.channel === "Correspondent" && b.active),
  current: { annual: calc.currentPlatformAnnual, monthly: calc.currentPlatformMonthly },
  htl: { annual: calc.finalLoNetComp, monthly: calc.monthlyLoNet },
  gain: { annual: calc.diffAnnual, monthly: calc.diffMonthly },
  buckets: calc.buckets.map(b => ({
    label: b.bucket.label,
    files: b.bucket.fileCount,
    volume: b.dollarVolume,
    compPct: b.bucket.compPct,
    loNet: b.loNetBeforeHoldback,
  })),
  totals: {
    loNetBeforeHoldback: calc.totals.loNetBeforeHoldback,
    // salaryObligations, NOT brokerPaidTotal: the trio must foot
    // (before − payroll = final). Per-file LOA/LP bonuses are already
    // deducted inside each bucket's loNet, so including them here
    // (as brokerPaidTotal does) double-counts the deduction.
    brokerPaidTotal: calc.salaryObligations,
    finalLoNetComp: calc.finalLoNetComp,
  },
  proformaId,
  // Period the production figures cover, so the email labels honestly
  // ("Annual" vs "Previous Six Months") instead of assuming a full year.
  periodMonths: calc.periodMonths,
  // Manual-entry fallback: figures typed by the recipient (no RETR pull)
  // must say so in every artifact — email, Word doc — not just on screen.
  selfReported: !state.retrSourced,
});

/** Optional binary artifacts riding beside the recap, all base64 (no data:
 *  prefix): the vault-hero GIF and the Word report. Each is independently
 *  best-effort at the call sites — a null generator result just means the
 *  email ships without that extra. */
export interface RecapExtras {
  gif?: string | null;
  docx?: string | null;
  /** Content hash of the Gamma presentation for this recap. When set, the
   *  function waits for that deck's PDF export and attaches it as the
   *  "Documented Pro Forma" — the recruit opens a file, not a link. */
  presentationHash?: string | null;
  /** Recruit-PURL token (?ref=) the visitor arrived through. When set on an
   *  anonymous self-serve send, the function credits the link's creator with
   *  the HTL5 sourcing claim — link use = claim. */
  referralToken?: string | null;
}

export const SUPPRESSED_NEGATIVE_GAIN_MESSAGE =
  "This recap wasn't emailed — the submission was recorded and our team will follow up personally.";
export const SUPPRESSED_UNSUBSCRIBED_MESSAGE =
  "This address has unsubscribed from Hometown Lending emails, so no recap was sent. Email marketing@hometownlend.com to opt back in.";

interface SendRecapResponse {
  suppressed?: boolean | string;
  message?: string;
  error?: string;
}

/**
 * Send the recap through the send-recap Edge Function. Resolves on a real
 * send; throws a sentence fit for a toast on refusal, suppression or failure.
 */
export const sendRecap = async (
  transport: ProFormaTransport,
  to: string,
  recap: RecapPayload,
  chartPng?: string,
  extras?: RecapExtras,
): Promise<void> => {
  // Artifacts ride beside recap, never inside it — the function's audit log
  // stores the recap numbers only, not image/attachment bytes.
  const { status, data } = await transport.invoke<SendRecapResponse>("send-recap", {
    to,
    recap,
    ...(chartPng ? { chartPng } : {}),
    ...(extras?.gif ? { gif: extras.gif } : {}),
    ...(extras?.docx ? { docx: extras.docx } : {}),
    ...(extras?.presentationHash ? { presentationHash: extras.presentationHash } : {}),
    ...(extras?.referralToken ? { referralToken: extras.referralToken } : {}),
  });
  if (status < 200 || status >= 300) {
    // `message` before `error`: newer refusals (the HTL5 claim block) send a
    // machine-readable code in `error` plus a sentence for the LO in
    // `message`. Showing the code would put "already_claimed" in a toast.
    if (data?.message) throw new Error(String(data.message));
    if (data?.error) throw new Error(String(data.error));
    throw new Error("The recap email couldn't be sent.");
  }
  // Suppression is a 200 with a marker, not an error — the function refused
  // cleanly. Two flavors: the address opted out, or the modeled gain is
  // zero/negative (server-side guard — the recap must never ship over a
  // number that moved down). Tell the sender honestly instead of letting the
  // UI claim "sent" for an email that never arrives.
  const suppressed = data?.suppressed;
  if (suppressed === "negative_gain") throw new Error(SUPPRESSED_NEGATIVE_GAIN_MESSAGE);
  if (suppressed) throw new Error(SUPPRESSED_UNSUBSCRIBED_MESSAGE);
};
