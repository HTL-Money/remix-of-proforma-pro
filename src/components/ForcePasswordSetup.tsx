// The wall a temp-password account hits before it can use anything.
//
// The rollout handed one shared password to the whole team by email. Asking
// people to change it was not enough: the ask sat in the sidebar, so the shared
// credential — which also reached an address outside our domain — stayed valid
// for anyone who never got around to it. This makes replacing it the price of
// entry rather than a suggestion.
//
// Rendered instead of the routes, not on top of them: an overlay is a styling
// detail that a determined user can inspect their way past, and the pages behind
// it would still be fetching data in the meantime.
//
// Policy rules come from src/lib/password.ts, the same source ResetPassword and
// ChangePasswordDialog use, so all three accept and reject identically.
import { useMemo, useState } from "react";
import { Check, KeyRound, X } from "lucide-react";
import { Button, Card, Field, Input, PfRoot } from "@htl/proforma-ui";
import { BrandMark } from "@/components/BrandMark";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { PASSWORD_RULES, passwordErrorMessage, validatePassword } from "@/lib/password";

export const ForcePasswordSetup = () => {
  const { user, completePasswordSetup, signOut } = useAuth();
  const [pw, setPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Set when the password change succeeded but clearing the flag did not. The
  // distinction matters: the old password is already gone, so telling this
  // person "something went wrong" would have them typing a password that no
  // longer exists.
  const [changedButStuck, setChangedButStuck] = useState(false);

  const check = useMemo(() => validatePassword(pw), [pw]);
  const matches = pw.length > 0 && pw === confirm;
  const canSubmit = check.valid && matches && !busy;

  const submit = async () => {
    setError(null);
    if (!check.valid) { setError("Your password doesn't meet all the requirements below."); return; }
    if (!matches) { setError("The two passwords don't match."); return; }
    setBusy(true);
    try {
      await completePasswordSetup(pw);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      if (msg.startsWith("FLAG_NOT_CLEARED")) {
        setChangedButStuck(true);
        setError(null);
      } else {
        setError(passwordErrorMessage(e));
      }
    } finally {
      setBusy(false);
    }
  };

  // Retry path for the narrow case above: the password is already set, so this
  // only needs to land the flag clear. Re-submitting the same value is safe.
  const retryClear = async () => {
    setBusy(true);
    try {
      await completePasswordSetup(pw);
      setChangedButStuck(false);
    } catch {
      // Still failing — the message on screen already says what to do.
    } finally {
      setBusy(false);
    }
  };

  return (
    <PfRoot className="flex min-h-screen items-center justify-center bg-pf-primary px-4 py-12 text-pf-primary-fg">
      <div className="flex w-full max-w-md flex-col gap-8">
        <div className="flex flex-col items-center gap-4 text-center">
          <BrandMark size="md" />
          {changedButStuck ? (
            <div className="flex flex-col gap-1.5">
              <h1 className="font-display text-2xl font-semibold leading-tight text-pf-primary-fg md:text-3xl">
                Your password was changed
              </h1>
              <p className="text-sm text-white/75">
                The new password is saved — use it from now on. We just couldn't finish
                the last step. Try again, or sign out and back in.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-1.5">
              <h1 className="font-display text-2xl font-semibold leading-tight text-pf-primary-fg md:text-3xl">Set your password</h1>
              <p className="text-sm text-white/75">
                You're signed in with the temporary password from your welcome email.
                Choose your own to continue — it's shared with the team until you do.
              </p>
              {user?.email && (
                <p className="text-xs text-white/60">{user.email}</p>
              )}
            </div>
          )}
        </div>

        <Card as="section">
          {changedButStuck ? (
            <div className="flex flex-col gap-4">
              <Button onClick={() => void retryClear()} size="lg" loading={busy} className="w-full">
                Try again
              </Button>
              <div className="text-center">
                <Button variant="link" size="sm" onClick={signOut} disabled={busy}>
                  Sign out
                </Button>
              </div>
            </div>
          ) : (
            <form className="flex flex-col gap-4" onSubmit={e => { e.preventDefault(); if (canSubmit) void submit(); }}>
              <Field label="New password">
                <Input
                  id="force-password"
                  type="password"
                  autoComplete="new-password"
                  autoFocus
                  value={pw}
                  onChange={e => { setPw(e.target.value); setError(null); }}
                  disabled={busy}
                />
              </Field>
              <Field label="Confirm new password" error={confirm.length > 0 && !matches ? "The two passwords don't match." : undefined}>
                <Input
                  id="force-confirm"
                  type="password"
                  autoComplete="new-password"
                  value={confirm}
                  onChange={e => { setConfirm(e.target.value); setError(null); }}
                  disabled={busy}
                />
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

              <Button type="submit" size="lg" disabled={!canSubmit} loading={busy} className="w-full">
                {busy ? "Saving" : <><KeyRound aria-hidden="true" /> Save and continue</>}
              </Button>
              <div className="text-center">
                <Button variant="link" size="sm" onClick={signOut} disabled={busy}>
                  Sign out instead
                </Button>
              </div>
            </form>
          )}
        </Card>
      </div>
    </PfRoot>
  );
};
