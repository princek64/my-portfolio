"use client";

import Image from "next/image";
import { LazyMotion, MotionConfig, domAnimation } from "motion/react";
import CostumeCoin from "./CostumeCoin";
import { OUTFIT_NAMES } from "./outfits";
import { useCostumeLogo } from "./useCostumeLogo";
import "./costume-theme.css";

/**
 * The outfit's box over the logo file, as percentages. Measured from the slice in
 * the file: the slice plus its margin. Copied from the Community Christmas site.
 */
const SLICE_IN_LOGO = "absolute top-[15.22%] left-[32.26%] w-[39.46%]";
/** The same box as fractions, for telling whether the pointer is over the slice itself. */
const SLICE = { left: 0.3226, top: 0.1522, width: 0.3946 } as const;

export default function MarmaladeLogo() {
  const { outfit, on, handlers, turn, turnedBack } = useCostumeLogo(SLICE);
  return (
    <LazyMotion features={domAnimation}>
      <MotionConfig reducedMotion="user">
        <div className="costume-theme flex flex-col items-center gap-4 rounded-xl bg-[#113444] px-6 py-10">
          <button
            type="button"
            aria-pressed={on}
            aria-label="Marmalade Trust logo. Hover or tap the orange slice to see it in a costume."
            className="relative block w-full max-w-[280px] cursor-pointer rounded-xl outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
            {...handlers}
          >
            <Image src="/playground/marmalade-logo.png" width={736} height={720} alt="" className="h-auto w-full" priority />
            {outfit ? (
              <CostumeCoin outfit={outfit} on={on} onTurn={turn} onTurnedBack={turnedBack} className={SLICE_IN_LOGO} />
            ) : null}
          </button>
          <p aria-hidden="true" className="font-mono text-xs text-white/70">
            {outfit && on ? `Wearing: ${OUTFIT_NAMES[outfit]}` : "Hover the orange slice (or tap it)"}
          </p>
        </div>
      </MotionConfig>
    </LazyMotion>
  );
}
