import { createContext, useContext } from "react";

export type PfTheme = "light" | "dark";

/**
 * The theme the nearest `<PfRoot>` set. Overlays rendered through a portal
 * (dialogs, selects, tooltips) land outside the root element, so they read
 * this to carry the `data-pf-theme` attribute with them.
 */
export const PfThemeContext = createContext<PfTheme>("light");

export function usePfTheme(): PfTheme {
  return useContext(PfThemeContext);
}
