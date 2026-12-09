import type { TargetAndTransition, Transition } from "motion/react";

// How the costume moves: the flip, and the parts growing out of it. Copied from the
// Community Christmas site, so it moves the same way.

type Flourish = {
  initial: TargetAndTransition;
  animate: TargetAndTransition;
  transition: Transition;
};

/**
 * The slice flipping over to show its costume, and back: a full half turn,
 * unhurried, on a spring that settles with a small overshoot (Prince 09/11:
 * the first one was too quick to see the flip).
 */
export const costumeTurn = { type: "spring", visualDuration: 0.75, bounce: 0.2 } as const;

/** When the flip has turned far enough for the costume's parts to start growing. */
const FLIP_LANDS = 0.5;

/**
 * A costume's part (a hat, antlers, a scarf) growing out of the slice as the
 * flip lands: from small, with a springy overshoot. No fade, which looked
 * muddy over the slice.
 */
export function costumePart(delay = 0) {
  return {
    initial: { scale: 0.4, y: 10 },
    animate: { scale: 1, y: 0 },
    transition: {
      type: "spring",
      stiffness: 520,
      damping: 14,
      mass: 0.6,
      delay: FLIP_LANDS + delay,
    },
  } as const;
}

/** Custard pouring over the pudding. */
export const pour: Flourish = {
  initial: { scaleY: 0 },
  animate: { scaleY: 1 },
  transition: { duration: 0.45, ease: [0.3, 0.8, 0.3, 1], delay: FLIP_LANDS },
};

/** The bauble swinging on its thread after it lands, then still. */
export const swing: Flourish = {
  initial: { rotate: 0 },
  animate: { rotate: [0, 7, -4, 2, 0] },
  transition: { duration: 1.6, ease: "easeInOut", delay: FLIP_LANDS + 0.1 },
};

/** Rudolph's nose: a red glow spreading out, twice. */
export const noseGlow: Flourish = {
  initial: { opacity: 0, scale: 0.8 },
  animate: { opacity: [0.55, 0], scale: [0.8, 1.8] },
  transition: { duration: 1.2, ease: "easeOut", delay: FLIP_LANDS + 0.15, repeat: 1 },
};
