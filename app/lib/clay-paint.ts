// Draws the wheel, the pot and the light on them, one pixel at a time. No DOM in here, so it can be
// tested on its own. The steps before the wheel are in clay-raw.ts, and the kitten is in clay-cat.ts.
import { TALL, TOP, clamp, packed } from "./clay.ts";
import type { Glaze, Pot } from "./clay.ts";

export const RAW = packed("#3f2e25", "#735847", "#a68872", "#d2b8a4", "#f3e4d6");
const METAL = { light: packed("#36363a", "#6d6d73", "#a0a0a5", "#cbcbcf", "#f2f2f3"), dark: packed("#1f1f21", "#434347", "#77777c", "#a9a9ae", "#dcdce0") };
export const WOOD = { light: packed("#5e4a3b", "#92785f", "#bda184", "#dcc7ae", "#f2e6d6"), dark: packed("#2b221b", "#54443a", "#80695a", "#ab9483", "#d8c6b6") };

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
export const ditherAt = (x: number, y: number) => DITHER[((y & 7) << 3) | (x & 7)];

/** A shade between two tones, made by mixing pixels of both. */
export function tone(tones: Uint32Array, x: number, y: number, light: number) {
  const v = light <= 0 ? 0 : light >= 1 ? 3.999 : light * 4;
  const k = v | 0;
  return tones[v - k > DITHER[((y & 7) << 3) | (x & 7)] ? k + 1 : k];
}

// Sines and noise come from tables. The pot asks for several per pixel, and this keeps it quick on phones.
export const TAU = Math.PI * 2;
const SINE = Float32Array.from({ length: 1024 }, (_, i) => Math.sin((i / 1024) * TAU));
export const sine = (a: number) => SINE[Math.floor(a * 162.97466) & 1023];

export const hash = (x: number, y: number) => {
  const n = Math.imul((x * 374761393 + y * 668265263) ^ 0x5bf03635, 1274126177);
  return ((n ^ (n >>> 15)) >>> 0) / 4294967296;
};
/** Soft noise from -1 to 1, 128 round the pot by 64 up it. It wraps, so there's no seam. */
const CLOUD = Float32Array.from({ length: 128 * 64 }, (_, i) => {
  let sum = 0;
  for (const [step, weight] of [[16, 0.5], [8, 0.3], [4, 0.2]]) {
    const [x, y] = [(i & 127) / step, (i >> 7) / step];
    const [x0, y0] = [Math.floor(x), Math.floor(y)];
    const [u, v] = [x - x0, y - y0].map((t) => t * t * (3 - 2 * t));
    const at = (a: number, b: number) => hash((x0 + a) % (128 / step), ((y0 + b) % (64 / step)) + step * 97);
    sum += weight * ((at(0, 0) * (1 - u) + at(1, 0) * u) * (1 - v) + (at(0, 1) * (1 - u) + at(1, 1) * u) * v);
  }
  return clamp((sum - 0.5) * 3, -1, 1);
});
/** `turn` in whole turns, `up` in reaches. */
export const cloud = (turn: number, up: number) => CLOUD[(((up * 26) & 63) << 7) | ((turn * 128) & 127)];

/** How far the camera looks down on the wheel. */
export const TILT = 0.2;
/** How much of the foot the glaze leaves bare. */
export const BARE = 0.115;

// The light: a window up on the left, in front.
export const LX = -0.52;
export const LY = 0.5;
export const LZ = 0.69;

/**
 * The window's reflection for a surface facing (nx, ny, nz): 1 in the glass, 0 outside it and on the bars.
 * `blur` is 0 on glaze and higher on wet clay, where it spreads into a sheen.
 */
export function windowAt(nx: number, ny: number, nz: number, blur: number) {
  const facing = 2 * (ny * 0.2 + nz * 0.98);
  const rx = facing * nx;
  const ry = facing * ny - 0.2;
  const rz = facing * nz - 0.98;
  const ahead = rx * -0.6 + ry * 0.54 + rz * 0.59;
  if (ahead < 0.3) return 0;
  const across = (rx * 0.7 + rz * 0.714) / ahead;
  const up = (rx * 0.386 + ry * 0.842 - rz * 0.378) / ahead;
  const soft = 0.05 + blur;
  const pane = clamp((0.36 - Math.abs(across)) / soft + 0.5, 0, 1) * clamp((0.95 - Math.abs(up + 0.35)) / soft + 0.5, 0, 1);
  if (blur > 0.1) return pane;
  const bar = Math.min(Math.abs(across), Math.abs(up + 0.04), Math.abs(up + 0.68));
  const bars = clamp((bar - 0.035) / 0.03 + 0.5, 0, 1);
  return pane * bars;
}

