import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// tailwind-merge has to know the prefix, or `cn("pf-p-2", "pf-p-4")` keeps
// both and the cascade, not the caller, decides.
const twMerge = extendTailwindMerge({ prefix: "pf-" });

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
