// The pot on the home page. You shape it, and its shape sets the site's design tokens.
// No React and no DOM in here, so tests/clay.test.mjs can check it on its own.
// app/lib/clay-wheel.ts turns the wheel and listens to your hands.

/** The pot's side, foot to rim, as this many radii. 1 is as wide as the wheel allows. */
export const ROWS = 64;
export const TOP = ROWS - 1;
export const MIN_R = 0.14;
export const MAX_R = 0.96;
export const MIN_H = 0.5;
export const MAX_H = 1;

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
export const LIMITS = { corner: [0, 36], type: [44, 72], gap: [48, 128] } as const;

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
    gap: Math.round(clamp(LIMITS.gap[0] + (pot.r[TOP] - MIN_R) * 133, ...LIMITS.gap)),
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

/** Colours are packed the way canvas pixels are stored, so drawing a pixel is one write. */
const pack = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return ((255 << 24) | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0;
};

export type Glaze = {
  name: string;
  /** Dark to light. */
  hex: string[];
  tones: number[];
  /** The accent on a light page, under white text, and on a dark page, under black text. */
  accent: string;
  lit: string;
};

const glaze = (name: string, accent: string, lit: string, ...hex: string[]): Glaze => ({ name, accent, lit, hex, tones: hex.map(pack) });

export const GLAZES: Glaze[] = [
  glaze("Kaki", "#a8451f", "#e8935f", "#4a1c10", "#8a3a20", "#c05a33", "#e08a5c", "#f9d0ae"),
  glaze("Celadon", "#2c6350", "#9acbb1", "#12352c", "#2c6350", "#5b9a80", "#9acbb1", "#e2f5e6"),
  glaze("Cobalt", "#2f49cf", "#93a6ff", "#0c1550", "#1d2fa0", "#3b57e0", "#8297f7", "#dfe5ff"),
  glaze("Tenmoku", "#5c2e1c", "#d0844a", "#0d0807", "#2c1712", "#5c2e1c", "#a35a2c", "#efb067"),
];
const RAW = ["#5b4335", "#8d6c58", "#b99480", "#d9bca9", "#f3e2d5"].map(pack);
const WHEEL = { light: ["#5c5c5c", "#b0b0b0", "#ececec"].map(pack), dark: ["#262626", "#5c5c5c", "#a8a8a8"].map(pack) };
const INK = { light: pack("#171717"), dark: pack("#fafafa") };
const FAINT = { light: pack("#a3a3a3"), dark: pack("#737373") };

// ─── Drawing ──────────────────────────────────────────────────────────────

// The same 8 by 8 dither the light and dark switch uses, as thresholds from 0 to 1.
const DITHER = Float32Array.from(
  [
    0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26,
    12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22,
    3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25,
    15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21,
  ],
  (n) => (n + 0.5) / 64,
);
const ditherAt = (x: number, y: number) => DITHER[((y & 7) << 3) | (x & 7)];

/** A shade between two tones, made by mixing pixels of both. */
function tone(tones: number[], x: number, y: number, light: number) {
  const last = tones.length - 1;
  if (light <= 0) return tones[0];
  if (light >= 1) return tones[last];
  const v = light * last;
  const k = v | 0;
  return v - k > ditherAt(x, y) ? tones[k + 1] : tones[k];
}

// A sine from a table. The pot asks for a few per pixel, and this keeps it quick on phones.
const SINE = Float32Array.from({ length: 256 }, (_, i) => Math.sin((i / 256) * Math.PI * 2));
const sine = (a: number) => SINE[Math.floor(a * 40.743665) & 255];

/** How far the camera looks down on the wheel. */
export const TILT = 0.2;
/** How much of the foot the glaze leaves bare. */
const BARE = 0.13;

/** Where the pot stands in a picture of this size, all in picture pixels. `top` is kept clear for the rim's measurement. */
export function standing(width: number, height: number, top: number) {
  const reach = Math.min(width * 0.34, (height - top) * 0.4);
  const floor = height - reach * TILT * 1.35 - 5;
  return { cx: width / 2, floor, reach, tallest: floor - reach * TILT - 3 - top };
}

/** Where it lies when it's on its side. */
export function lying(width: number, height: number) {
  const left = Math.round(width * 0.06);
  return { left, wide: width - left * 2, base: Math.round(height * 0.66), high: height * 0.5 };
}

export type Scene = {
  pot: Pot;
  /** The angle it has turned. */
  spin: number;
  glaze: Glaze;
  /** What was on it before this glaze. Nothing means bare clay. */
  under: Glaze | null;
  /** How far the glaze has run down, from 0 to 1. */
  pour: number;
  dark: boolean;
  top: number;
};

