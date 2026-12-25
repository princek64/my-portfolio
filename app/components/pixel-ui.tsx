import type { ReactNode } from "react";

/** A small square in the accent colour: black or white, or the glaze on the pot. */
export function PixelDot({ className = "" }: { className?: string }) {
  return <span aria-hidden="true" className={`inline-block h-[7px] w-[7px] shrink-0 bg-accent transition-colors duration-500 ${className}`} />;
}

/** Section label in the pixel font, with the square in front. */
export function SectionLabel({ id, children, className = "mb-6" }: { id?: string; children: ReactNode; className?: string }) {
  return (
    <h2 id={id} className={`${className} flex items-center gap-2.5 font-pixel text-base font-medium tracking-[0.01em] text-neutral-600 dark:text-neutral-400`}>
      <PixelDot />
      {children}
    </h2>
  );
}
