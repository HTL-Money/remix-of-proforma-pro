import { cn } from "@/lib/utils";

const SIZES = {
  sm: "h-12 w-12 p-1.5",
  md: "h-20 w-20 p-2",
  lg: "h-28 w-28 p-3 sm:h-36 sm:w-36",
} as const;

/**
 * The brand artwork (public/htl-logo.png): navy and grey on white, so it sits
 * on a white tile wherever the background is navy.
 */
export const BrandMark = ({ size = "md", className }: { size?: keyof typeof SIZES; className?: string }) => (
  <div className={cn("flex shrink-0 items-center justify-center rounded-lg bg-white shadow-sm", SIZES[size], className)}>
    <img
      src="/htl-logo.png"
      alt="Hometown Lending"
      className="h-full w-full object-contain"
      onError={e => {
        // Hide the tile rather than show a broken-image icon, but never
        // silently: a missing logo shipped unnoticed once.
        console.error("HTL logo failed to load: /htl-logo.png");
        (e.currentTarget.parentElement as HTMLElement).style.display = "none";
      }}
    />
  </div>
);
