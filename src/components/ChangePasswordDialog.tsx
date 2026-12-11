// "Change password" for a signed-in user. Shows the policy requirements live,
// validates client-side against the same rules Supabase enforces, and turns
// server-side weak/leaked-password rejections into readable messages.
import { useMemo, useState } from "react";
import { Check, KeyRound, X } from "lucide-react";
import { Button, Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger, Field, Input } from "@htl/proforma-ui";
import { toast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { PASSWORD_RULES, passwordErrorMessage, validatePassword } from "@/lib/password";

export const ChangePasswordDialog = ({ triggerClassName }: { triggerClassName?: string }) => {
  const { updatePassword, user } = useAuth();
  const [open, setOpen] = useState(false);
  const [pw, setPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const check = useMemo(() => validatePassword(pw), [pw]);
  const matches = pw.length > 0 && pw === confirm;
  const canSubmit = check.valid && matches && !busy;

  const reset = () => { setPw(""); setConfirm(""); setError(null); };

  const submit = async () => {
    setError(null);
    if (!check.valid) { setError("Your password doesn't meet all the requirements below."); return; }
    if (!matches) { setError("The two passwords don't match."); return; }
    setBusy(true);
    try {
      await updatePassword(pw);
      toast({ title: "Password updated", description: "Your new password is active." });
      reset();
      setOpen(false);
    } catch (e) {
      // Leaked/weak rejections surface here — show them inline, keep the dialog open.
      setError(passwordErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={o => { setOpen(o); if (!o) reset(); }}>
      <DialogTrigger asChild>
        <button type="button" className={triggerClassName}>
          <KeyRound className="h-4 w-4" aria-hidden="true" /> Change password
        </button>
      </DialogTrigger>
      <DialogContent size="sm">
        <form noValidate onSubmit={e => { e.preventDefault(); if (canSubmit) void submit(); }}>
          <DialogHeader>
            <DialogTitle>Change password</DialogTitle>
            <DialogDescription>Pick a new password for {user?.email ?? "your account"}.</DialogDescription>
          </DialogHeader>
          <DialogBody className="flex flex-col gap-4">
            <Field label="New password">
              <Input type="password" autoComplete="new-password" value={pw} onChange={e => { setPw(e.target.value); setError(null); }} disabled={busy} />
            </Field>
            <Field label="Confirm new password" error={confirm.length > 0 && !matches ? "The two passwords don't match." : undefined}>
              <Input type="password" autoComplete="new-password" value={confirm} onChange={e => { setConfirm(e.target.value); setError(null); }} disabled={busy} />
            </Field>
            <ul className="flex flex-col gap-1 rounded border border-pf-border bg-pf-surface-2 p-3">
              {PASSWORD_RULES.map(rule => {
                const met = rule.test(pw);
                return (
                  <li key={rule.id} className={cn("flex items-center gap-2 text-xs", met ? "text-pf-accent" : "text-pf-ink-muted")}>
                    {met ? <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> : <X className="h-3.5 w-3.5 shrink-0 opacity-60" aria-hidden="true" />}
                    {rule.label}
                  </li>
                );
              })}
            </ul>
            {error ? (
              <p className="text-sm text-pf-danger" role="alert">
                {error}
              </p>
            ) : null}
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="ghost" disabled={busy} onClick={() => { reset(); setOpen(false); }}>
              Cancel
            </Button>
            <Button type="submit" disabled={!canSubmit} loading={busy}>
              {busy ? "Updating" : "Update password"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
