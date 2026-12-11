import * as React from "react";
import { AlertTriangle, CheckCircle2, Info, OctagonAlert } from "lucide-react";
import { cn } from "../cn";

export type CalloutTone = "info" | "success" | "warning" | "danger" | "neutral";

export interface CalloutProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "title"> {
  tone?: CalloutTone;
  title?: React.ReactNode;
  /** Replaces the tone's default icon. `null` hides it. */
  icon?: React.ReactNode | null;
}

const TONE: Record<CalloutTone, { box: string; icon: React.ReactNode; role?: React.AriaRole }> = {
  info: { box: "pf-border-info/50 pf-bg-primary-soft pf-text-primary", icon: <Info className="pf-size-4" aria-hidden="true" /> },
  success: { box: "pf-border-accent/40 pf-bg-accent-soft pf-text-accent-hover", icon: <CheckCircle2 className="pf-size-4" aria-hidden="true" />, role: "status" },
  warning: { box: "pf-border-warning/40 pf-bg-warning-soft pf-text-warning", icon: <AlertTriangle className="pf-size-4" aria-hidden="true" /> },
  danger: { box: "pf-border-danger/40 pf-bg-danger-soft pf-text-danger", icon: <OctagonAlert className="pf-size-4" aria-hidden="true" />, role: "alert" },
  neutral: { box: "pf-border-border pf-bg-surface-2 pf-text-ink-muted", icon: <Info className="pf-size-4" aria-hidden="true" /> },
};

/** An inline notice. Plain text on a tinted surface; the colour says how urgent. */
export const Callout = React.forwardRef<HTMLDivElement, CalloutProps>(
  ({ tone = "info", title, icon, className, children, ...props }, ref) => {
    const t = TONE[tone];
    const glyph = icon === undefined ? t.icon : icon;
    return (
      <div
        ref={ref}
        role={props.role ?? t.role}
        className={cn("pf-flex pf-gap-3 pf-rounded-lg pf-border pf-px-4 pf-py-3 pf-text-sm pf-leading-snug", t.box, className)}
        {...props}
      >
        {glyph ? <span className="pf-mt-0.5 pf-shrink-0">{glyph}</span> : null}
        <div className="pf-min-w-0 pf-flex-1">
          {title ? <p className="pf-font-semibold">{title}</p> : null}
          {/* No opacity on the body: the warning tone sits at 4.7:1 on its
              soft background and any fade drops it under AA. */}
          {children ? <div className={cn(title && "pf-mt-0.5")}>{children}</div> : null}
        </div>
      </div>
    );
  },
);
Callout.displayName = "Callout";
