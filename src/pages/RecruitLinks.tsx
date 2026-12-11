// Recruit Links — the team's PURL desk. An LO enters a recruit's email
// (required) and name (optional); the database mints an unguessable token
// (referral_links) credited to the signed-in LO via the created_by =
// auth.uid() insert policy. Handing that link to the recruit IS the
// attribution: when they self-serve a pro forma and email themselves the
// recap, send-recap resolves the token and fires the LO's 90-day HTL5
// sourcing claim — same first-sender-wins rules as a direct send.
import { useEffect, useState } from "react";
import { Check, Copy, Plus, Send, Trash2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Button,
  Callout,
  Card,
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Field,
  Input,
  Spinner,
  Stat,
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
import { bpsToSplit } from "@/lib/bps";
import { calculate, defaultState, fmtUSD } from "@/lib/proforma";
import { deleteReferralLink, recordDirectSend } from "@/lib/proformaStore";
import { isValidEmail } from "@/lib/recapEmail";
import { buildReferralUrl } from "@/lib/referral";
import { applyRetrResult } from "@/lib/retrApply";
import { isCloudConfigured, lookupRetrReport, normalizeNmls } from "@/lib/retrReportStore";
import { sendFullRecap } from "@/lib/sendFullRecap";
import { requireSupabase } from "@/lib/supabaseClient";

interface LinkRow {
  token: string;
  createdBy: string;
  createdByEmail: string | null;
  recruitEmail: string;
  recruitName: string | null;
  createdAt: string;
  useCount: number;
  lastUsedAt: string | null;
}

const copyToClipboard = async (text: string): Promise<boolean> => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false; // http/permission edge — the URL is still shown to copy by hand
  }
};

/** What the LO sees after a successful direct send — a receipt, not a form. */
interface SendReceipt {
  to: string;
  recruitName: string | null;
  finalLoNet: number;
  gainAnnual: number | null;
}

