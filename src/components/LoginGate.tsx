import { useState } from "react";
import { LogIn } from "lucide-react";
import { Button, Callout, Card, Field, Input, PfRoot } from "@htl/proforma-ui";
import { BrandMark } from "@/components/BrandMark";
import { toast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabaseClient";
import { CANONICAL_ORIGIN } from "@/lib/referral";
import { signInErrorMessage } from "@/lib/password";

export const LoginGate = () => {
  const { signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  const submit = async () => {
    if (!email.trim() || !password) {
      toast({ title: "Enter your email and password" });
      return;
    }
    setBusy(true);
    try {
      await signIn(email.trim(), password);
    } catch (e) {
      toast({ title: "Sign-in failed", description: signInErrorMessage(e), variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  // Self-service reset so nobody waits on an administrator to get back in.
  // The confirmation is deliberately identical whether or not the address has an
  // account — otherwise this form doubles as a way to discover who works here.
  // Any failure is reported the same way for the same reason; the real error goes
  // to the console for us, not to the visitor.
  const sendReset = async () => {
    const addr = email.trim();
    if (!addr) { toast({ title: "Enter your email address first" }); return; }
    if (!supabase) return;
    setBusy(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(addr, {
        redirectTo: `${CANONICAL_ORIGIN}/reset`,
      });
      if (error) console.warn("Password reset request failed:", error.message);
    } catch (e) {
      console.warn("Password reset request threw:", e);
    } finally {
      setBusy(false);
      setResetSent(true);
    }
  };

  return (
    <PfRoot className="flex min-h-screen items-center justify-center bg-pf-primary px-4 py-12 text-pf-primary-fg">
      <div className="flex w-full max-w-md flex-col gap-8">
        <div className="flex flex-col items-center gap-4 text-center">
          <BrandMark size="lg" />
          <div className="flex flex-col gap-1.5">
            <p className="text-2xs font-semibold uppercase tracking-[0.12em] text-white/60">Hometown Lending</p>
            <h1 className="font-display text-3xl font-semibold leading-tight text-pf-primary-fg md:text-4xl">LO Pro Forma</h1>
            <p className="text-sm text-white/75">Sign in to continue.</p>
          </div>
        </div>
        <Card as="section">
          <form className="flex flex-col gap-4" onSubmit={e => { e.preventDefault(); void submit(); }}>
            <Field label="Email">
              <Input
                type="email"
                autoComplete="email"
                autoFocus
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="you@hometownlend.com"
                disabled={busy}
              />
            </Field>
            <Field label="Password">
              <Input
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                disabled={busy}
              />
            </Field>
            <Button type="submit" size="lg" loading={busy} className="w-full">
              {busy ? "Signing in" : <><LogIn aria-hidden="true" /> Sign in</>}
            </Button>
            {resetSent ? (
              <Callout tone="neutral" role="status">
                If that address has an account, a reset link is on its way. The link is
                single-use and expires, so use it soon.
              </Callout>
            ) : (
              <div className="text-center">
                <Button variant="link" size="sm" onClick={() => void sendReset()} disabled={busy}>
                  Forgot your password?
                </Button>
              </div>
            )}
          </form>
        </Card>
      </div>
    </PfRoot>
  );
};
