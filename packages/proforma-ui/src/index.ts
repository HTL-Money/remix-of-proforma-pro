// @htl/proforma-ui — tokens, a Tailwind preset, React primitives and the
// calculator for the Hometown Lending pro forma. Import the stylesheet once
// in the host:
//
//   import "@htl/proforma-ui/styles.css";
//
// and wrap what you render in <PfRoot>. The /design gallery is a separate
// entry (`@htl/proforma-ui/gallery`) so it stays out of a host's bundle.

export { PfRoot, type PfRootProps } from "./PfRoot";
export { cn } from "./cn";
export * from "./tokens";
export * from "./primitives";
export * from "./calculator";
