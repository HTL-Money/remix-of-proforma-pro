import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CalendarCheck, FileText } from "lucide-react";
import { periodLabel, periodLabelTitle } from "@htl/proforma-core";
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  PfRoot,
  Spinner,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFoot,
  TableHead,
  TableHeader,
  TableRow,
} from "@htl/proforma-ui";
import { BrandMark } from "@/components/BrandMark";
import { cn } from "@/lib/utils";
import { decodeRecap, hashRecap } from "@/lib/recapLink";
import { renderVaultGifBase64, vaultParamsFromRecap } from "@/lib/vaultGif";
import { pollRecapPresentationStatus } from "@/lib/gammaPresentation";

const POLL_INTERVAL_MS = 4000;
const MAX_POLL_ATTEMPTS = 45; // ~3 minutes, matching the "send now, page auto-fills" design

// Aryan's live Microsoft Bookings page (same link used in the email + CTA).
const BOOKING_URL =
  "https://outlook.office.com/bookwithme/user/6ae2ff896ce64b4085b2e829a6228568@hometownlend.com?anonymous&ismsaljsauthenabled&ep=pcard";

const usd = (n: number | null | undefined) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(
    typeof n === "number" && isFinite(n) ? n : 0,
  );
const num = (n: number | null | undefined) =>
  new Intl.NumberFormat("en-US").format(Math.round(typeof n === "number" && isFinite(n) ? n : 0));
/** "+$1,234" / "-$1,234": the difference column and the headline gain. */
const signedUsd = (n: number | null | undefined) => `${(n ?? 0) >= 0 ? "+" : ""}${usd(n)}`;

/** A missing figure (no current-platform comp entered) reads as a dash, not $0. */
const DASH = "—";

/**
 * The Difference column: bold ink for a gain, bold red for a loss, a quiet
 * dash when there is nothing to compare. `emphasis` carries the package's own
 * ink colour, so the red cell sets its weight and colour itself rather than
 * stacking two colour classes the two `cn`s cannot reconcile.
 */
const DiffCell = ({ value }: { value: number | null | undefined }) =>
  value == null ? (
    <TableCell numeric className="text-pf-ink-subtle">
      {DASH}
    </TableCell>
  ) : value < 0 ? (
    <TableCell numeric className="font-semibold text-pf-danger">
      {signedUsd(value)}
    </TableCell>
  ) : (
    <TableCell numeric emphasis>
      {signedUsd(value)}
    </TableCell>
  );

/**
 * Public, standalone hosted recap page (route: /r). Rendered OUTSIDE the team
 * AppShell — an external recruit opens it from their email. Reads the recap
 * from the `?d=` link param (see src/lib/recapLink.ts); no auth, no DB read.
 * The per-recruit cinematic video (Part K) will slot in above the numbers.
 */