/** Draw the pot on its wheel. */
export function drawPot(px: Uint32Array, width: number, height: number, { pot, spin, glaze, under, pour, dark, top }: Scene) {
  px.fill(0);
  const { cx, floor, reach, tallest } = standing(width, height, top);
  const metal = dark ? WHEEL.dark : WHEEL.light;
  const put = (x: number, y: number, c: number) => {
    if (x >= 0 && y >= 0 && x < width && y < height) px[y * width + x] = c;
  };

  // The wheel: a disc with a thick edge, and grooves that catch the light as it turns.
  const wheel = reach * 1.08;
  const thick = Math.max(3, Math.round(reach * 0.07));
  const foot = pot.r[0] * reach;
  for (let y = Math.floor(floor - wheel * TILT); y <= floor + wheel * TILT + thick; y++) {
    for (let x = Math.floor(cx - wheel); x <= cx + wheel; x++) {
      const dx = (x + 0.5 - cx) / wheel;
      const dy = (y + 0.5 - floor) / (wheel * TILT);
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d <= 1) {
        const groove = sine(d * 34) * 0.12;
        const glint = Math.cos((Math.atan2(dy, dx) - spin) * 2) * 0.12;
        // The pot's shadow falls to the right, away from the light.
        const shadow = Math.hypot((x - cx - foot * 0.55) / (foot * 1.35), (y - floor - 1) / (foot * TILT * 1.5)) < 1 ? 0.5 : 0;
        put(x, y, tone(metal, x, y, 0.62 + groove + glint - dx * 0.16 - shadow));
      } else if (dx > -1 && dx < 1 && y > floor && y - floor <= Math.sqrt(1 - dx * dx) * wheel * TILT + thick) {
        put(x, y, tone(metal, x, y, 0.2 - dx * 0.2));
      }
    }
  }

  // The clay, one column at a time, foot to rim. Higher clay covers what's behind it.
  const tall = pot.h * tallest;
  const steps = Math.ceil(tall);
  const rows = Array.from({ length: steps + 1 }, (_, s) => {
    const share = s / steps;
    const k = Math.min(TOP - 1, Math.floor(share * TOP));
    const slope = ((pot.r[k + 1] - pot.r[k]) * reach * TOP) / tall;
    const flat = 1 / Math.sqrt(1 + slope * slope);
    return { share, r: (pot.r[k] + (pot.r[k + 1] - pot.r[k]) * (share * TOP - k)) * reach, up: share * tall, flat, ny: -slope * flat };
  });
  const edge = 1.25 + (BARE - 1.25) * pour; // how low the glaze has got
  const runs = 1 + (1 - pour) * 3; // it runs unevenly on the way down
  const widest = Math.max(...pot.r) * reach;
  for (let x = Math.floor(cx - widest); x <= cx + widest; x++) {
    const sx = x + 0.5 - cx;
    let above = -1;
    for (const { share, r, up, flat, ny } of rows) {
      if (sx >= r || sx <= -r) {
        above = -1;
        continue;
      }
      const front = Math.sqrt(r * r - sx * sx);
      const y = Math.round(floor - up + front * TILT);
      const nx = (sx / r) * flat;
      const nz = (front / r) * flat;
      const angle = Math.atan2(sx, front) - spin;
      const drip = sine(angle * 3) * 0.022 + sine(angle * 7 + 1) * 0.024;
      const line = edge + drip * runs;
      const on = share >= line ? glaze : under && share >= BARE + drip ? under : null;
      // Finger marks climb round the pot, so you can see it turn.
      const marks = sine(up * 0.62 + angle) * 0.045 + sine(angle * 5 + up * 0.09) * 0.025;
      const light = Math.max(0, nx * -0.56 + ny * 0.5 + nz * 0.66);
      const back = nx > 0.55 ? (nx - 0.55) * 0.35 : 0; // light bouncing up off the wheel
      let v = 0.1 + light * 0.74 + marks + back;
      if (on) {
        let shine = Math.max(0, nx * -0.42 + ny * 0.34 + nz * 0.84);
        shine *= shine;
        shine *= shine;
        shine *= shine;
        shine *= shine;
        v += shine * shine * 0.4;
        if (on === glaze && share < line + 0.025) v -= 0.22; // the thick lip where it stopped running
      }
      const tones = on ? on.tones : RAW;
      const from = above === -1 || y >= above ? y : above - 1;
      for (let yy = from; yy >= y; yy--) put(x, yy, tone(tones, x, yy, v));
      above = y;
    }
  }

  // The rim, and the dark inside it.
  const rim = pot.r[TOP] * reach;
  const lip = Math.max(1.6, reach * 0.035);
  const mouth = floor - tall;
  const wet = edge < 1 ? glaze.tones : under ? under.tones : RAW;
  for (let y = Math.floor(mouth - rim * TILT) - 1; y <= mouth + rim * TILT + 1; y++) {
    for (let x = Math.floor(cx - rim); x <= cx + rim; x++) {
      const dx = (x + 0.5 - cx) / rim;
      const dy = (y + 0.5 - mouth) / (rim * TILT);
      if (dx * dx + dy * dy > 1) continue;
      const inside = Math.hypot((x + 0.5 - cx) / (rim - lip), (y + 0.5 - mouth) / Math.max(1, rim * TILT - Math.max(1, lip * 0.5))) <= 1;
      put(x, y, tone(wet, x, y, inside ? 0.05 + Math.max(0, dx * 0.4 - dy * 0.22) : 0.8 - dx * 0.3));
    }
  }
}

