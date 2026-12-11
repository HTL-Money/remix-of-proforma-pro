// @htl/proforma-ui — tokens, a Tailwind preset and React primitives for the
// Hometown Lending pro forma. Import the stylesheet once in the host:
//
//   import "@htl/proforma-ui/styles.css";
//
// and wrap what you render in <PfRoot>.

export { PfRoot, type PfRootProps } from "./PfRoot";
export { usePfTheme, PfThemeContext, type PfTheme } from "./theme";
export { cn } from "./cn";
export * from "./tokens";
export * from "./primitives";
export { DesignGallery } from "./DesignGallery";
