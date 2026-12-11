// Internal-only view of every pro forma saved or submitted, with the payroll
// economics promoted into real columns by 20260728000000_proforma_economics.sql
// and the recruit contact + HTL5 sourcing attribution added by
// 20260729000000_recruit_contact_and_sourcing_read.sql.
//
// This is the "back end" the recruit never sees: who they are (name, NMLS,
// email, production) and which LO holds their 90-day HTL5 claim. RLS does the
// real enforcement: anon has no select on `proformas`, `lo_sourcing` is
// select-only for authenticated, and `team_directory` (a trigger-synced table,
// never a view over auth.users) exposes exactly
// id+email of team members so a claim reads as a person, not a uuid.
import { useEffect, useState, type ReactNode } from "react";
import { Search, Trash2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogBody,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Badge,
  Button,
  Card,
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Spinner,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@htl/proforma-ui";
import { PageHeader } from "@/components/PageHeader";
import { toast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth";
import { fmtPct, fmtUSD } from "@/lib/proforma";
import { deleteProforma } from "@/lib/proformaStore";
import { isCloudConfigured } from "@/lib/retrReportStore";
import { requireSupabase } from "@/lib/supabaseClient";

interface SubmissionRow {
  id: string;
  name: string;
  source: string | null;
  nmls: string | null;
  recruitEmail: string | null;
  annualVolume: number | null;
  loSplit: number | null;
  /** 'override' = an admin granted a band the volume doesn't earn — badged so
   *  "was this 90 earned or given, and by whom?" is answerable at a glance. */
  splitSource: string | null;
  splitOverriddenBy: string | null;
  employeeCount: number | null;
  payrollOverhead: number | null;
  derivedHoldbackPct: number | null;
  finalLoNet: number | null;
  at: string;
}

/** When a pro forma's recap actually left, from recap_emails. Absent means no
 *  send is on record — which is different from "failed", so the column renders
 *  a dash rather than implying anything went wrong. */
interface SentRecord {
  status: string;
  at: string;
}

/** One HTL5 attribution claim, joined against the team directory. */
interface SourcingClaim {
  sourcedByEmail: string; // falls back to the uuid if the directory misses
  sourcedAt: string;
  expiresAt: string;
}

const num = (v: unknown): number | null => (v == null ? null : Number(v));

const DAY_MS = 24 * 60 * 60 * 1000;

/** Whole days until expiry — 0 or negative means the claim has lapsed.
 *  Ceil, not floor: a claim with 12 hours left is still "1 day". */
const daysLeft = (expiresAt: string, nowMs: number): number =>
  Math.ceil((new Date(expiresAt).getTime() - nowMs) / DAY_MS);

/** The small "where did this come from" word next to a pro forma's name. */
const sourceBadge = (source: string | null, className?: string) => {
  if (source === "public") return <Badge tone="neutral" className={className}>Self-serve</Badge>;
  if (source === "lo_direct_send") return <Badge tone="primary" className={className}>Direct send</Badge>;
  return null;
};

/** One labelled value in the details dialog. */
const Detail = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex min-w-0 flex-col gap-0.5">
    <dt className="text-2xs font-semibold uppercase tracking-[0.12em] text-pf-ink-subtle">{label}</dt>
    <dd className="break-words text-sm text-pf-ink tabular-nums">{children}</dd>
  </div>
);

const Submissions = () => {
  const configured = isCloudConfigured();
  const { isAdmin } = useAuth();
  const [rows, setRows] = useState<SubmissionRow[]>([]);
  const [claims, setClaims] = useState<Record<string, SourcingClaim>>({});
  const [sent, setSent] = useState<Record<string, SentRecord>>({});
  // id → email for the whole team (50 rows, team-readable) — resolves the
  // admin behind a split override without a per-row lookup.
  const [directory, setDirectory] = useState<Record<string, string>>({});
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  // The row whose details dialog is open.
  const [detail, setDetail] = useState<SubmissionRow | null>(null);
  // Delete asks first: the row waiting in the confirmation dialog.
  const [pendingDelete, setPendingDelete] = useState<SubmissionRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async (row: SubmissionRow) => {
    setDeleting(true);
    try {
      await deleteProforma(row.id);
      setRows(rs => rs.filter(r => r.id !== row.id));
      toast({ title: "Deleted", description: `"${row.name}" was removed.` });
    } catch (e) {
      toast({ title: "Couldn't delete", description: e instanceof Error ? e.message : String(e), variant: "destructive" });
    } finally {
      setDeleting(false);
      setPendingDelete(null);
    }
  };

  useEffect(() => {
    if (!configured) { setLoading(false); return; }
    (async () => {
      try {
        const sb = requireSupabase();
        const { data, error } = await sb
          .from("proformas")
          .select("id, name, source, nmls, recruit_email, annual_volume, lo_split, split_source, split_overridden_by, employee_count, payroll_overhead, derived_holdback_pct, final_lo_net, updated_at")
          .order("updated_at", { ascending: false })
          .limit(200);
        if (error) throw new Error(error.message);
        const mapped = (data ?? []).map((r: Record<string, unknown>) => ({
          id: String(r.id),
          name: String(r.name ?? "—"),
          source: r.source == null ? null : String(r.source),
          nmls: r.nmls == null ? null : String(r.nmls),
          recruitEmail: r.recruit_email == null ? null : String(r.recruit_email),
          annualVolume: num(r.annual_volume),
          loSplit: num(r.lo_split),
          splitSource: r.split_source == null ? null : String(r.split_source),
          splitOverriddenBy: r.split_overridden_by == null ? null : String(r.split_overridden_by),
          employeeCount: num(r.employee_count),
          payrollOverhead: num(r.payroll_overhead),
          derivedHoldbackPct: num(r.derived_holdback_pct),
          finalLoNet: num(r.final_lo_net),
          at: String(r.updated_at),
        }));
        setRows(mapped);

        // Full directory once — tiny, and both the override badge and any
        // future who-did-what column can resolve ids from it. Best-effort.
        try {
          const { data: dir } = await sb.from("team_directory").select("id, email");
          setDirectory(Object.fromEntries((dir ?? []).map((d: Record<string, unknown>) => [String(d.id), String(d.email ?? "")])));
        } catch (e) {
          console.warn("Team directory unavailable:", e);
        }

        // Attribution is a second, narrower fetch (only the NMLS values on
        // this page) merged client-side — keeps the main query shape simple
        // and both tables' RLS independent. Best-effort: a sourcing outage
        // must never blank the submissions list itself.
        const nmlsValues = [...new Set(mapped.map(m => m.nmls).filter((n): n is string => !!n))];
        if (nmlsValues.length > 0) {
          try {
            const { data: sourcing, error: sErr } = await sb
              .from("lo_sourcing")
              .select("nmls, sourced_by, sourced_at, expires_at")
              .in("nmls", nmlsValues);
            if (sErr) throw new Error(sErr.message);
            const sourcerIds = [...new Set((sourcing ?? []).map((s: Record<string, unknown>) => String(s.sourced_by)))];
            let emailById: Record<string, string> = {};
            if (sourcerIds.length > 0) {
              const { data: dir } = await sb
                .from("team_directory")
                .select("id, email")
                .in("id", sourcerIds);
              emailById = Object.fromEntries((dir ?? []).map((d: Record<string, unknown>) => [String(d.id), String(d.email ?? "")]));
            }
            setClaims(Object.fromEntries((sourcing ?? []).map((s: Record<string, unknown>) => [
              String(s.nmls),
              {
                sourcedByEmail: emailById[String(s.sourced_by)] || String(s.sourced_by),
                sourcedAt: String(s.sourced_at),
                expiresAt: String(s.expires_at),
              },
            ])));
          } catch (e) {
            console.warn("Sourcing attribution unavailable:", e);
          }
        }

        // Send status, merged the same way and for the same reason. RLS decides
        // what comes back: an LO sees their own sends, an admin sees all. Rows
        // with no match simply render a dash.
        try {
          const { data: emails, error: eErr } = await sb
            .from("recap_emails")
            .select("proforma_id, status, created_at")
            .in("proforma_id", mapped.map(m => m.id))
            .order("created_at", { ascending: false });
          if (eErr) throw new Error(eErr.message);
          const byProforma: Record<string, SentRecord> = {};
          for (const e of (emails ?? []) as Record<string, unknown>[]) {
            const id = String(e.proforma_id ?? "");
            // Ordered newest-first, so the first row per pro forma wins — a
            // resend should show as the latest send, not the original.
            if (id && !byProforma[id]) {
              byProforma[id] = { status: String(e.status ?? "sent"), at: String(e.created_at) };
            }
          }
          setSent(byProforma);
        } catch (e) {
          console.warn("Send status unavailable:", e);
        }
      } catch (e) {
        toast({ title: "Couldn't load submissions", description: e instanceof Error ? e.message : String(e), variant: "destructive" });
      } finally {
        setLoading(false);
      }
    })();
  }, [configured]);

  // Rows saved before the economics columns existed have nulls, not zeros —
  // render a dash so a legacy row never reads as "$0 payroll".
  const usd = (v: number | null) => (v == null ? "—" : fmtUSD(v));
  const pct = (v: number | null) => (v == null ? "—" : fmtPct(v, 2));

  const now = Date.now();

  // Client-side filter: the page already loads every row it can see in one
  // query, so filtering in memory is instant and needs no extra round-trip.
  // If this ever grows past a couple of thousand rows, move it to a server-side
  // `ilike` with pagination rather than loading more and filtering here.
  const needle = q.trim().toLowerCase();
  // Digits only, so "NMLS 123456", "#123456" and "123456" all match.
  const needleDigits = needle.replace(/\D/g, "");
  const visible = needle === ""
    ? rows
    : rows.filter(r =>
        r.name.toLowerCase().includes(needle) ||
        (r.recruitEmail ?? "").toLowerCase().includes(needle) ||
        (needleDigits !== "" && (r.nmls ?? "").includes(needleDigits)));

  const sentCell = (id: string) => {
    const rec = sent[id];
    // No record is "not sent", not "failed" — a saved-but-unsent pro forma is a
    // normal state (it's how the two team-built ones sat with nowhere to go).
    if (!rec) return <span className="text-pf-ink-subtle">not sent</span>;
    const ok = rec.status === "sent";
    return (
      <div className="flex flex-col items-start gap-1">
        <Badge tone={ok ? "accent" : rec.status === "failed" ? "danger" : "warning"}>{ok ? "Sent" : rec.status}</Badge>
        <span className="text-xs text-pf-ink-subtle">{new Date(rec.at).toLocaleDateString()}</span>
      </div>
    );
  };

  // The setter of an overridden split, resolved through team_directory the same
  // way the HTL5 claim column resolves sourcers. split_overridden_by is only
  // written server-side at send time, so a saved-but-never-sent override shows
  // the badge with no name — accurate: nobody has sent it yet.
  const overriderEmail = (r: SubmissionRow): string | null =>
    r.splitOverriddenBy ? (directory[r.splitOverriddenBy] ?? r.splitOverriddenBy.slice(0, 8)) : null;

  const overrideTitle = (r: SubmissionRow) =>
    `Split granted by an admin${overriderEmail(r) ? ` (${overriderEmail(r)})` : ""} — the volume-derived band did not apply.`;

  const claimCell = (nmls: string | null) => {
    const claim = nmls ? claims[nmls] : undefined;
    if (!claim) return <span className="text-pf-ink-subtle">unclaimed</span>;
    const left = daysLeft(claim.expiresAt, now);
    return (
      <div className="leading-tight">
        <div className="break-all">{claim.sourcedByEmail}</div>
        <div className="text-xs text-pf-ink-subtle">
          {new Date(claim.sourcedAt).toLocaleDateString()} ·{" "}
          {left > 0 ? <span className="text-pf-ink-muted">{left}d left</span> : <span className="text-pf-warning">expired</span>}
        </div>
      </div>
    );
  };

  const splitText = (r: SubmissionRow) => (r.loSplit == null ? "—" : `${r.loSplit}/${100 - r.loSplit}`);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6 md:px-8 md:py-10">
      <PageHeader
        eyebrow="Recruiting"
        title="Submissions"
        description={isAdmin === true
          ? "Every pro forma saved or submitted, with the recruit's contact, the payroll economics and the 90-day HTL5 claim; none of it is shown to the recruit."
          : "Every recruit you've sent a pro forma to or who came through your link, with their HTL5 claim status; none of it is shown to the recruit."}
        actions={configured ? (
          <div className="w-64 max-w-full sm:w-80">
            <Input
              value={q}
              onChange={e => setQ(e.target.value)}
              placeholder="Search by name, NMLS, or email"
              aria-label="Search submissions by name, NMLS, or email"
              leading={<Search aria-hidden="true" />}
            />
          </div>
        ) : undefined}
      />

      {!configured ? (
        <Card>
          <p className="text-sm text-pf-ink-muted">Supabase isn't configured, so submissions are unavailable.</p>
        </Card>
      ) : (
        <Card as="section">
          {loading ? (
            <div className="flex justify-center py-10">
              <Spinner label="Loading submissions" />
            </div>
          ) : rows.length === 0 ? (
            <p className="py-8 text-center text-sm text-pf-ink-muted">No pro formas yet.</p>
          ) : visible.length === 0 ? (
            <p className="py-8 text-center text-sm text-pf-ink-muted">
              No match for &ldquo;{q.trim()}&rdquo; in {rows.length} pro forma{rows.length === 1 ? "" : "s"}.
            </p>
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeader>Pro forma</TableHeader>
                  <TableHeader>NMLS</TableHeader>
                  <TableHeader>Recruit email</TableHeader>
                  <TableHeader>Sent</TableHeader>
                  <TableHeader>HTL5 sourced by</TableHeader>
                  <TableHeader numeric>Volume</TableHeader>
                  <TableHeader numeric>Split</TableHeader>
                  <TableHeader numeric emphasis>Final LO net</TableHeader>
                  <TableHeader>Updated</TableHeader>
                  <TableHeader><span className="sr-only">Actions</span></TableHeader>
                </TableRow>
              </TableHead>
              <TableBody>
                {visible.map(r => (
                  <TableRow key={r.id}>
                    <TableCell>
                      <span className="font-medium">{r.name}</span>
                      {sourceBadge(r.source, "ml-2")}
                    </TableCell>
                    <TableCell className="tabular-nums text-pf-ink-muted">{r.nmls ?? "—"}</TableCell>
                    <TableCell className="break-all">{r.recruitEmail ?? "—"}</TableCell>
                    <TableCell>{sentCell(r.id)}</TableCell>
                    <TableCell>{claimCell(r.nmls)}</TableCell>
                    <TableCell numeric>{r.annualVolume == null ? "—" : fmtUSD(r.annualVolume, { compact: true })}</TableCell>
                    <TableCell numeric>
                      {splitText(r)}
                      {r.splitSource === "override" && (
                        <Badge tone="warning" className="ml-1.5" title={overrideTitle(r)}>Override</Badge>
                      )}
                    </TableCell>
                    <TableCell numeric emphasis>{usd(r.finalLoNet)}</TableCell>
                    <TableCell className="whitespace-nowrap text-pf-ink-muted">{new Date(r.at).toLocaleString()}</TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="link" size="sm" onClick={() => setDetail(r)} aria-label={`Details for ${r.name}`}>
                          Details
                        </Button>
                        {/* Admin-only cleanup (tests, messed-up sends). RLS is the
                            real boundary — hiding the button is just honest UI. */}
                        {isAdmin === true && (
                          <Button
                            variant="ghost"
                            size="icon"
                            disabled={deleting}
                            onClick={() => setPendingDelete(r)}
                            aria-label={`Delete ${r.name}`}
                          >
                            <Trash2 aria-hidden="true" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>
      )}

      {detail ? (
        <Dialog open onOpenChange={o => { if (!o) setDetail(null); }}>
          <DialogContent size="md">
            <DialogHeader>
              <DialogTitle>{detail.name}</DialogTitle>
              <DialogDescription>
                Updated {new Date(detail.at).toLocaleString()}
                {detail.source === "public" ? " · self-serve" : detail.source === "lo_direct_send" ? " · direct send" : ""}.
              </DialogDescription>
            </DialogHeader>
            <DialogBody>
              <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
                <Detail label="NMLS">{detail.nmls ?? "—"}</Detail>
                <Detail label="Recruit email">{detail.recruitEmail ?? "—"}</Detail>
                <Detail label="Recap">{sentCell(detail.id)}</Detail>
                <Detail label="HTL5 sourced by">{claimCell(detail.nmls)}</Detail>
                <Detail label="Annual volume">{detail.annualVolume == null ? "—" : fmtUSD(detail.annualVolume)}</Detail>
                <Detail label="Split">
                  {splitText(detail)}
                  {detail.splitSource === "override" && (
                    <span className="mt-1 block text-xs text-pf-warning">{overrideTitle(detail)}</span>
                  )}
                </Detail>
                <Detail label="Team">{detail.employeeCount ?? "—"}</Detail>
                <Detail label="Payroll overhead">{usd(detail.payrollOverhead)}</Detail>
                <Detail label="Derived holdback">{pct(detail.derivedHoldbackPct)}</Detail>
                <Detail label="Final LO net">{usd(detail.finalLoNet)}</Detail>
              </dl>
            </DialogBody>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="secondary">Close</Button>
              </DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      ) : null}

      {pendingDelete ? (
        <AlertDialog open onOpenChange={o => { if (!o && !deleting) setPendingDelete(null); }}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete this pro forma?</AlertDialogTitle>
              <AlertDialogDescription>It is removed for everyone and cannot be undone.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogBody>
              <p className="text-sm text-pf-ink-muted">
                {pendingDelete.name}
                {pendingDelete.nmls ? ` · NMLS ${pendingDelete.nmls}` : ""}
                {pendingDelete.recruitEmail ? ` · ${pendingDelete.recruitEmail}` : ""}
              </p>
            </AlertDialogBody>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
              <AlertDialogAction loading={deleting} onClick={e => { e.preventDefault(); void handleDelete(pendingDelete); }}>
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      ) : null}
    </div>
  );
};

export default Submissions;
