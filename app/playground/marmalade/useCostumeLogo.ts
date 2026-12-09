"use client";

import { useRef, useState, type FocusEvent, type PointerEvent } from "react";
import { nextOutfit, type Outfit } from "./outfits";

// The logo's costume, as on the Community Christmas site (hover the slice and it
// flips over to a costume, move off and it flips back; each visit brings the next
// one). On the live site this only runs from 1 December to Twelfth Night. Here it is
// always on, and a tap works too, since a phone has no hover.

/** Where the slice sits in the logo's box, as fractions of its width and height. */
export type SliceBox = { left: number; top: number; width: number };

/** Whether a pointer is over the round slice (with its rim), not the words or margin. */
function overSlice(event: PointerEvent<HTMLElement>, slice: SliceBox) {
  const box = event.currentTarget.getBoundingClientRect();
  const size = slice.width * box.width;
  const x = box.left + slice.left * box.width + size / 2;
  const y = box.top + slice.top * box.height + size / 2;
  return Math.hypot(event.clientX - x, event.clientY - y) <= size * 0.53;
}

export function useCostumeLogo(slice: SliceBox) {
  const [upNext, setUpNext] = useState<Outfit>("santa");
  const [outfit, setOutfit] = useState<Outfit | null>(null);
  const [on, setOn] = useState(false);
  /** The flip's angle: past 90 degrees the costume faces the viewer. */
  const angle = useRef(0);
  /** Whether a costume is wanted right now, so a late "flipped back" can't take a new one away. */
  const wanted = useRef(false);

  const putOn = () => {
    if (on) return;
    wanted.current = true;
    setOn(true);
    // Coming back while the costume still faces you mid-flip keeps it.
    if (outfit && angle.current > 90) return;
    setOutfit(upNext);
    setUpNext(nextOutfit(upNext));
  };
  const takeOff = () => {
    wanted.current = false;
    if (on) setOn(false);
  };
  const follow = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType !== "mouse") return;
    if (overSlice(event, slice)) putOn();
    else takeOff();
  };

  return {
    outfit,
    on,
    turn: (degrees: number) => {
      angle.current = degrees;
    },
    turnedBack: () => {
      if (!wanted.current) setOutfit(null);
    },
    handlers: {
      onPointerEnter: follow,
      onPointerMove: follow,
      // A finger lifting also "leaves", right after a tap, so only a mouse counts here.
      onPointerLeave: (event: PointerEvent<HTMLElement>) => {
        if (event.pointerType === "mouse") takeOff();
      },
      // A phone has no hover, so a tap flips it, and a second tap flips it back.
      onPointerUp: (event: PointerEvent<HTMLElement>) => {
        if (event.pointerType === "mouse") return;
        if (on) takeOff();
        else putOn();
      },
      onFocus: (event: FocusEvent) => {
        if (event.target.matches(":focus-visible")) putOn();
      },
      onBlur: takeOff,
    },
  };
}
