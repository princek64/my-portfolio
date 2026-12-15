import type { ReactNode } from "react";

/** A small blue square, the same pixel as the favicon. */
export function PixelDot({ className = "" }: { className?: string }) {
  return <span aria-hidden="true" className={`inline-block h-[7px] w-[7px] shrink-0 bg-neutral-900 dark:bg-white ${className}`} />;
}

// A cat's face on a 9 by 8 grid. X is ink, a dot is a gap.
const CAT = [
  ".X.....X.",
  ".XX...XX.",
  ".XXXXXXX.",
  "XXXXXXXXX",
  "XX.XXX.XX",
  "XXXXXXXXX",
  ".XXX.XXX.",
  "..XXXXX..",
];
const CAT_PATH = CAT.flatMap((row, y) =>
  row.split("").map((c, x) => (c === "X" ? `M${x} ${y}h1v1h-1z` : "")),
).join("");

/**
 * The status line's marker: a small pixel cat face in the text colour, with
 * the eyes blinking every few seconds. Decoration only, and still with reduced motion.
 */
export function PixelCat({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 9 8"
      width="18"
      height="16"
      shapeRendering="crispEdges"
      className={`shrink-0 text-neutral-900 dark:text-white ${className}`}
    >
      <path d={CAT_PATH} fill="currentColor" />
      <path className="px-cat-blink" d="M2 4h1v1h-1zM6 4h1v1h-1z" fill="currentColor" />
    </svg>
  );
}

/** Section label in the pixel font, with the blue square in front. */
export function SectionLabel({ id, children, className = "mb-6" }: { id?: string; children: ReactNode; className?: string }) {
  return (
    <h2 id={id} className={`${className} flex items-center gap-2.5 font-pixel text-base font-medium tracking-[0.01em] text-neutral-600 dark:text-neutral-400`}>
      <PixelDot />
      {children}
    </h2>
  );
}
