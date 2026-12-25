// One of my cats, lying on a shelf behind the wheel. It's cut out of a photo and drawn with the same
// pixels and the same light as the pot. `catLife` decides what it does, `drawCat` draws it doing that.
import { clamp, packed } from "./clay.ts";
import { WOOD, ditherAt, sine, tone } from "./clay-paint.ts";
import type { Spot } from "./clay-paint.ts";

/**
 * The picture: the cat, and in the strip under it its eyes twice, first without pupils and then shut.
 * All the numbers below are places in that picture, in its own pixels.
 */
export const PICTURE = { src: "/cats/shelf.webp", width: 346, height: 271, cat: 246 };
const SHELF = { top: 119, bottom: 132, left: -14, right: 357 };
const EYES = { x: 217, y: 53, width: 54, height: 23 };
const HEAD = { x: 248, y: 62, rx: 64, ry: 60 };
/** The tail and the front half of the cat hang over the edge of the shelf. The rest lies on it. */
const TAIL = { right: 41, top: 98, length: 82 };
const CHEST = 178;
const LEG = { left: 198, right: 238, top: 138, length: 108 };
const EARS = [
  { left: 182, right: 222, base: 42, height: 24 },
  { left: 262, right: 292, base: 34, height: 32 },
];
/** Each iris, and the lids over and under it at five even steps from `left` to `right`. */
const IRIS = [
  { x: 227.2, y: 65.6, rx: 5.6, ry: 5.2, left: 220.5, right: 235.5, top: [64, 61.8, 62.6, 65.1, 70.8], bottom: [66, 71.2, 72.6, 73, 71.5], lean: -0.12 },
  { x: 260, y: 62.2, rx: 5.9, ry: 5.4, left: 250, right: 267.5, top: [71, 59.4, 57, 56.5, 58.5], bottom: [71.5, 71.6, 70.2, 68.2, 60.8], lean: -0.25 },
];

const FUR = { light: packed("#1d1b1a", "#4b4643", "#86807b", "#bfb9b4", "#f1eeeb"), dark: packed("#24211f", "#514b47", "#8c8580", "#c6c0ba", "#f6f3f0") };
const EYE = packed("#17150a", "#51471d", "#8c7b35", "#bdab58", "#fbf6d8");

/** The picture at the size it's drawn, as light and shape. */
export type Cat = { size: number; width: number; height: number; light: Uint8ClampedArray; solid: Uint8ClampedArray };

/** How big the cat is next to a wheel this size: picture pixels to ours. */
export const sizeFor = (reach: number) => reach * 0.0091;

/** Read the cat from the picture's pixels: red is light, alpha is shape. Nothing if the browser won't let us see them. */
export function readCat(rgba: Uint8ClampedArray, width: number, height: number, size: number): Cat | null {
  // The corner is clear. Browsers that guard against tracking hand back noise instead.
  if (rgba[3] || rgba[4 * (width - 1) + 3]) return null;
  const light = new Uint8ClampedArray(width * height);
  const solid = new Uint8ClampedArray(width * height);
  for (let i = 0; i < light.length; i++) {
    light[i] = rgba[i * 4];
    solid[i] = rgba[i * 4 + 3];
  }
  return { size, width, height, light, solid };
}

/** Where the picture goes: the hanging leg comes down just right of the pot. */
export function catAt({ cx, reach, shelf }: Spot, size: number) {
  return { left: Math.round(cx + reach * 0.74 - LEG.left * size), top: Math.round(shelf - SHELF.top * size) };
}

/** Is this point on the cat? */
export function onCat(cat: Cat, spot: Spot, x: number, y: number) {
  const { left, top } = catAt(spot, cat.size);
  const [u, v] = [Math.floor(x - left), Math.floor(y - top)];
  return u >= 0 && v >= 0 && u < cat.width && v < PICTURE.cat * cat.size && cat.solid[v * cat.width + u] > 127;
}

/** Where the cat's nose is, for working out which way it has to look. */
export function noseAt(spot: Spot, size: number) {
  const { left, top } = catAt(spot, size);
  return { x: left + 246 * size, y: top + 80 * size };
}

export type Mood = {
  /** 0 breathed out, 1 breathed in. */
  breath: number;
  /** 0 wide awake, 1 eyes shut. */
  lids: number;
  /** Where it's looking, from -1 to 1 each way. */
  x: number;
  y: number;
  /** Which way the tail is, from -1 to 1. */
  tail: number;
  /** Which ear is flicking, and how far. */
  ear: number;
  flick: number;
  /** The hanging paw, from -1 to 1. */
  paw: number;
};

export const CHILLING: Mood = { breath: 0, lids: 0.18, x: -0.35, y: 0.25, tail: 0.15, ear: 0, flick: 0, paw: 0 };

const curve = (points: number[], t: number) => {
  const at = clamp(t, 0, 1) * (points.length - 1);
  const k = Math.min(points.length - 2, at | 0);
  return points[k] + (points[k + 1] - points[k]) * (at - k);
};

