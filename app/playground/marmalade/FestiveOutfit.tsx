"use client";

import { useId } from "react";
import { cn } from "./cn";
import type { Outfit } from "./outfits";
import { COSTUMES, PaintDefs, paintUrl } from "./costumes";

/**
 * One costume, drawn in the slice's own 240 × 240 box: place this SVG exactly
 * over the slice and it covers it. A new costume remounts (its `key`), so its
 * parts (a hat, antlers, a scarf) drop on again. Decoration only: hidden from
 * screen readers, and it never catches a tap.
 */
export default function FestiveOutfit({
  outfit,
  className,
}: {
  outfit: Outfit;
  className?: string;
}) {
  const id = `costume-${useId().replace(/[^\w-]/g, "")}`;
  const Costume = COSTUMES[outfit];
  return (
    <svg
      viewBox="0 0 240 240"
      overflow="visible"
      aria-hidden
      focusable="false"
      className={cn("pointer-events-none", className)}
    >
      <PaintDefs id={id} />
      <g key={outfit} data-festive-outfit={outfit}>
        <Costume paint={paintUrl(id)} />
      </g>
    </svg>
  );
}
