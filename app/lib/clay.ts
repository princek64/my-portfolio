// The pot in the Playground. You shape it, and its shape sets the page's design tokens.
// No React and no DOM in here, so tests/clay.test.mjs can check it on its own.
// app/lib/clay-wheel.ts turns the wheel and listens to your hands.

/** The pot's side, foot to rim, as this many radii. 1 is as wide as the wheel allows. */
export const ROWS = 64;
export const TOP = ROWS - 1;
export const MIN_R = 0.14;
export const MAX_R = 0.96;
export const MIN_H = 0.5;
export const MAX_H = 1;
/** How tall the tallest pot is, in radii of the widest. */
export const TALL = 2.18;

/** `h` is the height. 1 is as tall as it goes. */
export type Pot = { r: number[]; h: number };

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
export const copy = (pot: Pot): Pot => ({ r: [...pot.r], h: pot.h });

/** A smooth side through a few points: [height from 0 to 1, radius]. */
export function outline(points: [number, number][]): number[] {
  const at = (n: number) => points[clamp(n, 0, points.length - 1)];
  return Array.from({ length: ROWS }, (_, i) => {
    const t = i / TOP;
    let k = 0;
    while (k < points.length - 2 && t > points[k + 1][0]) k++;
    const [t1, p1] = at(k);
    const [t2, p2] = at(k + 1);
    const u = clamp((t - t1) / (t2 - t1), 0, 1);
    const p0 = at(k - 1)[1];
    const p3 = at(k + 2)[1];
    const v = 0.5 * (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (3 * p1 - p0 - 3 * p2 + p3) * u * u * u);
    return clamp(v, MIN_R, MAX_R);
  });
}

/** How every pot starts, and the tube it's pulled up into before it gets a shape. */
export const LUMP: Pot = { r: outline([[0, 0.62], [0.35, 0.66], [0.7, 0.5], [1, 0.2]]), h: 0.5 };
export const TUBE: Pot = { r: outline([[0, 0.5], [0.5, 0.44], [1, 0.42]]), h: 0.9 };

export const FORMS: { name: string; pot: Pot }[] = [
  { name: "Vase", pot: { r: outline([[0, 0.42], [0.25, 0.68], [0.5, 0.6], [0.78, 0.32], [0.9, 0.29], [1, 0.38]]), h: 0.86 } },
  { name: "Moon jar", pot: { r: outline([[0, 0.34], [0.25, 0.74], [0.52, 0.9], [0.78, 0.74], [0.95, 0.4], [1, 0.4]]), h: 0.8 } },
  { name: "Cylinder", pot: { r: outline([[0, 0.48], [0.5, 0.48], [1, 0.48]]), h: 0.76 } },
  { name: "Bowl", pot: { r: outline([[0, 0.3], [0.14, 0.34], [0.5, 0.74], [1, 0.94]]), h: 0.5 } },
];

/**
 * Press or pull the clay at one height towards a radius. The clay near it comes along, and gets smoothed
 * a little, the way wet clay does. Call it once a frame while someone holds on: once the clay is where
 * the hand is, it stops moving.
 */
export function press(pot: Pot, row: number, target: number, force: number, spread = 9) {
  const before = [...pot.r];
  const at = Math.round(clamp(row, 0, TOP));
  const push = (clamp(target, MIN_R, MAX_R) - before[at]) * force;
  const wet = Math.min(0.4, Math.abs(push) * 12);
  for (let i = 0; i < ROWS; i++) {
    const near = Math.exp(-(((i - at) / spread) ** 2));
    const level = i === at ? before[i] : (before[Math.max(0, i - 1)] + before[Math.min(TOP, i + 1)]) / 2;
    pot.r[i] = clamp(before[i] + (level - before[i]) * near * wet + push * near, MIN_R, MAX_R);
  }
}

/** Where the side would be with no belly: a straight line from foot to rim. */
const straight = (pot: Pot, row: number) => pot.r[0] + ((pot.r[TOP] - pot.r[0]) * row) / TOP;

/** How far the side swells past straight at one height. */
export const swellAt = (pot: Pot, row: number) => pot.r[row] - straight(pot, row);

/** The belly's own shape, 1 at `row`. A straight side has none, so it gets a plain round one. */
export function bellyOf(pot: Pot, row: number) {
  const full = swellAt(pot, row);
  const round = (i: number) => Math.sin((i / TOP) * Math.PI) / Math.sin((row / TOP) * Math.PI);
  return pot.r.map((_, i) => (full > 0.04 ? swellAt(pot, i) / full : round(i)));
}