/** The front edge of the shelf. It covers what lies on it, and the cat's chest and tail go over it. */
function drawShelf(px: Uint32Array, width: number, height: number, spot: Spot, size: number, dark: boolean, gone: number) {
  const { left, top } = catAt(spot, size);
  const wood = dark ? WOOD.dark : WOOD.light;
  const y0 = Math.round(top + SHELF.top * size);
  const y1 = Math.max(y0 + 4, Math.round(top + SHELF.bottom * size));
  const from = Math.round(left + SHELF.left * size);
  const to = Math.min(width, Math.round(left + SHELF.right * size));
  for (let y = Math.max(0, y0); y < y1 && y < height; y++) {
    for (let x = Math.max(0, from); x < to; x++) {
      if (gone > 0 && ditherAt(x, y) < gone) continue;
      const grain = sine(y * 1.9 + sine(x * 0.021 + 1) * 2.2 + x * 0.008) * 0.1 + sine(x * 0.31 + y) * 0.03;
      const v = y === y0 ? 0.92 : y >= y1 - 1 ? 0.08 : 0.62 - ((y - y0) / (y1 - y0)) * 0.24 + grain - (x === from || x === to - 1 ? 0.3 : 0);
      px[y * width + x] = tone(wood, x, y, v);
    }
  }
}

/**
 * Draw the cat on its shelf. `edge` is how far right the pot reaches in each row, so its shadow lands on
 * the fur. `gone` is how much of the picture hasn't settled yet, from 1 to 0.
 */
export function drawCat(px: Uint32Array, width: number, height: number, cat: Cat, mood: Mood, dark: boolean, spot: Spot, edge: Float32Array | null, gone = 0) {
  const { size, light, solid } = cat;
  const { left, top } = catAt(spot, size);
  const fur = dark ? FUR.dark : FUR.light;
  const tall = Math.min(cat.height, Math.round(PICTURE.cat * size));
  const strip = Math.round((PICTURE.cat + 1) * size); // where the eyes are kept
  const breath = mood.breath * 1.5;
  const ear = EARS[mood.ear];
  const edgeOf = Math.round(SHELF.top * size);

  const paint = (hanging: boolean) => {
    for (let v0 = hanging ? edgeOf - 2 : -2; v0 < tall; v0++) {
      const y = top + v0;
      if (y < 0 || y >= height) continue;
      const py = v0 / size;
      const lift = py < SHELF.top ? Math.round((breath * (SHELF.top - py)) / SHELF.top) : 0;
      const hang = py > TAIL.top ? ((py - TAIL.top) / TAIL.length) ** 1.6 : 0;
      const swing = py > LEG.top ? ((py - LEG.top) / LEG.length) ** 1.4 : 0;
      const shadow = edge ? edge[y] : -99;
      for (let u0 = 0; u0 < cat.width; u0++) {
        const x = left + u0;
        if (x < 0 || x >= width) continue;
        let u = u0;
        let v = v0 + lift;
        let pu = u0 / size;
        if (hang && pu < TAIL.right + 16) u -= Math.round(mood.tail * hang * 13 * size);
        else if (swing && pu > LEG.left - 12 && pu < LEG.right + 12) u -= Math.round(mood.paw * swing * 6 * size);
        else if (py < 125) {
          // The face slides over the head as it looks round. That's enough to make it turn.
          const hx = (pu - HEAD.x) / HEAD.rx;
          const hy = (py - HEAD.y) / HEAD.ry;
          const d = hx * hx + hy * hy;
          if (d < 1) {
            const near = (1 - d) * (1 - d);
            u -= Math.round(mood.x * near * 7 * size);
            v -= Math.round(mood.y * near * 5 * size);
          }
          if (mood.flick && pu > ear.left && pu < ear.right && py < ear.base) u -= Math.round(mood.flick * ((ear.base - py) / ear.height) * 5 * size);
        }
        if (u < 0 || u >= cat.width || v < 0 || v >= tall) continue;
        const i = v * cat.width + u;
        if (solid[i] < 128) continue;
        pu = u / size;
        if (hanging && pu > TAIL.right && pu < CHEST) continue;
        if (gone > 0 && ditherAt(u + 3, v) < gone) continue;
        const pv = v / size;
        let l = light[i] / 255;
        let tones = fur;

        if (pu >= EYES.x && pu < EYES.x + EYES.width - 1 && pv >= EYES.y && pv < EYES.y + EYES.height - 1) {
          for (const eye of IRIS) {
            if (pu < eye.left || pu > eye.right) continue;
            const t = (pu - eye.left) / (eye.right - eye.left);
            const lid = curve(eye.top, t);
            const under = curve(eye.bottom, t);
            if (pv < lid - 1 || pv > under + 1) continue;
            const row = (strip + Math.round((pv - EYES.y) * size)) * cat.width + Math.round((pu - EYES.x) * size);
            const down = lid + (under - lid) * mood.lids;
            if (mood.lids > 0.9 || pv < down - 0.6) l = light[row + Math.round((EYES.width + 1) * size)] / 255;
            else if (mood.lids > 0.05 && pv < down + 0.9) l = 0.05;
            else {
              l = light[row] / 255;
              if (((pu - eye.x) / eye.rx) ** 2 + ((pv - eye.y) / eye.ry) ** 2 < 1.05) {
                const ex = (pu - eye.x - mood.x * 1.3) / eye.rx;
                const ey = (pv - eye.y - mood.y) / eye.ry;
                // A slit in the light, and wide open in the dark.
                const slit = (ex - ey * eye.lean) / (dark ? 0.6 : 0.22);
                tones = EYE;
                l = slit * slit + (ey / 0.78) ** 2 < 1 ? 0 : 0.42 + l * 0.4 - ey * 0.12;
                if (Math.abs(ex + 0.42) < 0.16 && Math.abs(ey + 0.42) < 0.22) l = 1;
              }
            }
            break;
          }
        }
        // The pot stands between the cat and some of the light.
        const off = x - shadow;
        if (off > -4 && off < 22) l *= 1 - 0.42 * (1 - Math.max(0, off) / 22) ** 2;
        // The pattern belongs to the fur and not to the screen, so it doesn't crawl when the cat moves.
        px[y * width + x] = tone(tones, u, v, l);
      }
    }
  };
  paint(false);
  drawShelf(px, width, height, spot, size, dark, gone);
  paint(true);
}

