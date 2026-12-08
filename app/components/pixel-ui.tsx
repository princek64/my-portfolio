import type { ReactNode } from "react";

/** A small blue square, the same pixel as the favicon. */
export function PixelDot({ className = "" }: { className?: string }) {
  return <span aria-hidden="true" className={`inline-block h-[7px] w-[7px] shrink-0 bg-neutral-900 dark:bg-white ${className}`} />;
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

/** A row of small squares instead of a plain line. */
export function PixelRule({ className = "my-14" }: { className?: string }) {
  return <div aria-hidden="true" className={`pixel-rule ${className}`} />;
}