/** Let that belly out or in. 0 is a straight side. */
export function swell(pot: Pot, belly: number[], full: number) {
  const side = pot.r.map((_, i) => straight(pot, i));
  belly.forEach((b, i) => (pot.r[i] = clamp(side[i] + b * full, MIN_R, MAX_R)));
}

/** The steepest a side can go outwards on the way up, and inwards. Near the wheel it can only flare a little. */
const OUT = 1.25;
const inAt = (row: number) => 0.35 + 1.05 * clamp((row / TOP - 0.15) / 0.3, 0, 1);
/** How sharp a corner in the side can be. */
const BEND = 1.25;
export const FOOT = [0.26, 0.62] as const;
/** The thinnest a stem can be, as a share of what it holds up. */
const STEM = 0.3;
/** The smallest rim you can leave on a finished pot. Any tighter and the cat's head doesn't fit through. */
export const RIM = 0.31;

/**
 * What wet clay won't do: stick out like a shelf, balance on a thin stem or lie flat on the wheel. Past that,
 * the pull is shared with the clay next to it, so a hard one brings more along. The ready-made pots
 * are all inside these limits, so it leaves them alone.
 */
export function settle(pot: Pot, rim = 0) {
  const { r } = pot;
  const step = (pot.h * TALL) / TOP;
  // It all has to stand on the foot, and there's only so far you can get from there.
  let [least, most]: readonly number[] = FOOT;
  for (let i = 0; i < ROWS; i++) {
    r[i] = clamp(r[i], least, most);
    least -= inAt(i) * step;
    most += OUT * step;
  }
  // The smallest side that covers this one and keeps to the limits, and the largest that fits inside it.
  const over = [...r];
  const under = [...r];
  for (let i = 1; i < ROWS; i++) {
    over[i] = Math.max(over[i], over[i - 1] - inAt(i - 1) * step);
    under[i] = Math.min(under[i], under[i - 1] + OUT * step);
  }
  for (let i = TOP - 1; i >= 0; i--) {
    over[i] = Math.max(over[i], over[i + 1] - OUT * step);
    under[i] = Math.min(under[i], under[i + 1] + inAt(i) * step);
  }
  for (let i = 0; i < ROWS; i++) r[i] = clamp((over[i] + under[i]) / 2, MIN_R, MAX_R);
  let load = 0;
  for (let i = TOP; i >= 0; i--) {
    load = Math.max(load, r[i]);
    r[i] = Math.max(r[i], load * STEM);
  }
  // The neck can be thinner than the rim, as long as it opens out in time.
  const open = () => r.forEach((v, i) => (r[i] = Math.max(v, rim - OUT * step * (TOP - i))));
  open();
  // Fingers don't leave sharp corners.
  for (let pass = 0; pass < 6; pass++) {
    for (let i = 1; i < TOP; i++) {
      const bend = (r[i - 1] + r[i + 1]) / 2 - r[i];
      const most = (BEND * step) / 2;
      if (Math.abs(bend) > most) r[i] += (bend - Math.sign(bend) * most) * 0.6;
    }
  }
  open();
}

/** One frame of a hand on the clay. When the clay under it can't come any closer, all of it holds still. */
export function pull(pot: Pot, row: number, target: number, force: number, spread?: number) {
  const before = [...pot.r];
  const at = Math.round(clamp(row, 0, TOP));
  const off = () => Math.abs(clamp(target, MIN_R, MAX_R) - pot.r[at]);
  const was = off();
  press(pot, row, target, force, spread);
  settle(pot, RIM);
  if (was - off() > 0.0004) return;
  pot.r = before;
  settle(pot, RIM);
}

/** Set a pot part of the way from one to another. */
export function mix(pot: Pot, from: Pot, to: Pot, amount: number) {
  for (let i = 0; i < ROWS; i++) pot.r[i] = from.r[i] + (to.r[i] - from.r[i]) * amount;
  pot.h = from.h + (to.h - from.h) * amount;
}

export type Tokens = {
  /** Corners, in px, on the big cards. Smaller things get a share of it. */
  corner: number;
  /** The headline, in px. */
  type: number;
  /** The gap between sections, in px. */
  gap: number;
  /** How far things have moved at 13 even moments, from 0 to 1. */
  curve: number[];
  /** The same as CSS. */
  ease: string;
  /** The same in words. */
  feel: string;
  /** The row where the belly swells most. Its handle sits there. */
  belly: number;
};