const RecruitLinks = () => {
  const configured = isCloudConfigured();
  const { user, isAdmin } = useAuth();
  const [rows, setRows] = useState<LinkRow[]>([]);
  const [loading, setLoading] = useState(true);
  // Admin-only delete for messed-up links (wrong recruit email, tests), behind
  // a confirmation. Deleting a link never claws back a claim already recorded
  // via it — that history lives in lo_sourcing; this only stops FUTURE uses
  // of the URL.
  const [pendingDelete, setPendingDelete] = useState<LinkRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const handleDeleteLink = async (row: LinkRow) => {
    setDeleting(true);
    try {
      await deleteReferralLink(row.token);
      setRows(rs => rs.filter(r => r.token !== row.token));
      toast({ title: "Link deleted", description: `The link for ${row.recruitEmail} no longer works.` });
    } catch (e) {
      toast({ title: "Couldn't delete", description: e instanceof Error ? e.message : String(e), variant: "destructive" });
    } finally {
      setDeleting(false);
      setPendingDelete(null);
    }
  };
  const [createOpen, setCreateOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [creating, setCreating] = useState(false);
  // "Send it now" form state
  const [sendOpen, setSendOpen] = useState(false);
  const [sendNmls, setSendNmls] = useState("");
  const [sendEmail, setSendEmail] = useState("");
  const [sendName, setSendName] = useState("");
  const [sendBps, setSendBps] = useState("");
  const [sending, setSending] = useState(false);
  const [receipt, setReceipt] = useState<SendReceipt | null>(null);
  // Non-blocking heads-up when the entered NMLS already carries someone
  // else's unexpired HTL5 claim — teaches first-sender-wins where it matters.
  const [claimWarning, setClaimWarning] = useState<string | null>(null);
  // Token of the just-created link — highlights its row and shows the URL
  // above the list so it can be copied by hand.
  const [justCreated, setJustCreated] = useState<string | null>(null);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);

  const purl = (token: string) => buildReferralUrl(window.location.origin, token);

  const load = async () => {
    try {
      const sb = requireSupabase();
      const { data, error } = await sb
        .from("referral_links")
        .select("token, created_by, recruit_email, recruit_name, created_at, use_count, last_used_at")
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw new Error(error.message);
      const mapped: LinkRow[] = (data ?? []).map((r: Record<string, unknown>) => ({
        token: String(r.token),
        createdBy: String(r.created_by),
        createdByEmail: null,
        recruitEmail: String(r.recruit_email),
        recruitName: r.recruit_name == null ? null : String(r.recruit_name),
        createdAt: String(r.created_at),
        useCount: Number(r.use_count) || 0,
        lastUsedAt: r.last_used_at == null ? null : String(r.last_used_at),
      }));
      // Resolve creator uuids → emails via the narrow team directory view.
      const ids = [...new Set(mapped.map(m => m.createdBy))];
      if (ids.length > 0) {
        const { data: dir } = await sb.from("team_directory").select("id, email").in("id", ids);
        const byId = Object.fromEntries((dir ?? []).map((d: Record<string, unknown>) => [String(d.id), String(d.email ?? "")]));
        for (const m of mapped) m.createdByEmail = byId[m.createdBy] || null;
      }
      setRows(mapped);
    } catch (e) {
      toast({ title: "Couldn't load recruit links", description: e instanceof Error ? e.message : String(e), variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!configured) { setLoading(false); return; }
    load();
  }, [configured]);

  const create = async () => {
    const recruitEmail = email.trim();
    if (!isValidEmail(recruitEmail)) {
      toast({ title: "Enter the recruit's email", description: "That doesn't look like a valid email address.", variant: "destructive" });
      return;
    }
    setCreating(true);
    try {
      const sb = requireSupabase();
      // token + created_by come from DB defaults (gen_random_bytes / auth.uid).
      const { data, error } = await sb
        .from("referral_links")
        .insert({ recruit_email: recruitEmail, recruit_name: name.trim() || null })
        .select("token")
        .single();
      if (error) throw new Error(error.message);
      const token = String(data.token);
      setJustCreated(token);
      setEmail("");
      setName("");
      setCreateOpen(false);
      const copied = await copyToClipboard(purl(token));
      toast({
        title: copied ? "Link created & copied" : "Link created",
        description: `${recruitEmail} is in the system — ${copied ? "the link is on your clipboard." : "copy the link from the list below."}`,
      });
      await load();
    } catch (e) {
      toast({ title: "Couldn't create the link", description: e instanceof Error ? e.message : String(e), variant: "destructive" });
    } finally {
      setCreating(false);
    }
  };

  const copyRow = async (token: string) => {
    const ok = await copyToClipboard(purl(token));
    if (ok) {
      setCopiedToken(token);
      setTimeout(() => setCopiedToken(t => (t === token ? null : t)), 2000);
    } else {
      toast({ title: "Couldn't copy", description: "Select the link text and copy it manually.", variant: "destructive" });
    }
  };

  /** On NMLS blur: if this send is going to be refused, say so early rather
   *  than letting the LO fill the whole form. Two checks, both advisory only —
   *  the real enforcement is server-side in send-recap:
   *    1. someone else holds an unexpired claim (409 already_claimed), and
   *    2. the strict one-per-NMLS rule — a recap already went out, including
   *       the LO's own (409 already_sent). RLS only shows the LO their OWN
   *       prior sends, so a repeat of someone else's send surfaces only at the
   *       server; the claim warning usually covers that case anyway. */
  const checkExistingClaim = async () => {
    setClaimWarning(null);
    const nmls = normalizeNmls(sendNmls);
    if (!nmls) return;
    try {
      const sb = requireSupabase();
      const { data: prior } = await sb
        .from("recap_emails")
        .select("created_at")
        .eq("payload->>nmls", nmls)
        .eq("status", "sent")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (prior) {
        setClaimWarning(`You already sent this NMLS a pro forma on ${new Date(String(prior.created_at)).toLocaleDateString()} — repeat sends are blocked. Ask an admin if they need a fresh one.`);
        return;
      }
      const { data } = await sb.from("lo_sourcing").select("sourced_by, expires_at").eq("nmls", nmls).maybeSingle();
      if (!data) return;
      const expires = new Date(String(data.expires_at));
      const mine = user?.id && String(data.sourced_by) === user.id;
      if (mine || expires.getTime() <= Date.now()) return;
      let holder = String(data.sourced_by).slice(0, 8);
      const { data: dir } = await sb.from("team_directory").select("email").eq("id", data.sourced_by).maybeSingle();
      if (dir?.email) holder = String(dir.email);
      setClaimWarning(`Already sourced by ${holder} until ${expires.toLocaleDateString()} — sending is blocked. Ask an admin if you need to send anyway.`);
    } catch {
      // best-effort — a lookup hiccup never blocks the form
    }
  };

  const sendNow = async () => {
    const nmls = normalizeNmls(sendNmls);
    const to = sendEmail.trim();
    if (!nmls) {
      toast({ title: "Enter the recruit's NMLS number", description: "Digits only — e.g. 123456.", variant: "destructive" });
      return;
    }
    if (!isValidEmail(to)) {
      toast({ title: "Enter the recruit's email", description: "That doesn't look like a valid email address.", variant: "destructive" });
      return;
    }
    setSending(true);
    try {
      // Non-admin path: the owner's consent rule. LOs don't send the pro forma
      // cold any more — they send the figure-free INVITE, and the recap unlocks
      // when the recruit clicks. The server enforces this regardless (send-recap
      // refuses no-consent sends with 403), so this branch is the honest UI for
      // the rule, not the rule itself. Admins keep the direct send.
      if (isAdmin !== true) {
        const sb = requireSupabase();
        const { data, error } = await sb.functions.invoke("recruit-optin", {
          // Their current comp rides along so the comparison they land on has a
          // "today" column; the server stores it and passes it on the redirect.
          body: { action: "invite", nmls, email: to, name: sendName.trim() || undefined, bps: sendBps.trim() || undefined },
        });
        if (error) {
          const ctx = (error as { context?: Response }).context;
          let msg = error.message || "The invite couldn't be sent.";
          if (ctx && typeof ctx.json === "function") {
            try { const b = await ctx.json(); msg = b?.message || b?.error || msg; } catch { /* keep msg */ }
          }
          throw new Error(msg);
        }
        if (data?.suppressed) {
          toast({ title: "This recruit has unsubscribed", description: "They're on the do-not-email list, so no invite was sent.", variant: "destructive" });
        } else if (data?.alreadyConsented) {
          toast({ title: "Already opted in", description: "This recruit already said yes — ask an admin to send the pro forma directly." });
        } else {
          toast({ title: "Invite sent", description: `${to} gets the figure-free invitation — the pro forma unlocks the moment they click it. Replies come to you.` });
        }
        setSendNmls(""); setSendEmail(""); setSendName(""); setSendBps("");
        setClaimWarning(null);
        setSendOpen(false);
        return;
      }

      // Live production pull — a direct send is only worth sending with real
      // numbers. No data → point the LO at a link so the recruit can enter
      // production themselves.
      const report = await lookupRetrReport(nmls, { sharedStore: true });
      if (!report) {
        toast({
          title: "No production data found for that NMLS",
          description: "Create a link instead — the recruit can enter their production themselves.",
          variant: "destructive",
        });
        return;
      }
      let state = applyRetrResult(defaultState(), report.parsed);
      state = {
        ...state,
        recruitName: sendName.trim() || state.recruitName,
        currentSplit: bpsToSplit(sendBps) ?? state.currentSplit,
      };
      const calc = calculate(state);
      const displayName = state.recruitName || `NMLS ${nmls}`;
      // The signed-in session authenticates this call — verifiedSenderId
      // credits the HTL5 claim and BCCs this LO automatically, no token needed.
      // Send BEFORE recording: the server can now refuse (409) when another LO
      // holds a live claim, and recording first would leave a submission row
      // for an email that never went out.
      await sendFullRecap(displayName, state, calc, to);
      try {
        await recordDirectSend(displayName, state, to);
      } catch (e) {
        console.warn("Direct-send record not stored:", e);
      }
      setReceipt({
        to,
        recruitName: state.recruitName || null,
        finalLoNet: calc.finalLoNetComp,
        gainAnnual: calc.diffAnnual,
      });
      setSendNmls(""); setSendEmail(""); setSendName(""); setSendBps("");
      setClaimWarning(null);
      toast({ title: "Recap sent", description: `On its way to ${to} — you're BCC'd.` });
    } catch (e) {
      toast({ title: "Couldn't send the recap", description: e instanceof Error ? e.message : String(e), variant: "destructive" });
    } finally {
      setSending(false);
    }
  };

  // Admins send the full recap directly; everyone else sends the figure-free
  // invite. The dialog says which, so the label matches what goes out.
  const directSend = isAdmin === true;

  const sendDialog = (
    <Dialog open={sendOpen} onOpenChange={o => { setSendOpen(o); if (!o) setReceipt(null); }}>
      <DialogTrigger asChild>
        <Button variant="secondary">
          <Send aria-hidden="true" /> Send it now
        </Button>
      </DialogTrigger>
      <DialogContent size="md">
        {receipt ? (
          <>
            <DialogHeader>
              <DialogTitle>Recap sent</DialogTitle>
              <DialogDescription>
                Full recap sent to <span className="font-medium text-pf-ink">{receipt.to}</span>
                {receipt.recruitName ? <> for <span className="font-medium text-pf-ink">{receipt.recruitName}</span></> : null} — you're
                BCC'd, and the 90-day claim is recorded. See <span className="font-medium text-pf-ink">Submissions</span> for the record.
              </DialogDescription>
            </DialogHeader>
            <DialogBody className="flex flex-wrap gap-8">
              <Stat label="Final LO net (modeled)" value={fmtUSD(receipt.finalLoNet)} emphasis />
              {receipt.gainAnnual != null ? <Stat label="Gain vs current" value={`+${fmtUSD(receipt.gainAnnual)}`} /> : null}
            </DialogBody>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="ghost">Done</Button>
              </DialogClose>
              <Button variant="secondary" onClick={() => setReceipt(null)}>
                <Send aria-hidden="true" /> Send another
              </Button>
            </DialogFooter>
          </>
        ) : (
          <form noValidate onSubmit={e => { e.preventDefault(); void sendNow(); }}>
            <DialogHeader>
              <DialogTitle>Send it now</DialogTitle>
              <DialogDescription>
                {directSend
                  ? "Pulls their live production, builds the full recap (visual, Word report, deck) and emails it to them now. You're BCC'd and credited."
                  : "Emails a figure-free invitation; the pro forma unlocks the moment they click it. Replies come to you."}
              </DialogDescription>
            </DialogHeader>
            <DialogBody className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Recruit's NMLS">
                <Input
                  inputMode="numeric"
                  value={sendNmls}
                  onChange={e => setSendNmls(e.target.value)}
                  onBlur={checkExistingClaim}
                  placeholder="e.g. 123456"
                  disabled={sending}
                />
              </Field>
              <Field label="Recruit's email">
                <Input
                  type="email"
                  inputMode="email"
                  value={sendEmail}
                  onChange={e => setSendEmail(e.target.value)}
                  placeholder="recruit@example.com"
                  disabled={sending}
                />
              </Field>
              <Field label="Recruit's name (optional)">
                <Input value={sendName} onChange={e => setSendName(e.target.value)} placeholder="Jane Smith" disabled={sending} />
              </Field>
              <Field label="Their current comp (optional)" hint="Powers the side-by-side comparison.">
                <Input
                  inputMode="numeric"
                  value={sendBps}
                  onChange={e => setSendBps(e.target.value)}
                  placeholder="e.g. 200"
                  trailing="BPS"
                  disabled={sending}
                />
              </Field>
              {claimWarning ? (
                <Callout tone="warning" role="status" className="sm:col-span-2">
                  {claimWarning}
                </Callout>
              ) : null}
            </DialogBody>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="ghost" disabled={sending}>Cancel</Button>
              </DialogClose>
              <Button type="submit" variant="accent" loading={sending}>
                {sending ? null : <Send aria-hidden="true" />}
                {sending ? "Sending" : directSend ? "Generate and send" : "Send invite"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );

  const createDialog = (
    <Dialog open={createOpen} onOpenChange={setCreateOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus aria-hidden="true" /> Create link
        </Button>
      </DialogTrigger>
      <DialogContent size="sm">
        <form noValidate onSubmit={e => { e.preventDefault(); void create(); }}>
          <DialogHeader>
            <DialogTitle>Create a link</DialogTitle>
            <DialogDescription>
              A personal link for one recruit. When they email themselves a pro forma through it, the 90-day claim is yours.
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="flex flex-col gap-4">
            <Field label="Recruit's email">
              <Input
                type="email"
                inputMode="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="recruit@example.com"
                disabled={creating}
              />
            </Field>
            <Field label="Recruit's name (optional)">
              <Input value={name} onChange={e => setName(e.target.value)} placeholder="Jane Smith" disabled={creating} />
            </Field>
          </DialogBody>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="ghost" disabled={creating}>Cancel</Button>
            </DialogClose>
            <Button type="submit" loading={creating}>
              {creating ? "Creating" : "Create link"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6 md:px-8 md:py-10">
      <PageHeader
        eyebrow="Recruiting"
        title="Recruit links"
        description="Share a personal link or send the recap yourself; the first link or send to reach a recruit holds the 90-day HTL5 claim."
        actions={configured ? <>{sendDialog}{createDialog}</> : undefined}
      />

      {!configured ? (
        <Callout tone="neutral">Supabase isn't configured, so recruit links are unavailable.</Callout>
      ) : (
        <Card className="flex flex-col gap-4">
          {justCreated ? (
            <Callout tone="success">
              <div className="flex flex-wrap items-center gap-2">
                <code className="min-w-0 flex-1 break-all text-xs">{purl(justCreated)}</code>
                <Button size="sm" variant="secondary" onClick={() => copyRow(justCreated)}>
                  {copiedToken === justCreated ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />} Copy
                </Button>
              </div>
            </Callout>
          ) : null}

          {loading ? (
            <div className="flex justify-center py-10">
              <Spinner label="Loading recruit links" />
            </div>
          ) : rows.length === 0 ? (
            <p className="py-6 text-center text-sm text-pf-ink-muted">No recruit links yet — create the first one with the button above.</p>
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeader>Recruit</TableHeader>
                  <TableHeader>Link</TableHeader>
                  <TableHeader>Created by</TableHeader>
                  <TableHeader numeric>Created</TableHeader>
                  <TableHeader numeric>Uses</TableHeader>
                  <TableHeader numeric>Last used</TableHeader>
                  {isAdmin === true ? <TableHeader aria-label="Actions" /> : null}
                </TableRow>
              </TableHead>
              <TableBody>
                {rows.map(r => (
                  <TableRow key={r.token} selected={r.token === justCreated}>
                    <TableCell>
                      <div className="font-medium text-pf-ink">{r.recruitName ?? "—"}</div>
                      <div className="text-xs text-pf-ink-muted">{r.recruitEmail}</div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <Button size="sm" variant="secondary" onClick={() => copyRow(r.token)}>
                        {copiedToken === r.token ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />} Copy link
                      </Button>
                    </TableCell>
                    <TableCell className="text-pf-ink-muted">{r.createdByEmail ?? r.createdBy.slice(0, 8)}</TableCell>
                    <TableCell numeric className="text-pf-ink-muted">{new Date(r.createdAt).toLocaleDateString()}</TableCell>
                    <TableCell numeric>{r.useCount}</TableCell>
                    <TableCell numeric className="text-pf-ink-muted">
                      {r.lastUsedAt ? new Date(r.lastUsedAt).toLocaleString() : "—"}
                    </TableCell>
                    {isAdmin === true ? (
                      <TableCell className="whitespace-nowrap text-right">
                        <Button
                          variant="ghost"
                          size="icon"
                          disabled={deleting}
                          onClick={() => setPendingDelete(r)}
                          aria-label={`Delete link for ${r.recruitEmail}`}
                        >
                          <Trash2 className="text-pf-danger" aria-hidden="true" />
                        </Button>
                      </TableCell>
                    ) : null}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>
      )}

      {/* One confirmation for the whole list; the row to delete is held in state. */}
      <AlertDialog open={pendingDelete !== null} onOpenChange={o => { if (!o && !deleting) setPendingDelete(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this link?</AlertDialogTitle>
            <AlertDialogDescription>
              The link for {pendingDelete?.recruitEmail} stops working. A claim already recorded through it is kept.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              loading={deleting}
              onClick={e => {
                // Keep the dialog open (and its button busy) until the delete settles.
                e.preventDefault();
                if (pendingDelete) void handleDeleteLink(pendingDelete);
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default RecruitLinks;