/** Break a picture up into the dither pattern: 0 leaves it alone, 1 clears it. */
export function dissolve(px: Uint32Array, width: number, amount: number) {
  if (amount <= 0) return;
  for (let i = 0; i < px.length; i++) {
    if (px[i] && ditherAt(i % width, (i / width) | 0) < amount) px[i] = 0;
  }
}

export const smooth = (t: number) => t * t * (3 - 2 * t);

/** One side of the pot as it tips over: 0 is standing on the wheel, 1 is lying down, foot to the left. */
export function tipped(pot: Pot, width: number, height: number, top: number, amount: number): [number, number][] {
  const up = standing(width, height, top);
  const down = lying(width, height);
  const turn = (smooth(amount) * Math.PI) / 2;
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  return pot.r.map((r, i) => {
    const out = -r * up.reach;
    const high = (i / TOP) * pot.h * up.tallest;
    const x = up.cx + out * cos + high * sin;
    const y = up.floor + out * sin - high * cos;
    const settle = smooth(amount);
    return [x + (down.left + (i / TOP) * down.wide - x) * settle, y + (down.base - r * down.high - y) * settle];
  });
}

/**
 * Draw the pot on its side. Its outline is now a graph of speed over time. Under it, a square moves
 * at that speed, past marks that are one even beat apart: far apart where it's quick, close where it's slow.
 */
export function drawSide(px: Uint32Array, width: number, height: number, { pot, glaze, dark, top }: Scene, curve: number[], amount: number, beat: number) {
  if (amount <= 0) return;
  const ink = dark ? INK.dark : INK.light;
  const faint = dark ? FAINT.dark : FAINT.light;
  const dot = (x: number, y: number, size: number, c: number) => {
    for (let yy = Math.round(y); yy < Math.round(y) + size; yy++) {
      for (let xx = Math.round(x); xx < Math.round(x) + size; xx++) {
        if (xx >= 0 && yy >= 0 && xx < width && yy < height) px[yy * width + xx] = c;
      }
    }
  };
  const { left, wide, base, high } = lying(width, height);
  const here = clamp((amount - 0.55) / 0.45, 0, 1);

  // The body, filling in once the outline has nearly settled.
  if (here > 0) {
    for (let x = left; x < left + wide; x++) {
      const share = (x + 0.5 - left) / wide;
      const at = share * TOP;
      const k = Math.min(TOP - 1, Math.floor(at));
      const r = (pot.r[k] + (pot.r[k + 1] - pot.r[k]) * (at - k)) * high;
      const bare = share < BARE + sine(share * 90) * 0.004;
      for (let y = Math.round(base - r); y < base; y++) {
        if (ditherAt(x, y) > here) continue;
        const n = (base - y) / r;
        px[y * width + x] = tone(bare ? RAW : glaze.tones, x, y, 0.1 + n * 0.62 + (n > 0.68 && n < 0.8 && !bare ? 0.22 : 0));
      }
    }
  }

  // The outline.
  const points = tipped(pot, width, height, top, amount);
  for (let i = 1; i < points.length; i++) {
    const [x1, y1] = points[i - 1];
    const [x2, y2] = points[i];
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1))));
    for (let s = 0; s <= n; s++) dot(x1 + ((x2 - x1) * s) / n - 1, y1 + ((y2 - y1) * s) / n - 1, 2, ink);
  }
  if (amount < 1) return;

  // The marks, the square that runs past them, and the line that shows the moment on the pot.
  const track = base + Math.round(height * 0.075);
  for (const v of curve) for (let i = 0; i < 4; i++) dot(left + v * (wide - 1), track + i, 1, faint);
  const now = clamp(beat, 0, 1);
  const at = left + now * (wide - 1);
  const r = pot.r[Math.round(now * TOP)] * high;
  for (let y = Math.round(base - r) - 4; y < base + 2; y++) dot(at, y, 1, ink);
  dot(left + along(curve, now) * (wide - 1) - 4, track - 2, 8, dark ? glaze.tones[3] : glaze.tones[2]);
}
