// Class strings shared by Dialog and AlertDialog so the two look identical.
// Kept out of the component files so they only export components.

export const overlayClasses = [
  // The overlay is also the scroll container that centres the panel, so a
  // tall dialog scrolls inside the viewport instead of being clipped.
  "pf-fixed pf-inset-0 pf-z-50 pf-grid pf-place-items-center pf-overflow-y-auto pf-bg-ink/50 pf-p-4",
  "data-[state=open]:pf-animate-fade-in data-[state=closed]:pf-animate-fade-out",
].join(" ");

export const panelClasses = [
  "pf-root pf-relative pf-w-full pf-rounded-lg pf-border pf-bg-surface pf-text-ink pf-shadow-lg pf-outline-none",
  "data-[state=open]:pf-animate-rise-in data-[state=closed]:pf-animate-fade-out",
].join(" ");

export const panelSizes = {
  sm: "pf-max-w-sm",
  md: "pf-max-w-lg",
  lg: "pf-max-w-2xl",
} as const;

export type PanelSize = keyof typeof panelSizes;

export const panelHeaderClasses = "pf-flex pf-flex-col pf-gap-1.5 pf-px-6 pf-pt-6 pf-pr-12";
export const panelTitleClasses = "pf-font-display pf-text-xl pf-font-semibold pf-leading-tight pf-text-primary";
export const panelDescriptionClasses = "pf-text-sm pf-text-ink-muted";
export const panelBodyClasses = "pf-px-6 pf-py-4";
export const panelFooterClasses =
  "pf-flex pf-flex-col-reverse pf-gap-2 pf-border-t pf-border-border pf-bg-surface-2 pf-px-6 pf-py-4 pf-rounded-b-lg sm:pf-flex-row sm:pf-justify-end";
export const panelCloseClasses = [
  "pf-absolute pf-right-3 pf-top-3 pf-inline-flex pf-size-8 pf-items-center pf-justify-center pf-rounded pf-text-ink-subtle",
  "pf-transition-colors hover:pf-bg-surface-2 hover:pf-text-ink pf-outline-none focus-visible:pf-ring-2 focus-visible:pf-ring-ring",
].join(" ");