/** The smallest and largest each one can be. */
export const LIMITS = { corner: [0, 36], type: [44, 72], gap: [56, 128] } as const;

const STEPS = 12;

/**
 * What the pot does to the site. The belly sets the corners, the height sets the headline, the rim
 * sets the gaps. Motion comes from the whole outline: the wider the pot, the faster things move at
 * that moment. So a cylinder is linear, a bowl eases in, a vase eases out and a moon jar does both.
 */
export function tokensOf(pot: Pot): Tokens {
  let belly = Math.round(TOP * 0.4);
  let full = 0;
  pot.r.forEach((_, i) => {
    const out = swellAt(pot, i);
    if (out > Math.max(full, 0.005)) {
      full = out;
      belly = i;
    }
  });
  const room = pot.r.map((r) => r * r);
  const filled = [0];
  for (let i = 1; i < ROWS; i++) filled.push(filled[i - 1] + (room[i - 1] + room[i]) / 2);
  const curve = Array.from({ length: STEPS + 1 }, (_, i) => {
    const at = (i / STEPS) * TOP;
    const k = Math.min(TOP - 1, Math.floor(at));
    return Math.round(((filled[k] + (filled[k + 1] - filled[k]) * (at - k)) / filled[TOP]) * 100) / 100;
  });
  return {
    corner: Math.round(clamp(full * 71, 0, LIMITS.corner[1])),
    type: Math.round(LIMITS.type[0] + clamp((pot.h - MIN_H) / (MAX_H - MIN_H), 0, 1) * (LIMITS.type[1] - LIMITS.type[0])),
    gap: Math.round(clamp(80 + (pot.r[TOP] - 0.38) * (pot.r[TOP] < 0.38 ? 343 : 133), ...LIMITS.gap)),
    curve,
    ease: `linear(${curve.join(", ")})`,
    feel: feelOf(curve),
    belly,
  };
}

function feelOf(curve: number[]) {
  const [quarter, half, most] = [curve[3], curve[6], curve[9]];
  if (Math.max(...curve.map((v, i) => Math.abs(v - i / STEPS))) < 0.04) return "linear";
  if (half > 0.57) return "eases out";
  if (half < 0.43) return "eases in";
  return quarter < 0.25 && most > 0.75 ? "eases in and out" : "lingers in the middle";
}

/** Where something is on the curve at a moment from 0 to 1. */
export function along(curve: number[], t: number) {
  const at = clamp(t, 0, 1) * STEPS;
  const k = Math.min(STEPS - 1, Math.floor(at));
  return curve[k] + (curve[k + 1] - curve[k]) * (at - k);
}

// ─── Glazes ───────────────────────────────────────────────────────────────

export type Glaze = {
  name: string;
  /** Dark to light. */
  hex: string[];
  /** The same, packed for the canvas. */
  tones: Uint32Array;
  /** The accent on a light page, under white text, and on a dark page, under black text. */
  accent: string;
  lit: string;
  /** What it does where it's thin, on the lip: lighter or darker. */
  thin: number;
  /** Iron spots, as a share of the surface. */
  speck: number;
};

/** Colours are packed the way canvas pixels are stored, so drawing a pixel is one write. */
export const packed = (...hex: string[]) =>
  Uint32Array.from(hex, (h) => {
    const n = parseInt(h.slice(1), 16);
    return (255 << 24) | ((n & 255) << 16) | (n & 0xff00) | (n >> 16);
  });

const glaze = (name: string, accent: string, lit: string, thin: number, speck: number, ...hex: string[]): Glaze => ({ name, accent, lit, thin, speck, hex, tones: packed(...hex) });

export const GLAZES: Glaze[] = [
  glaze("Kaki", "#a8451f", "#e8935f", -0.24, 0.012, "#4a1c10", "#8a3a20", "#c05a33", "#e08a5c", "#f9d0ae"),
  glaze("Celadon", "#2c6350", "#9acbb1", 0.2, 0.004, "#12352c", "#2c6350", "#5b9a80", "#9acbb1", "#e2f5e6"),
  glaze("Cobalt", "#2f49cf", "#93a6ff", 0.24, 0, "#0c1550", "#1d2fa0", "#3b57e0", "#8297f7", "#dfe5ff"),
  glaze("Tenmoku", "#5c2e1c", "#d0844a", 0.42, 0, "#0d0807", "#2c1712", "#5c2e1c", "#a35a2c", "#efb067"),
];