/** How thick the lip is, as a share of the rim. */
export const lipOf = (reach: number, rim: number) => clamp((reach * 0.05) / rim, 0.03, 0.5);

export type Spot = { cx: number; floor: number; reach: number; tallest: number };

/** Where things stand in a picture of this size, in picture pixels. `left` and `right` are kept clear for the labels. */
export function standing(width: number, height: number, left: number, right: number): Spot {
  const room = width - left - right;
  // Up to the ears of the kitten in most pots. In the very tallest it keeps its head down.
  const reach = Math.max(8, Math.min(room / 2.26, (height - 4) / 2.92));
  return { cx: Math.round(left + room / 2), floor: height - reach * 0.31 - 2, reach, tallest: reach * TALL };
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
  /** How much of the glaze has been rubbed off by your hands, from 0 to 1. */
  rubbed: number;
  /** 1 is fresh off a wet hand, 0 is dry. */
  wet: number;
  /** How deep the rings are that hands have left in it. A ball that just landed has none. */
  rings: number;
  /** How far the clay has been opened: 0 is a solid lump, 1 is a pot. */
  open: number;
  /** How far off the middle it is. New clay swings round until it's centred. */
  off: number;
  /** How much of the picture has broken up into pixels and gone. */
  gone: number;
  dark: boolean;
  spot: Spot;
};

/** How dark a shadow is at a point on the wheel or the board: `x` across, `z` towards you, in reaches from the middle. */
export type Shade = (x: number, z: number) => number;

/** The wheel: spun metal with slip on it, and the shadow of the pot, or of a ball on its way down. */
export function drawWheel(px: Uint32Array, width: number, height: number, { pot, spin, dark, wet, gone, off, spot }: Scene, shade?: Shade) {
  if (gone >= 1) return;
  const { cx, floor, reach, tallest } = spot;
  const metal = dark ? METAL.dark : METAL.light;
  const R = reach * 1.08;
  const thick = Math.max(4, Math.round(reach * 0.085));
  const foot = pot.r[0];
  const high = (pot.h * tallest) / reach;
  const aside = (Math.cos(spin) * off) / 1.08;
  for (let y = Math.floor(floor - R * TILT); y <= floor + R * TILT + thick; y++) {
    if (y < 0 || y >= height) continue;
    for (let x = Math.max(0, Math.floor(cx - R)); x <= cx + R && x < width; x++) {
      if (gone > 0 && ditherAt(x, y) < gone) continue;
      const dx = (x + 0.5 - cx) / R;
      const dz = (y + 0.5 - floor) / (R * TILT);
      const d = Math.sqrt(dx * dx + dz * dz);
      const i = y * width + x;
      if (d <= 1) {
        const angle = Math.atan2(dz, dx);
        // Metal turned on a lathe shines in two wedges that stay put while the wheel goes round.
        const wedge = Math.cos(angle - 3.75);
        let v = 0.36 + wedge * wedge * wedge * wedge * (wedge > 0 ? 0.46 : 0.3);
        v += sine(d * 95) * 0.05;
        if ((d * 5.2) % 1 < 0.07) v -= 0.2;
        if (d > 0.965) v += 0.25;
        let slip = cloud((angle - spin) / TAU + 4, d * 1.5) + wet * 0.35;
        if (shade) {
          v -= shade(dx * 1.08, dz * 1.08);
          slip -= 1.4;
        } else {
          const ax = dx - aside;
          const out = Math.sqrt(ax * ax + dz * dz) * 1.08;
          // The pot's own outline, thrown across the wheel by the light.
          const behind = (ax * 0.6 - dz * 0.8) * 1.08;
          const across = Math.abs(ax * 0.8 + dz * 0.6) * 1.08;
          const up = (behind * 0.72) / high;
          if (up > 0 && up < 1) v -= 0.46 * clamp((pot.r[(up * TOP) | 0] - across) / (0.05 + behind * 0.16) + 0.5, 0, 1);
          v -= 0.55 * clamp(1 - (out - foot) / 0.13, 0, 1);
          // Slip: watery clay that came off the pot and is going round with it.
          slip -= (out - foot) * 2.6;
        }
        px[i] = slip > 0.12 ? tone(RAW, x, y, v * 0.8 + 0.1 + (slip < 0.26 ? 0.12 : 0) + wet * 0.08) : tone(metal, x, y, v);
      } else if (dx > -1 && dx < 1 && y > floor) {
        const drop = y - floor - Math.sqrt(1 - dx * dx) * R * TILT;
        if (drop <= thick) px[i] = tone(metal, x, y, drop < 1.2 ? 0.75 - dx * 0.35 : 0.3 - dx * 0.3 + (Math.abs(dx + 0.45) < 0.12 ? 0.25 : 0) - (drop / thick) * 0.22);
      }
    }
  }
}

