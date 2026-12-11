import * as React from "react";
import { parseMoney } from "@htl/proforma-core";
import { Input, type InputProps } from "./Input";

export interface MoneyInputProps
  extends Omit<InputProps, "value" | "defaultValue" | "onChange" | "type" | "inputMode" | "leading" | "align"> {
  /** Whole dollars. `0` shows as an empty field. */
  value: number;
  /** Called with the parsed value when the edit is committed (blur or Enter). */
  onChange: (value: number) => void;
}

const fmt = (n: number) => (n ? new Intl.NumberFormat("en-US").format(Math.round(n)) : "");

/**
 * A dollar field that understands shorthand ("48m", "480k", "1.5mm") and
 * commits on blur or Enter, never mid-keystroke, so derived numbers (file
 * count, the ledger) only react to finished input. Escape cancels the edit.
 * At rest it shows the value with separators; focused, the raw digits
 * selected for overtyping.
 */
export const MoneyInput = React.forwardRef<HTMLInputElement, MoneyInputProps>(
  ({ value, onChange, onFocus, onBlur, onKeyDown, ...props }, ref) => {
    const [draft, setDraft] = React.useState<string | null>(null);
    const cancelled = React.useRef(false);
    return (
      <Input
        ref={ref}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        enterKeyHint="done"
        leading="$"
        align="right"
        value={draft ?? fmt(value)}
        onFocus={e => {
          cancelled.current = false;
          setDraft(value ? String(Math.round(value)) : "");
          const el = e.currentTarget;
          // select() also focuses, so if focus has already moved on (a fast
          // Tab-Tab, a screen reader) the frame would drag it back here.
          requestAnimationFrame(() => {
            if (document.activeElement === el) el.select();
          });
          onFocus?.(e);
        }}
        onChange={e => setDraft(e.target.value)}
        onBlur={e => {
          if (!cancelled.current) {
            const next = parseMoney(e.currentTarget.value);
            if (next !== value) onChange(next);
          }
          setDraft(null);
          onBlur?.(e);
        }}
        onKeyDown={e => {
          if (e.key === "Enter") e.currentTarget.blur();
          if (e.key === "Escape") {
            cancelled.current = true;
            e.currentTarget.blur();
          }
          onKeyDown?.(e);
        }}
        {...props}
      />
    );
  },
);
MoneyInput.displayName = "MoneyInput";
