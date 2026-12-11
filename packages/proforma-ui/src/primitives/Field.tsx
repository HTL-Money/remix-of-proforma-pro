import * as React from "react";
import { cn } from "../cn";

export interface LabelProps extends React.LabelHTMLAttributes<HTMLLabelElement> {
  required?: boolean;
}

export const Label = React.forwardRef<HTMLLabelElement, LabelProps>(({ className, required, children, ...props }, ref) => (
  <label ref={ref} className={cn("pf-inline-flex pf-items-baseline pf-gap-1 pf-text-sm pf-font-medium pf-text-ink", className)} {...props}>
    {children}
    {required ? (
      <span aria-hidden="true" className="pf-text-danger">
        *
      </span>
    ) : null}
  </label>
));
Label.displayName = "Label";

export interface FieldProps {
  label: React.ReactNode;
  /** Shown under the control in muted text. */
  hint?: React.ReactNode;
  /** Replaces the hint, marks the control invalid, and is announced. */
  error?: React.ReactNode;
  required?: boolean;
  /** Something small on the label row's right edge (a reset link, a unit toggle). */
  labelAction?: React.ReactNode;
  /** Exactly one control. It receives `id`, `aria-describedby` and `aria-invalid`. */
  children: React.ReactElement;
  className?: string;
  id?: string;
}

/**
 * Label + control + hint/error, wired for assistive tech: the label points at
 * the control, the hint or error is in `aria-describedby`, and an error sets
 * `aria-invalid` so the control draws its red state.
 */
export function Field({ label, hint, error, required, labelAction, children, className, id: idProp }: FieldProps) {
  const autoId = React.useId();
  const id = idProp ?? children.props.id ?? `pf-field-${autoId}`;
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [error ? errorId : null, hint && !error ? hintId : null, children.props["aria-describedby"] ?? null]
    .filter(Boolean)
    .join(" ");
  const control = React.cloneElement(children, {
    id,
    "aria-describedby": describedBy || undefined,
    "aria-invalid": error ? true : children.props["aria-invalid"],
    required: required ?? children.props.required,
  });
  return (
    <div className={cn("pf-flex pf-flex-col pf-gap-1.5", className)}>
      <div className="pf-flex pf-items-baseline pf-justify-between pf-gap-3">
        <Label htmlFor={id} required={required}>
          {label}
        </Label>
        {labelAction ? <span className="pf-text-xs pf-text-ink-subtle">{labelAction}</span> : null}
      </div>
      {control}
      {error ? (
        <p id={errorId} role="alert" className="pf-text-xs pf-text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="pf-text-xs pf-text-ink-subtle">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