const RecapView = () => {
  const [params] = useSearchParams();
  const recap = useMemo(() => decodeRecap(params.get("d")), [params]);
  const [gifDataUrl, setGifDataUrl] = useState<string | null>(null);
  const [presentationState, setPresentationState] = useState<"idle" | "processing" | "completed" | "failed">("idle");
  const [presentationUrl, setPresentationUrl] = useState<string | null>(null);

  // Render the vault GIF client-side, immediately — the exact same renderer
  // the email used to use as its hero. It's no longer the email's hero (the
  // Gamma presentation is, per the single-deliverable decision), but it's
  // still a nice supporting visual on this page. (Hooks run unconditionally;
  // each guards internally on `recap` being present, so the invalid-link
  // early return below doesn't violate the rules of hooks.)
  useEffect(() => {
    if (!recap) return;
    const p = vaultParamsFromRecap(recap);
    if (!p) return;
    const gif = renderVaultGifBase64(p);
    if (gif) setGifDataUrl(`data:image/gif;base64,${gif}`);
  }, [recap]);

  // Poll for the Gamma presentation. Generation was kicked off at send time
  // (PublicRecapCta/CloudSave), so by the time a recruit opens this link it
  // may already be done — otherwise this polls until it is, or gives up
  // quietly after ~3 minutes and just leaves the numbers below showing.
  useEffect(() => {
    if (!recap) return;
    const hash = hashRecap(recap);
    let cancelled = false;
    let attempts = 0;
    setPresentationState("processing");
    const tick = async () => {
      if (cancelled) return;
      const result = await pollRecapPresentationStatus(hash);
      if (cancelled) return;
      if (result.status === "completed" && result.url) {
        setPresentationUrl(result.url);
        setPresentationState("completed");
        return;
      }
      if (result.status === "failed") {
        setPresentationState("failed");
        return;
      }
      attempts += 1;
      if (attempts >= MAX_POLL_ATTEMPTS) {
        setPresentationState("failed"); // give up quietly
        return;
      }
      setTimeout(tick, POLL_INTERVAL_MS);
    };
    void tick();
    return () => {
      cancelled = true;
    };
  }, [recap]);

  if (!recap) {
    return (
      <PfRoot className="flex min-h-screen items-center justify-center bg-pf-primary px-4 py-12 text-pf-primary-fg">
        <main className="w-full max-w-md">
          <Card as="section" className="flex flex-col items-center gap-4 text-center">
            <BrandMark size="md" className="border border-pf-border shadow-none" />
            <h1 className="font-display text-2xl font-semibold leading-tight text-pf-primary">This recap link isn’t valid</h1>
            <p className="text-sm text-pf-ink-muted">
              The link may be incomplete or was copied incorrectly. Ask for a fresh recap, or book a call and we’ll walk
              through your numbers together.
            </p>
            <Button variant="accent" asChild>
              <a href={BOOKING_URL} target="_blank" rel="noopener noreferrer">
                <CalendarCheck aria-hidden="true" /> Book a call with Aryan
              </a>
            </Button>
          </Card>
        </main>
      </PfRoot>
    );
  }

  const months = recap.periodMonths ?? 12;
  const period = periodLabel(months);
  const periodTitle = periodLabelTitle(months);
  const hasComparison = recap.current.annual != null && recap.gain.annual != null;
  const gainAnnual = recap.gain.annual ?? 0;
  // "per year" for a true year, "over the three months" for a shorter pull.
  const periodPhrase = period === "annual" ? "per year" : `over the ${period.replace(/^previous /, "")}`;
  const preparedFor = [recap.loName ? `Prepared for ${recap.loName}` : "", recap.nmls ? `NMLS ${recap.nmls}` : ""]
    .filter(Boolean)
    .join(" · ");

  return (
    <PfRoot className="min-h-screen bg-pf-canvas text-pf-ink">
      <main className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-8 md:py-12">
        <header className="flex flex-col gap-5">
          <BrandMark size="md" className="border border-pf-border shadow-none" />
          <div className="flex flex-col gap-2">
            <p className="text-2xs font-semibold uppercase tracking-[0.12em] text-pf-ink-subtle">Hometown Lending · LO Pro Forma</p>
            {hasComparison ? (
              <h1 className="font-display text-3xl font-semibold leading-tight text-pf-primary md:text-4xl">
                At your current volume, Hometown Lending pays{" "}
                <span className={cn("whitespace-nowrap tabular-nums", gainAnnual < 0 && "text-pf-danger")}>{signedUsd(gainAnnual)}</span>{" "}
                {gainAnnual >= 0 ? "more" : "less"} {periodPhrase}.
              </h1>
            ) : (
              <h1 className="font-display text-3xl font-semibold leading-tight text-pf-primary md:text-4xl">
                Your net comp at Hometown Lending: <span className="whitespace-nowrap tabular-nums">{usd(recap.htl.annual)}</span>
                {period === "annual" ? " a year" : ` for the ${period.replace(/^previous /, "")}`}.
              </h1>
            )}
            {hasComparison ? (
              <p className="text-sm text-pf-ink-muted">{signedUsd(recap.gain.monthly)} a month in modeled net comp.</p>
            ) : null}
            {preparedFor ? <p className="text-sm text-pf-ink-muted">{preparedFor}</p> : null}
          </div>
        </header>

        {/* Presentation — the single deliverable. Always shown once a Gamma
            generation was kicked off at send time; this page just reflects
            whatever state it's actually in, no reload needed once ready. */}
        <Card as="section">
          <CardHeader eyebrow="Presentation" title="Your personalized presentation" />
          <CardBody>
            {presentationState === "completed" && presentationUrl ? (
              <div>
                <Button asChild>
                  <a href={presentationUrl} target="_blank" rel="noopener noreferrer">
                    <FileText aria-hidden="true" /> View your presentation
                  </a>
                </Button>
              </div>
            ) : presentationState === "failed" ? (
              <p className="text-sm text-pf-ink-muted">
                We couldn't generate your presentation this time — the numbers below are still exact.
              </p>
            ) : (
              <p className="flex items-center gap-2 text-sm text-pf-ink-muted" role="status">
                <Spinner size="sm" label="" /> Preparing your presentation — this page will update automatically.
              </p>
            )}
          </CardBody>
        </Card>

        {/* Supporting visual — the same vault animation the email used to
            lead with; not the star anymore, but still a nice touch here. */}
        {gifDataUrl && (
          <Card as="section" padding="none" className="overflow-hidden">
            <img src={gifDataUrl} alt="Your earnings animation" className="block w-full" />
          </Card>
        )}

        {/* Comparison: Metric · Today · At Hometown · Difference. A shared
            <RecapLedger> takes this block over in Phase 4. */}
        <Card as="section">
          <CardHeader eyebrow="Comparison" title="Today and at Hometown Lending" />
          <CardBody>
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
                <TableRow>
                  <TableCell className="text-pf-ink-muted">Comp basis</TableCell>
                  <TableCell numeric className={cn(!hasComparison && "text-pf-ink-subtle")}>
                    {hasComparison ? `${num(recap.currentBps)} BPS` : DASH}
                  </TableCell>
                  <TableCell numeric>{num(recap.loSplit)}% split</TableCell>
                  <DiffCell value={null} />
                </TableRow>
                <TableRow>
                  <TableCell className="text-pf-ink-muted">{periodTitle} net comp</TableCell>
                  <TableCell numeric className={cn(!hasComparison && "text-pf-ink-subtle")}>
                    {hasComparison ? usd(recap.current.annual) : DASH}
                  </TableCell>
                  <TableCell numeric>{usd(recap.htl.annual)}</TableCell>
                  <DiffCell value={hasComparison ? gainAnnual : null} />
                </TableRow>
                <TableRow>
                  <TableCell className="text-pf-ink-muted">Monthly net comp</TableCell>
                  <TableCell numeric className={cn(!hasComparison && "text-pf-ink-subtle")}>
                    {hasComparison ? usd(recap.current.monthly) : DASH}
                  </TableCell>
                  <TableCell numeric>{usd(recap.htl.monthly)}</TableCell>
                  <DiffCell value={hasComparison ? (recap.gain.monthly ?? 0) : null} />
                </TableRow>
              </TableBody>
              {!hasComparison ? <TableCaption>No current-platform comp was entered.</TableCaption> : null}
            </Table>
          </CardBody>
        </Card>

        {/* Production */}
        <Card as="section">
          <CardHeader title="Production" />
          <CardBody>
            <Table>
              <TableBody>
                <TableRow>
                  <TableCell className="text-pf-ink-muted">{periodTitle} funded volume</TableCell>
                  <TableCell numeric>{usd(recap.volume)}</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="text-pf-ink-muted">{periodTitle} funded files</TableCell>
                  <TableCell numeric>{num(recap.files)}</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="text-pf-ink-muted">Average loan amount</TableCell>
                  <TableCell numeric>{usd(recap.avgLoan)}</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="text-pf-ink-muted">HTL LO split</TableCell>
                  <TableCell numeric>
                    {num(recap.loSplit)}/{100 - Number(recap.loSplit)} — you keep {num(recap.loSplit)}%
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="text-pf-ink-muted">Channel strategy</TableCell>
                  <TableCell numeric>{recap.corrActive ? "Broker + Correspondent" : "Broker only"}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </CardBody>
        </Card>

        {/* Economics */}
        <Card as="section">
          <CardHeader title="LO economics" />
          <CardBody>
            <Table>
              <TableBody>
                <TableRow>
                  <TableCell className="text-pf-ink-muted">LO net before payroll</TableCell>
                  <TableCell numeric>{usd(recap.totals.loNetBeforeHoldback)}</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="text-pf-ink-muted">Your team payroll cost</TableCell>
                  <TableCell numeric>{usd(recap.totals.brokerPaidTotal)}</TableCell>
                </TableRow>
              </TableBody>
              <TableFoot>
                <TableRow>
                  <TableCell className="text-pf-primary">
                    {months === 12 ? "Final LO net annual comp" : `Final LO net comp — ${periodTitle}`}
                  </TableCell>
                  <TableCell numeric className="text-base text-pf-primary">
                    {usd(recap.totals.finalLoNetComp)}
                  </TableCell>
                </TableRow>
              </TableFoot>
            </Table>
          </CardBody>
        </Card>

        {/* Booking CTA — the one accent on the page. */}
        <Card as="section" className="flex flex-col items-center gap-4 text-center">
          <div className="flex flex-col gap-1">
            <h2 className="font-display text-xl font-semibold leading-tight text-pf-primary">Want to pressure-test these assumptions?</h2>
            <p className="mx-auto max-w-md text-sm text-pf-ink-muted">
              No pitch, no commitment. Bring your numbers and poke holes in our math.
            </p>
          </div>
          <Button variant="accent" size="lg" asChild>
            <a href={BOOKING_URL} target="_blank" rel="noopener noreferrer">
              <CalendarCheck aria-hidden="true" /> Book a confidential 15-min walkthrough
            </a>
          </Button>
        </Card>

        <footer className="text-center text-xs leading-relaxed text-pf-ink-subtle">
          HomeTown Lending · NMLS #2712965 · 5050 Quorum Drive, Ste. 600, Dallas, TX 75254
          <br />
          All figures are illustrative and not a guarantee of income.
        </footer>
      </main>
    </PfRoot>
  );
};

export default RecapView;
