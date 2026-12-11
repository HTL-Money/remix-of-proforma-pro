// Shared by Input, Textarea and Select so the three fields look identical.
// Kept out of the component files so each of those only exports components.
export const inputClasses = {
  base: [
    "pf-flex pf-w-full pf-rounded pf-border pf-bg-surface pf-text-ink pf-shadow-sm",
    "pf-transition-colors pf-duration-150 pf-outline-none",
    "placeholder:pf-text-ink-subtle hover:pf-border-strong",
    "focus-visible:pf-border-primary focus-visible:pf-ring-2 focus-visible:pf-ring-primary/20",
    "disabled:pf-cursor-not-allowed disabled:pf-bg-surface-2 disabled:pf-opacity-60",
    "aria-[invalid=true]:pf-border-danger aria-[invalid=true]:focus-visible:pf-ring-danger/20",
  ].join(" "),
  // 16px on small screens so iOS does not zoom the page on focus.
  size: {
    sm: "pf-h-8 pf-px-2.5 pf-text-sm",
    md: "pf-h-10 pf-px-3 pf-text-base md:pf-text-sm",
    lg: "pf-h-12 pf-px-3.5 pf-text-lg",
  },
} as const;

export type InputSize = keyof typeof inputClasses.size;
