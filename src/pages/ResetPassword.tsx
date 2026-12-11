// Where a password-recovery link lands. Supabase puts the recovery token in the
// URL fragment, its client picks it up and emits PASSWORD_RECOVERY, and from
// that point the visitor holds a real (recovery-scoped) session — so setting the
// new password is the ordinary updateUser call.
//
// Rendered OUTSIDE the AppShell, like the public recap page: someone who cannot
// get in should not be looking at team chrome. Reuses the same policy rules and
// error mapping as ChangePasswordDialog so both paths accept and reject
// identically — a second copy of the policy would eventually disagree with the
// server's.
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Check, KeyRound, X } from "lucide-react";
import { Button, Card, Field, Input, PfRoot, Spinner } from "@htl/proforma-ui";
import { BrandMark } from "@/components/BrandMark";
import { cn } from "@/lib/utils";
import { supabase } from "@/lib/supabaseClient";
import { PASSWORD_RULES, passwordErrorMessage, validatePassword } from "@/lib/password";

type Stage = "waiting" | "ready" | "done" | "invalid";

const HEADING: Record<Stage, { title: string; description: string }> = {
  waiting: { title: "Reset your password", description: "One moment while we check your link." },
  invalid: { title: "This link has expired", description: "Reset links are single-use and time-limited. Request a fresh one from the sign-in page." },
  done: { title: "Password updated", description: "You're signed in — go ahead and get to work." },
  ready: { title: "Choose a new password", description: "This replaces the one you were given." },
};

const ResetPassword = () => {
  const [stage, setStage] = useState<Stage>("waiting");
  const [pw, setPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const check = useMemo(() => validatePassword(pw), [pw]);
  const matches = pw.length > 0 && pw === confirm;
  const canSubmit = check.valid && matches && !busy;

  useEffect(() => {
    if (!supabase) { setStage("invalid"); return; }
    // An existing session already counts: Supabase may have consumed the token
    // before this component mounted, in which case no event is coming.
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) setStage(s => (s === "waiting" ? "ready" : s));
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" || session) setStage(s => (s === "done" ? s : "ready"));
    });
    // A link that is expired, already used, or hand-typed produces no session at
    // all. Say so rather than showing a form that cannot work.
    const timer = setTimeout(() => setStage(s => (s === "waiting" ? "invalid" : s)), 6000);
    return () => { sub.subscription.unsubscribe(); clearTimeout(timer); };
  }, []);

  const submit = async () => {
    if (!supabase) return;
    setError(null);
    if (!check.valid) { setError("Your password doesn't meet all the requirements below."); return; }
    if (!matches) { setError("The two passwords don't match."); return; }
    setBusy(true);
    try {
      const { error: err } = await supabase.auth.updateUser({ password: pw });
      if (err) throw err;
      setStage("done");
    } catch (e) {
      setError(passwordErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const heading = HEADING[stage];

  return (
    <PfRoot className="flex min-h-screen items-center justify-center bg-pf-primary px-4 py-12 text-pf-primary-fg">
      <div className="flex w-full max-w-md flex-col gap-8">
        <div className="flex flex-col items-center gap-4 text-center">
          <BrandMark size="md" />
          <div className="flex flex-col gap-1.5">
            <h1 className="font-display text-2xl font-semibold leading-tight text-pf-primary-fg md:text-3xl">{heading.title}</h1>
            <p className="text-sm text-white/75">{heading.description}</p>
          </div>
        </div>

        <Card as="section">
          {stage === "waiting" && (
            <p role="status" className="flex items-center justify-center gap-2 text-sm text-pf-ink-muted">
              <Spinner size="sm" label="" /> Checking your link…
            </p>
          )}

          {stage === "invalid" && (
            <Button asChild size="lg" className="w-full">
              <Link to="/links">Back to sign in</Link>
            </Button>
          )}

          {stage === "done" && (
            <Button asChild size="lg" className="w-full">
              <Link to="/links">Open recruit links</Link>
            </Button>
          )}

          {stage === "ready" && (
            <form className="flex flex-col gap-4" onSubmit={e => { e.preventDefault(); if (canSubmit) void submit(); }}>
              <Field label="New password">
                <Input
                  id="reset-password"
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
                  id="reset-confirm"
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
                {busy ? "Saving" : <><KeyRound aria-hidden="true" /> Save new password</>}
              </Button>
            </form>
          )}
        </Card>
      </div>
    </PfRoot>
  );
};

export default ResetPassword;
