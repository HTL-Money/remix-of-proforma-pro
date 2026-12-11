import * as React from "react";
import { CalendarCheck, Mail } from "lucide-react";
import { isValidEmail } from "@htl/proforma-core";
import { cn } from "../cn";
import { Button, Callout, Field, Input } from "../primitives";

export interface SendRecapCardProps {
  /** Email the recap. Reject with an Error whose message the card shows inline. */
  onSend: (email: string) => Promise<void>;
  /** Shown after a successful send: a link to book a call. */
  bookingUrl?: string;
  bookingLabel?: string;
  /** When there is nothing to send yet, this replaces the form. */
  emptyReason?: React.ReactNode;
  className?: string;
}

/**
 * The recruit's one action: email themselves the recap. Inline, never a
 * dialog, so the number and the button sit together. The host does the
 * sending and decides what rides along.
 */
export function SendRecapCard({ onSend, bookingUrl, bookingLabel = "Book a call", emptyReason, className }: SendRecapCardProps) {
  const [email, setEmail] = React.useState("");
  const [sending, setSending] = React.useState(false);
  const [sentTo, setSentTo] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const submit = async () => {
    const to = email.trim();
    if (!isValidEmail(to)) {
      setError("That doesn't look like a valid email address.");
      return;
    }
    setError(null);
    setSending(true);
    try {
      await onSend(to);
      setSentTo(to);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSending(false);
    }
  };

  if (emptyReason) {
    return (
      <div className={cn("pf-border-t pf-border-border pf-pt-4", className)}>
        <Callout tone="neutral">{emptyReason}</Callout>
      </div>
    );
  }

  if (sentTo) {
    return (
      <div className={cn("pf-flex pf-flex-col pf-gap-3 pf-border-t pf-border-border pf-pt-4", className)}>
        <Callout tone="success" title="Recap sent">
          The full recap is on its way to <span className="pf-font-medium">{sentTo}</span>.
        </Callout>
        {bookingUrl ? (
          <Button asChild variant="accent" size="lg" className="pf-w-full sm:pf-w-auto sm:pf-self-start">
            <a href={bookingUrl} target="_blank" rel="noopener noreferrer">
              <CalendarCheck aria-hidden="true" /> {bookingLabel}
            </a>
          </Button>
        ) : null}
      </div>
    );
  }

  return (
    <form
      className={cn("pf-flex pf-flex-col pf-gap-3 pf-border-t pf-border-border pf-pt-4", className)}
      noValidate
      onSubmit={e => {
        e.preventDefault();
        void submit();
      }}
    >
      <Field label="Email me this recap" hint="The comparison, your production buckets and the full report, in your inbox." error={error ?? undefined}>
        <Input
          type="email"
          inputMode="email"
          autoComplete="email"
          value={email}
          placeholder="name@example.com"
          disabled={sending}
          onChange={e => {
            setEmail(e.target.value);
            setError(null);
          }}
        />
      </Field>
      <Button type="submit" variant="accent" size="lg" loading={sending} className="pf-w-full sm:pf-w-auto sm:pf-self-start">
        <Mail aria-hidden="true" /> {sending ? "Sending" : "Send recap"}
      </Button>
    </form>
  );
}
