"use client";

import Image from "next/image";
import { m } from "motion/react";
import { cn } from "./cn";
import { costumeTurn } from "./presets";
import type { Outfit } from "./outfits";
import FestiveOutfit from "./FestiveOutfit";

/**
 * The logo file placed so that its slice fills the cube's front face (the
 * face is SLICE_IN_LOGO's box): the logo is 1 / 0.3946 of the face wide, and
 * starts 32.26% / 0.3946 to the left and 15.22% × (720 / 736) / 0.3946 above.
 */
const LOGO_AROUND_SLICE = { width: "253.4%", left: "-81.75%", top: "-37.73%" } as const;

/** Half the slice's thickness, in cqw (hundredths of the face's own width). */
const HALF = 6;
const FRONT = { transform: `translateZ(${HALF}cqw)` } as const;
const BACK = { transform: `rotateY(180deg) translateZ(${HALF}cqw)` } as const;
/**
 * The rind round the edge: thin discs stacked through the slice's thickness,
 * kept just inside the two faces (a disc at a face's own depth flickers
 * through it) and a little narrower than a costume, so it never shows as a
 * grey ring round one.
 */
const RIND = Array.from({ length: 9 }, (_, i) => -(HALF - 0.6) + (i * 2 * (HALF - 0.6)) / 8);
const FACE = "absolute inset-0 [backface-visibility:hidden]";

/**
 * The slice as a thick disc, like a real orange slice (after Vercel's icon,
 * which turns like a little box, Prince 09/11): its front is the logo's own
 * slice, its back the costume, and its rind shows round the edge as it turns.
 * While `on`, it flips over on a soft spring; then it flips back, and
 * `onTurnedBack` says the plain logo is showing again. A navy disc behind it
 * hides the logo's slice while it turns.
 */
export default function CostumeCoin({
  outfit,
  on,
  onTurn,
  onTurnedBack,
  className,
}: {
  outfit: Outfit;
  on: boolean;
  /** The flip's angle as it moves, so a quick return knows which face is showing. */
  onTurn: (degrees: number) => void;
  onTurnedBack: () => void;
  className?: string;
}) {
  return (
    <div
      aria-hidden
      className={cn(
        "pointer-events-none aspect-square [container-type:inline-size] [perspective:400cqw]",
        className,
      )}
    >
      <div className="absolute -inset-[4.5%] rounded-full bg-[#113444]" />
      <m.div
        className="absolute inset-0 [transform-style:preserve-3d]"
        initial={{ rotateY: 0 }}
        animate={{ rotateY: on ? 180 : 0 }}
        transition={costumeTurn}
        onUpdate={(latest: { rotateY?: number | string }) => onTurn(Number(latest.rotateY ?? 0))}
        onAnimationComplete={(done: { rotateY?: number }) => {
          if (done.rotateY === 0) onTurnedBack();
        }}
      >
        {RIND.map((z) => (
          <div
            key={z}
            className="absolute inset-[1.5%] rounded-full bg-[#c9ced1]"
            style={{ transform: `translateZ(${z}cqw)` }}
          />
        ))}
        <div className={FACE} style={FRONT}>
          <div className="absolute inset-0 [clip-path:circle(53%)]">
            <Image
              src="/playground/marmalade-logo.png"
              width={736}
              height={720}
              alt=""
              className="absolute h-auto max-w-none"
              style={LOGO_AROUND_SLICE}
            />
          </div>
        </div>
        <div className={FACE} style={BACK}>
          <FestiveOutfit outfit={outfit} className="size-full" />
        </div>
      </m.div>
    </div>
  );
}