/** The pot, on top of whatever is already there. */
export function drawPot(px: Uint32Array, width: number, height: number, { pot, spin, glaze, under, pour, rubbed, wet, rings, open, off, gone, spot }: Scene) {
  if (gone >= 1) return;
  const { reach, tallest } = spot;
  const cx = spot.cx + Math.cos(spin) * off * reach;
  const floor = spot.floor + Math.sin(spin) * off * reach * TILT;
  const tall = pot.h * tallest;
  const steps = Math.ceil(tall);
  const edge = 1.3 + (BARE - 1.3) * pour; // how low the glaze has got
  const run = 0.035 + (1 - pour) * 0.16; // it comes down in fingers
  let widest = 0;
  const R = new Float32Array(steps + 1);
  const FLAT = new Float32Array(steps + 1);
  const NY = new Float32Array(steps + 1);
  for (let s = 0; s <= steps; s++) {
    const at = (s / steps) * TOP;
    const k = Math.min(TOP - 1, at | 0);
    const next = Math.min(TOP - 1, k + 1);
    const lean = (j: number) => pot.r[j + 1] - pot.r[j];
    const slope = ((lean(k) + (lean(next) - lean(k)) * (at - k)) * reach * TOP) / tall;
    R[s] = (pot.r[k] + lean(k) * (at - k)) * reach;
    FLAT[s] = 1 / Math.sqrt(1 + slope * slope);
    NY[s] = -slope * FLAT[s];
    widest = Math.max(widest, R[s]);
  }

  // One column at a time, foot to rim. Higher clay covers what's behind it.
  for (let x = Math.max(0, Math.floor(cx - widest)); x <= cx + widest && x < width; x++) {
    const sx = x + 0.5 - cx;
    let above = -1;
    let v = 0;
    let tones = RAW;
    const fill = (from: number, to: number) => {
      for (let y = Math.min(from, height - 1); y >= to && y >= 0; y--) if (!gone || ditherAt(x, y) >= gone) px[y * width + x] = tone(tones, x, y, v);
    };
    for (let s = 0; s <= steps; s++) {
      const r = R[s];
      if (sx >= r || sx <= -r) {
        // The side went in past this column somewhere between two steps. Go on to right there, or the edge gets teeth.
        if (above !== -1) fill(above - 1, Math.round(floor - s + (Math.abs(sx) - r) / (R[s - 1] - r)));
        above = -1;
        continue;
      }
      const front = Math.sqrt(r * r - sx * sx);
      const y = Math.round(floor - s + front * TILT);
      const share = s / steps;
      const up = s / reach;
      const nx = (sx / r) * FLAT[s];
      const nz = (front / r) * FLAT[s];
      const turn = (Math.atan2(sx, front) - spin) / TAU + 64;
      const patch = cloud(turn, up);

      // How far down the glaze is on this side of the pot.
      const finger = sine(turn * TAU * 4 + 1) * 0.5 + sine(turn * TAU * 7) * 0.32 + sine(turn * TAU * 13 + 2) * 0.18;
      const line = edge - finger * run;
      let on = share >= line ? glaze : under && share >= BARE - finger * 0.035 ? under : null;
      if (rubbed > 0 && on && ditherAt(x + 3, y + 5) * 0.5 + (patch + 1) * 0.25 < rubbed) on = null;

      // Fingers leave a groove that climbs round the pot. Glaze fills most of it in.
      const groove = (up * 11 + turn) * TAU;
      const deep = (on ? 0.055 : 0.13) * (0.75 + patch * 0.5) * rings;
      const ny = NY[s] + sine(groove) * deep;

      const facing = nx * LX + ny * LY + nz * LZ;
      const day = facing > -0.2 ? (facing + 0.2) / 1.2 : 0;
      const rim = 1 - nz;
      if (on) {
        tones = on.tones;
        v = 0.1 + day * day * 0.3 + day * 0.32;
        v += sine(groove + 1.5) * 0.045 + patch * 0.05 + sine(turn * TAU * 31) * 0.018; // it's thicker in the grooves, and runs
        v += rim * rim * rim * (nx > 0 ? 0.34 : 0.2); // the room, caught on the sides
        if (share > 0.955) v += on.thin * (share - 0.955) * 22; // thin on the lip, so the clay shows through
        const glass = nx < 0.25 ? windowAt(nx, ny, nz, 0) : 0;
        v += glass * (0.98 - v) * 0.92;
        if (on === glaze || !under) {
          const over = share - line;
          if (over < 0.028) v += over < 0.012 ? -0.26 : 0.2; // the fat edge where it stopped
        }
        if (on.speck && hash((turn * 210) | 0, s) < on.speck) v -= 0.3;
      } else {
        tones = RAW;
        v = 0.08 + day * 0.66 + sine(groove) * 0.03 * rings + patch * 0.05 + rim * rim * rim * 0.16 - wet * 0.06;
        v += (hash((turn * 260) | 0, s) - 0.5) * 0.09 * (1.4 - wet); // grit
        if (wet > 0) v += wet * windowAt(nx, ny + patch * 0.09, nz, 0.4) * (0.42 + sine(groove) * 0.2);
        if (share < line && line - share < 0.02 && pour > 0) v -= 0.18;
      }
      // It gets dark where the pot meets the wheel.
      if (s < reach * 0.07) v -= 0.3 * (1 - s / (reach * 0.07));

      fill(above === -1 || y >= above ? y : above - 1, y);
      above = y;
    }
  }

  // The top: a rounded lip, and the inside. A lump that hasn't been opened yet is solid.
  const rim = R[steps];
  const mouth = floor - tall;
  const lip = lipOf(reach, rim);
  const hole = open >= 1 ? 1 - lip : (1 - lip) * open;
  const top = edge < 1 ? glaze : under;
  for (let y = Math.floor(mouth - rim * TILT) - 1; y <= mouth + rim * TILT + 1; y++) {
    if (y < 0 || y >= height) continue;
    for (let x = Math.max(0, Math.floor(cx - rim)); x <= cx + rim && x < width; x++) {
      const dx = (x + 0.5 - cx) / rim;
      const dz = (y + 0.5 - mouth) / (rim * TILT);
      const d = Math.sqrt(dx * dx + dz * dz);
      if (d > 1 || (gone && ditherAt(x, y) < gone)) continue;
      const bare = !top || (rubbed > 0 && ditherAt(x + 3, y + 5) < rubbed);
      const tones = bare ? RAW : top.tones;
      let v: number;
      if (d > hole) {
        // From the inside of the lip, over the top, to the outside.
        const over = clamp(((d - hole) / (1 - hole)) * 2 - 1, -1, 1) * (0.35 + 0.65 * open);
        const upright = Math.sqrt(1 - over * over);
        const facing = (dx / d) * over * LX + upright * LY + (dz / d) * over * LZ;
        v = 0.3 + facing * 0.62 + (bare ? wet * 0.12 : top.thin * 0.5);
        if (!bare) v += windowAt((dx / d) * over, upright, (dz / d) * over, 0.2) * 0.3;
        if (open < 1) v += sine(d * 26 - spin) * 0.05;
      } else {
        // Looking down at the far wall. It's darker the deeper it goes, and the right side gets the light.
        const ix = dx / hole;
        const far = -Math.sqrt(Math.max(0, 1 - ix * ix)) * hole;
        const deep = (dz - far) * TILT;
        v = 0.05 + (0.16 + 0.62 * clamp(ix * 0.75 + 0.3, 0, 1)) * Math.exp((-deep / (0.16 + rim / reach / 9)) * (1.7 - open));
        v += sine(deep * reach * 0.9 + ix * 2 - spin) * 0.035;
        if (bare) v += wet * 0.05;
      }
      px[y * width + x] = tone(tones, x, y, v);
    }
  }
}