export type Sees = {
  /** Which way the thing it's watching is, from -1 to 1 each way. */
  x: number;
  y: number;
  /** Someone's stroking it. */
  petted: boolean;
  /** Nobody has done anything for a while. */
  bored: boolean;
};

/** What the cat's up to. It starts off asleep. */
export function catLife(random = Math.random) {
  const mood: Mood = { ...CHILLING, lids: 1, x: -0.1, y: 0.5 };
  let clock = random() * 4000;
  let asleep = true;
  let wide = 0; // ms left of being wide awake
  let blink = 0;
  let nextBlink = 2600;
  let nextFlick = 1500;
  let flick = 0;
  let sway = 0.3;
  let was = "";

  const flickEar = (ear: number) => {
    mood.ear = ear;
    flick = 1;
    nextFlick = 4000 + random() * 7000;
  };

  return {
    mood,
    asleep: () => asleep,
    /** A noise: both eyes open, and an ear goes. */
    startle() {
      asleep = false;
      wide = 1300;
      sway = 1;
      flickEar(0);
    },
    wake() {
      asleep = false;
    },
    flick: () => flickEar(random() > 0.5 ? 1 : 0),
    /** Let some time go by. Says whether there's anything new to draw. */
    live(ms: number, sees: Sees) {
      const f = ms / 16.7;
      clock += ms;
      wide = Math.max(0, wide - ms);
      if (sees.petted) asleep = false;
      else if (sees.bored) asleep = true;

      const shut = asleep || sees.petted;
      mood.breath = 0.5 - 0.5 * Math.cos(clock / (asleep ? 720 : 560));
      if (!shut && !wide && (nextBlink -= ms) < 0) {
        blink = 150;
        nextBlink = 2400 + random() * 4200;
      }
      blink = Math.max(0, blink - ms);
      const lids = shut || blink ? 1 : wide ? 0 : CHILLING.lids;
      mood.lids += (lids - mood.lids) * (1 - (wide || blink ? 0.45 : shut ? 0.94 : 0.8) ** f);
      const [x, y] = asleep ? [-0.1, 0.5] : sees.petted ? [sees.x * 0.5, 0.3] : [sees.x, sees.y];
      const turn = 1 - (asleep ? 0.97 : 0.9) ** f;
      mood.x += (x - mood.x) * turn;
      mood.y += (y - mood.y) * turn;

      if ((nextFlick -= ms) < 0) flickEar(random() > 0.6 ? 1 : 0);
      flick = Math.max(0, flick - ms / 210);
      mood.flick = Math.sin(flick * Math.PI);
      const swing = sees.petted ? 1 : asleep ? 0.12 : wide ? 1 : 0.5;
      sway += (swing - sway) * (1 - 0.98 ** f);
      mood.tail = sway * (Math.sin(clock / 830) * 0.7 + Math.sin(clock / 313) * 0.3);
      mood.paw = sway * 0.5 * Math.sin(clock / 1270);

      // Things only move in whole pixels, so most frames look the same as the last.
      const now = [mood.breath * 4, mood.lids * 7, mood.x * 7, mood.y * 5, mood.tail * 10, mood.flick * 4, mood.paw * 5, mood.ear].map(Math.round).join();
      const changed = now !== was;
      was = now;
      return changed;
    },
  };
}
