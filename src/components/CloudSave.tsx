import { useEffect, useState } from "react";
import { Cloud, Download, Mail, Save, Trash2 } from "lucide-react";
import {
  Badge, Button, Callout, Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
  Field, Input, Spinner, Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@htl/proforma-ui";
import { toast } from "@/hooks/use-toast";
import { ModelState, calculate } from "@/lib/proforma";
import { supabase } from "@/lib/supabaseClient";
import { useAuth } from "@/lib/auth";
import { buildRecapPayload, sendRecap, isValidEmail, RecapPayload } from "@/lib/recapEmail";
import { renderRecapChartPng } from "@/lib/recapChart";
import { renderCeilingVisualPng } from "@/lib/ceilingVisual";
import { buildRecapDocxBase64 } from "@/lib/recapDocx";
import { autoAdvanceOnRecap } from "@/lib/pipeline";
import { hashRecap } from "@/lib/recapLink";
import { enqueueRecapPresentation } from "@/lib/gammaPresentation";
import {
  ProformaSummary, listProformas, loadProforma, saveProforma, updateProforma, deleteProforma,
} from "@/lib/proformaStore";

interface CloudSaveProps {
  state: ModelState;
  onLoad: (state: ModelState) => void;
}

export const CloudSave = ({ state, onLoad }: CloudSaveProps) => {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<ProformaSummary[]>([]);
  const [listLoading, setListLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [currentName, setCurrentName] = useState<string | null>(null);
  const [saveName, setSaveName] = useState("");
  const [deleteArmId, setDeleteArmId] = useState<string | null>(null);
  // Post-save confirmation step: verify where the recap email should go.
  // The payload is prepared when the step is entered (from the just-saved
  // state, or from a cloud save for a resend) so sending never depends on
  // what's currently loaded in the editor.
  interface PendingRecap {
    name: string;
    payload: RecapPayload;
    source: "save" | "resend";
  }
  const [step, setStep] = useState<"save" | "confirm">("save");
  const [pendingRecap, setPendingRecap] = useState<PendingRecap | null>(null);
  const [recapEmail, setRecapEmail] = useState("");
  const [sending, setSending] = useState(false);

  const enterConfirmStep = (pending: PendingRecap) => {
    setPendingRecap(pending);
    setRecapEmail(user?.email ?? "");
    setDeleteArmId(null); // an armed delete must not survive the round-trip back to the list
    setStep("confirm");
  };

  const handleSendRecap = async () => {
    if (!pendingRecap || sending) return; // Enter in the email field must not double-send
    const to = recapEmail.trim();
    if (!isValidEmail(to)) {
      toast({ title: "Check the email address", description: "That doesn't look like a valid email.", variant: "destructive" });
      return;
    }
    setSending(true);
    try {
      // The "Your ceiling just moved" visual is the email body; the classic
      // comparison chart is the fallback when the artwork can't render
      // (missing file, no canvas). Null from both just means the email keeps
      // its HTML comparison cells — never a blocked send. Same posture for
      // the Word report: null = email without it.
      const chartPng = (await renderCeilingVisualPng(pendingRecap.payload)) ?? renderRecapChartPng(pendingRecap.payload);
      const docx = await buildRecapDocxBase64(pendingRecap.payload);
      // Queue the deck before sending so it can be attached — same ordering
      // and same non-fatal posture as the public flow.
      const presentationHash = hashRecap(pendingRecap.payload);
      try {
        await enqueueRecapPresentation(presentationHash, pendingRecap.payload);
      } catch (e) {
        console.warn("Presentation could not be queued; sending without it:", e);
      }
      await sendRecap(to, pendingRecap.payload, chartPng ?? undefined, { docx, presentationHash });
      // Light pipeline automation: a sent recap advances the matching target
      // LO to "Pro Forma Sent" (forward only; never throws).
      autoAdvanceOnRecap(pendingRecap.payload.nmls);
      toast({ title: "Recap sent", description: `The full recap is on its way to ${to}.` });
      const wasResend = pendingRecap.source === "resend";
      setPendingRecap(null);
      setStep("save");
      if (!wasResend) setOpen(false); // a resend returns to the list instead
    } catch (e) {
      toast({ title: "Couldn't send the recap", description: e instanceof Error ? e.message : String(e), variant: "destructive" });
    } finally {
      setSending(false);
    }
  };

  const handleResend = async (item: ProformaSummary) => {
    setBusy(true);
    try {
      // Load the saved copy directly — the editor's state is untouched.
      const { name, state: loaded } = await loadProforma(item.id);
      enterConfirmStep({ name, payload: buildRecapPayload(name, loaded, calculate(loaded), item.id), source: "resend" });
    } catch (e) {
      toast({ title: "Couldn't prepare the recap", description: e instanceof Error ? e.message : String(e), variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  const refresh = async () => {
    if (!supabase) return;
    setListLoading(true);
    try {
      setItems(await listProformas());
    } catch (e) {
      toast({ title: "Couldn't load cloud saves", description: e instanceof Error ? e.message : String(e), variant: "destructive" });
    } finally {
      setListLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      setStep("save");
      setPendingRecap(null);
      setDeleteArmId(null);
      setSaveName(prev => prev || currentName || state.recruitName || "");
      refresh();
    }
  }, [open]); // eslint-disable-line

  const handleSaveNew = async () => {
    const name = saveName.trim() || "Untitled Pro Forma";
    setBusy(true);
    try {
      const id = await saveProforma(name, state);
      setCurrentId(id);
      setCurrentName(name);
      toast({ title: "Saved to cloud", description: `“${name}” is saved.` });
      refresh();
      enterConfirmStep({ name, payload: buildRecapPayload(name, state, calculate(state), id), source: "save" });
    } catch (e) {
      toast({ title: "Save failed", description: e instanceof Error ? e.message : String(e), variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  const handleUpdate = async () => {
    if (!currentId) return;
    const name = saveName.trim() || currentName || "Untitled Pro Forma";
    setBusy(true);
    try {
      await updateProforma(currentId, name, state);
      setCurrentName(name);
      toast({ title: "Updated", description: `“${name}” now has your latest inputs.` });
      refresh();
      enterConfirmStep({ name, payload: buildRecapPayload(name, state, calculate(state), currentId), source: "save" });
    } catch (e) {
      toast({ title: "Update failed", description: e instanceof Error ? e.message : String(e), variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  const handleLoad = async (item: ProformaSummary) => {
    setBusy(true);
    try {
      const { name, state: loaded } = await loadProforma(item.id);
      onLoad(loaded);
      setCurrentId(item.id);
      setCurrentName(name);
      setSaveName(name);
      setOpen(false);
      toast({ title: "Loaded from cloud", description: `“${name}” is now active.` });
    } catch (e) {
      toast({ title: "Load failed", description: e instanceof Error ? e.message : String(e), variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (item: ProformaSummary) => {
    setBusy(true);
    try {
      await deleteProforma(item.id);
      if (currentId === item.id) { setCurrentId(null); setCurrentName(null); }
      toast({ title: "Deleted", description: `“${item.name}” was removed from the cloud.` });
      setDeleteArmId(null);
      refresh();
    } catch (e) {
      toast({ title: "Delete failed", description: e instanceof Error ? e.message : String(e), variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  const isResend = pendingRecap?.source === "resend";

  return (
    <div className="flex items-center gap-2">
      {currentName && (
        <Badge tone="neutral" className="hidden max-w-[14rem] md:inline-flex" title={currentName}>
          <Cloud className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span className="min-w-0 truncate">{currentName}</span>
        </Badge>
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button variant="secondary" size="sm">
            <Cloud aria-hidden="true" /> Cloud save
          </Button>
        </DialogTrigger>
        <DialogContent size="lg">
          <DialogHeader>
            <DialogTitle>
              {step === "confirm" ? (isResend ? "Resend the recap" : "Saved — send the recap?") : "Cloud saves"}
            </DialogTitle>
            <DialogDescription>
              {!supabase ? (
                <>Supabase isn't configured. Copy <code>.env.example</code> to <code>.env</code>, add your project URL and anon key, then restart the app.</>
              ) : step === "confirm" ? (
                "Check where the recap should go before it sends."
              ) : (
                "Save this pro forma for the team, or load one that is already saved."
              )}
            </DialogDescription>
          </DialogHeader>
          {!supabase ? null : step === "confirm" ? (
            <>
              <DialogBody className="flex flex-col gap-4">
                <Callout tone="success">
                  <span className="font-medium">“{pendingRecap?.name ?? "Untitled Pro Forma"}”</span>
                  {isResend
                    ? " — re-sending the saved copy from the cloud. Your current inputs aren't affected."
                    : " is saved — a copy is stored in the database."}
                </Callout>
                <Field
                  label="Email the full recap to"
                  hint="Verify this address — the recap goes here. If it isn't right, type the email it should be sent to."
                >
                  <Input
                    id="recap-email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    value={recapEmail}
                    onChange={e => setRecapEmail(e.target.value)}
                    placeholder="name@example.com"
                    onKeyDown={e => { if (e.key === "Enter") handleSendRecap(); }}
                  />
                </Field>
              </DialogBody>
              <DialogFooter>
                <Button
                  variant="ghost"
                  disabled={sending}
                  onClick={() => {
                    const wasResend = pendingRecap?.source === "resend";
                    setPendingRecap(null);
                    setStep("save");
                    if (!wasResend) setOpen(false); // resend: back to the list
                  }}
                >
                  {isResend ? "Back" : "Skip"}
                </Button>
                <Button variant="accent" loading={sending} onClick={handleSendRecap}>
                  {sending ? null : <Mail aria-hidden="true" />}
                  {sending ? "Sending…" : "Send recap"}
                </Button>
              </DialogFooter>
            </>
          ) : (
            <DialogBody className="flex flex-col gap-6">
              <div className="flex flex-col gap-3">
                <Field
                  label="Name"
                  hint={currentName ? <>Currently loaded: <span className="font-medium text-pf-ink">{currentName}</span></> : undefined}
                >
                  <Input value={saveName} onChange={e => setSaveName(e.target.value)} placeholder="e.g. Jane Smith — 90% split" />
                </Field>
                <div className="flex flex-wrap justify-end gap-2">
                  {currentId && (
                    <Button variant="accent" loading={busy} onClick={handleUpdate}>
                      {busy ? null : <Save aria-hidden="true" />} Update
                    </Button>
                  )}
                  <Button variant={currentId ? "secondary" : "accent"} loading={busy} onClick={handleSaveNew}>
                    {busy ? null : <Save aria-hidden="true" />} {currentId ? "Save as new" : "Save"}
                  </Button>
                </div>
              </div>

              <section className="flex flex-col gap-2">
                <h3 className="text-2xs font-semibold uppercase tracking-[0.12em] text-pf-ink-subtle">Saved pro formas</h3>
                {listLoading ? (
                  <div className="flex justify-center py-6">
                    <Spinner label="Loading cloud saves" />
                  </div>
                ) : items.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-pf-border px-4 py-6 text-center text-sm text-pf-ink-muted">
                    Nothing saved yet. Name this pro forma and click <span className="font-medium text-pf-ink">Save</span>.
                  </p>
                ) : (
                  <Table wrapperClassName="max-h-72 overflow-y-auto">
                    <TableHead>
                      <TableRow>
                        <TableHeader>Name</TableHeader>
                        <TableHeader numeric>Updated</TableHeader>
                        <TableHeader><span className="sr-only">Actions</span></TableHeader>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {items.map(item => (
                        <TableRow key={item.id} selected={item.id === currentId}>
                          <TableCell>
                            <span className="block max-w-[14rem] truncate font-medium" title={item.name}>{item.name}</span>
                          </TableCell>
                          <TableCell numeric className="text-xs text-pf-ink-muted">{new Date(item.updated_at).toLocaleString()}</TableCell>
                          <TableCell>
                            <div className="flex justify-end gap-1">
                              <Button variant="secondary" size="sm" disabled={busy} onClick={() => handleLoad(item)}>
                                <Download aria-hidden="true" /> Load
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                disabled={busy}
                                onClick={() => handleResend(item)}
                                aria-label={`Resend recap for ${item.name}`}
                                title="Resend recap"
                              >
                                <Mail aria-hidden="true" />
                              </Button>
                              {deleteArmId === item.id ? (
                                <Button variant="danger" size="sm" disabled={busy} onClick={() => handleDelete(item)}>
                                  Confirm
                                </Button>
                              ) : (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  disabled={busy}
                                  onClick={() => setDeleteArmId(item.id)}
                                  aria-label={`Delete ${item.name}`}
                                  title="Delete"
                                >
                                  <Trash2 className="text-pf-danger" aria-hidden="true" />
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </section>
            </DialogBody>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};
