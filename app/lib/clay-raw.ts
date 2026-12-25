// From a block of clay to a pot: the steps in order, and how the ones before the wheel are drawn.
// Everything here is worked out from the time alone, so any moment can be drawn or tested on its own.
import { FORMS, ROWS, TOP, TUBE, clamp, copy, mix, outline, packed } from "./clay.ts";
import type { Pot } from "./clay.ts";
import { LX, LY, LZ, RAW, TAU, TILT, WOOD, cloud, ditherAt, hash, sine, tone, windowAt } from "./clay-paint.ts";
import type { Shade, Spot } from "./clay-paint.ts";

/** What happens to the clay, and for how long. The glaze goes on after that. */
export const STEPS = [
  { say: "Cut the clay", ms: 1150 },
  { say: "Wedge it", ms: 1200 },
  { say: "Roll a ball", ms: 500 },
  { say: "Throw it down", ms: 480 },
  { say: "Centre it", ms: 1050 },
  { say: "Open it up", ms: 480 },
  { say: "Pull the walls", ms: 1050 },
  { say: "Shape it", ms: 1000 },
];
export const STARTS = STEPS.map((_, i) => STEPS.slice(0, i).reduce((sum, { ms }) => sum + ms, 0));
/** When it lands on the wheel, and when it's a pot. */
export const LANDS = STARTS[4];
export const MADE = LANDS + STEPS.slice(4).reduce((sum, { ms }) => sum + ms, 0);
/** The block is on the board and nothing has happened to it yet. It waits here until someone can see it. */
export const READY = 170;

type Vec = [number, number, number];

/** A piece of clay that isn't on the wheel yet: a box with round corners, or a ball if they're round enough. All in reaches. */
export type Lump = {
  /** Half its size along, up and deep, not counting the corners. */
  core: Vec;
  round: number;
  /** Where its middle is: across, up, and towards you. */
  at: Vec;
  /** How it's turned on the board, and how far it's been rolled over. */
  yaw: number;
  roll: number;
  /** 1 is how it is. Less is pushed flat, and it spreads to make up for it. */
  tall: number;
  /** The spiral that wedging leaves in the ends, from 0 to 1. */
  wound: number;
  /** How far down the wire has got. There's a line in the clay above it. */
  cut: number;
  /** How much of it has broken up into pixels and gone. */
  gone: number;
};

export type Moment = {
  step: number;
  /** The clay on the board or in the air, back to front. Empty once it's on the wheel. */
  lumps: Lump[];
  /** How high the wire is. */
  wire: { up: number; gone: number } | null;
  /** 0 is the board, 1 is the wheel. */
  wheel: number;
  /** The clay on the wheel. */
  pot: Pot;
  open: number;
  off: number;
  /** How fast the wheel is going, from 0 to 1. */
  speed: number;
  /** Milliseconds since it hit the wheel, or -1. */
  landed: number;
  /** How wet it is, and how deep the rings are that hands have left in it. Both from 0 to 1. */
  wet: number;
  rings: number;
};

const ease = (t: number) => t * t * (3 - 2 * t);
const part = (t: number, from: number, to: number) => clamp((t - from) / (to - from), 0, 1);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const YAW = 0.52;
const [COS, SIN] = [Math.cos(YAW), Math.sin(YAW)];
/** The block out of the bag. It's cut at CUT, and the piece on the right is the one that gets used. */
const BLOCK: Vec = [0.92, 0.36, 0.36];
const CUT = 0.16;
const CORNER = 0.045;
const BALL = 0.47;

/** The ball as a pot, for when it lands. The very top is flat, because a pot can't end in a point. */
const ball: Pot = { r: Array.from({ length: ROWS }, (_, i) => BALL * Math.sqrt(Math.max(0, 1 - (1 - (1.95 * i) / TOP) ** 2)) + 0.01), h: (BALL * 1.95) / 2.18 };
const SPLAT: Pot = { r: outline([[0, 0.6], [0.3, 0.66], [0.7, 0.54], [1, 0.2]]), h: 0.24 };
const CONE: Pot = { r: outline([[0, 0.56], [0.2, 0.46], [0.6, 0.32], [1, 0.16]]), h: 0.52 };
const PUCK: Pot = { r: outline([[0, 0.56], [0.4, 0.59], [0.8, 0.54], [1, 0.44]]), h: 0.28 };
const RING: Pot = { r: outline([[0, 0.55], [0.4, 0.57], [0.8, 0.58], [1, 0.57]]), h: 0.32 };
const HALFWAY: Pot = { r: outline([[0, 0.53], [0.5, 0.5], [1, 0.5]]), h: 0.62 };
/** On the way to a pot: the lower half is nearly there, and the top is still a tube. */
const bellied = ({ r, h }: Pot): Pot => ({ r: r.map((v, i) => lerp(v, Math.max(v, TUBE.r[i]), clamp((i / TOP - 0.4) / 0.3, 0, 1) * 0.8)), h: (h + TUBE.h) / 2 });

/** A few pots in a row, and where it is between them. */
function through(pot: Pot, stops: [number, Pot][], t: number) {
  let k = 0;
  while (k < stops.length - 2 && t > stops[k + 1][0]) k++;
  const [[t0, a], [t1, b]] = [stops[k], stops[k + 1]];
  mix(pot, a, b, ease(part(t, t0, t1)));
}

/** What the clay is doing `ms` after the start, on its way to being `to`. */
export function making(ms: number, to: Pot = FORMS[0].pot): Moment {
  let step = STEPS.length - 1;
  while (step > 0 && ms < STARTS[step]) step--;
  const t = clamp((ms - STARTS[step]) / STEPS[step].ms, 0, 1);
  const now: Moment = { step, lumps: [], wire: null, wheel: 1, pot: copy(ball), open: 0, off: 0, speed: 0, landed: ms >= LANDS ? ms - LANDS : -1, wet: 0, rings: 0 };

  // The piece that gets used starts at the right end of the block, and moves to the middle once it's cut.
  const piece = (over: Partial<Lump>): Lump => ({ core: [(BLOCK[0] - CUT) / 2 - CORNER, BLOCK[1] - CORNER, BLOCK[2] - CORNER], round: CORNER, at: [0, BLOCK[1], 0], yaw: YAW, roll: 0, tall: 1, wound: 0, cut: Infinity, gone: 0, ...over });

  if (step === 0) {
    const here = 1 - part(ms, 0, READY);
    const down = part(t, 0.26, 0.6); // the wire on its way down
    const apart = ease(part(t, 0.62, 1));
    const from = (BLOCK[0] + CUT) / 2;
    now.wheel = 0;
    if (ms > READY) now.wire = { up: Math.max(0.01, lerp(BLOCK[1] * 2 + 0.16, -0.02, ease(down))), gone: Math.max(1 - part(ms, READY, READY + 110), part(t, 0.64, 0.78)) };
    if (down < 1) {
      now.lumps.push(piece({ core: [BLOCK[0] - CORNER, BLOCK[1] - CORNER, BLOCK[2] - CORNER], cut: now.wire?.up ?? Infinity, gone: here }));
      return now;
    }
    now.lumps.push(piece({ at: [from * COS * (1 - apart), BLOCK[1], -from * SIN * (1 - apart)] }));
    const left = (CUT - BLOCK[0]) / 2 - apart * 0.62;
    now.lumps.push(piece({ core: [(BLOCK[0] + CUT) / 2 - CORNER, BLOCK[1] - CORNER, BLOCK[2] - CORNER], at: [left * COS, BLOCK[1], -left * SIN], gone: part(t, 0.7, 1) }));
  } else if (step === 1) {
    // Push it down and away, roll it back, and again. Each push winds it up a bit more.
    const push = t * 3;
    const press = Math.sin((push % 1) * Math.PI) ** 1.4;
    const soft = ease(part(t, 0, 0.7));
    const round = lerp(CORNER, 0.26, soft);
    const core: Vec = [lerp(0.38 - CORNER, 0.17, soft), lerp(BLOCK[1] - CORNER, 0.15, soft), lerp(BLOCK[2] - CORNER, 0.15, soft)];
    const tall = 1 - press * 0.34;
    now.wheel = 0;
    now.lumps.push(piece({ core, round, tall, at: [0, (core[1] + round) * tall, press * 0.12], roll: ((Math.floor(push) + ease(push % 1)) * Math.PI) / 2, wound: ease(part(t, 0.05, 0.8)) }));
  } else if (step === 2) {
    const u = ease(t);
    const pat = Math.sin(t * Math.PI * 3) * 0.1 * (1 - t);
    const round = lerp(0.26, BALL, u);
    const core: Vec = [lerp(0.17, 0, u), lerp(0.15, 0, u), lerp(0.15, 0, u)];
    now.wheel = 0;
    now.lumps.push(piece({ core, round, tall: 1 - pat, at: [0, (core[1] + round) * (1 - pat), 0], roll: ((3 + u * 1.5) * Math.PI) / 2, wound: 1 - u }));
  } else if (step === 3) {
    // Up, over the cat's back, and down hard.
    const crouch = Math.sin(part(t, 0, 0.22) * Math.PI) * 0.14;
    const air = part(t, 0.18, 1);
    const up = air < 0.55 ? 1 - (1 - air / 0.55) ** 2 : 1 - ((air - 0.55) / 0.45) ** 2;
    now.wheel = part(t, 0.25, 0.7);
    now.speed = part(t, 0.4, 1) * 0.4;
    now.lumps.push(piece({ core: [0, 0, 0], round: BALL, tall: 1 - crouch + up * 0.03, at: [0, BALL * (1 - crouch) + up * 0.95, 0] }));
  } else {
    now.speed = 1;
    now.wet = part(now.landed, 80, 420) * (1 - 0.7 * part(ms, MADE - 260, MADE)); // water goes on first, and it dries off at the end
    now.rings = part(now.landed, 120, 900);
    if (step === 4) {
      through(now.pot, [[0, ball], [0.09, SPLAT], [0.2, { ...SPLAT, h: 0.3 }], [0.52, CONE], [0.8, PUCK], [1, PUCK]], t);
      now.off = 0.1 * (1 - ease(part(t, 0.1, 0.85)));
    } else if (step === 5) {
      mix(now.pot, PUCK, RING, ease(t));
      now.open = ease(t);
    } else {
      now.open = 1;
      if (step === 6) {
        // Two pulls. The clay is thickest where the fingers are, and that goes up with them.
        through(now.pot, [[0, RING], [0.46, HALFWAY], [0.54, HALFWAY], [1, TUBE]], t);
        const pull = t < 0.5 ? part(t, 0, 0.46) : part(t, 0.54, 1);
        const at = pull * TOP * 1.1;
        for (let i = 0; i < ROWS; i++) now.pot.r[i] += 0.055 * Math.sin(pull * Math.PI) * Math.exp(-(((i - at) / 5) ** 2));
      } else through(now.pot, [[0, TUBE], [0.5, bellied(to)], [0.86, to], [1, to]], t); // belly first, then the neck goes in
    }
  }
  return now;
}

/** The shadow under a piece of clay: its own outline, softer and fainter the higher it is, and a little to the right. */
export function shadeOf({ core, round, at, yaw, tall, gone }: Lump): Shade {
  const wide = 1 / Math.sqrt(tall);
  const up = Math.max(0, at[1] - (core[1] + round) * tall);
  const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
  const soft = 0.14 + up * 0.3;
  const dark = (0.6 * (1 - gone)) / (1 + up * 1.4);
  return (x, z) => {
    const [dx, dz] = [x - at[0] - 0.08 - up * 0.12, z - at[2] + 0.06];
    const a = Math.max(0, Math.abs(dx * c - dz * s) - core[0] * wide);
    const b = Math.max(0, Math.abs(dx * s + dz * c) - core[2] * wide);
    return dark * clamp(1 - (Math.sqrt(a * a + b * b) - round * wide * 0.75) / soft, 0, 1);
  };
}

/** The wooden board the clay is wedged on. */
export function drawBoard(px: Uint32Array, width: number, height: number, { cx, floor, reach }: Spot, lumps: Lump[], gone: number, dark: boolean) {
  if (gone >= 1) return;
  const wood = dark ? WOOD.dark : WOOD.light;
  const half = reach * 1.12;
  const back = Math.round(floor - reach * 0.2);
  const front = Math.round(floor + reach * 0.19);
  const thick = Math.max(4, Math.round(reach * 0.1));
  const shades = lumps.map(shadeOf);
  for (let y = back; y < front + thick && y < height; y++) {
    if (y < 0) continue;
    const top = y < front;
    const deep = (y - back) / (front - back);
    for (let x = Math.max(0, Math.round(cx - half)); x < cx + half && x < width; x++) {
      if (gone > 0 && ditherAt(x, y) < gone) continue;
      const dx = (x + 0.5 - cx) / reach;
      let v: number;
      if (top) {
        const plank = (deep * 3.02) % 1 < 0.05 ? 0.28 : 0;
        v = 0.7 + sine(deep * 46 + sine(dx * 2.6 + deep * 4) * 1.6) * 0.07 + sine(dx * 23 + deep * 60) * 0.025 - plank - dx * 0.05;
        const dz = (y + 0.5 - floor) / (reach * TILT);
        for (const shade of shades) v -= shade(dx, dz);
        v += Math.max(0, cloud(dx * 0.3 + 4, deep * 0.8) - 0.3) * 0.3; // dried clay from last time
      } else v = y === front ? 0.86 : 0.34 + sine((y - front) * 2.1 + sine(dx * 4) * 1.4) * 0.07 - dx * 0.06 - (y > front + thick - 2 ? 0.2 : 0);
      px[y * width + x] = tone(wood, x, y, v);
    }
  }
}

/** One piece of clay. A ray goes into the picture at each pixel until it meets the surface. */
export function drawLump(px: Uint32Array, width: number, height: number, { cx, floor, reach }: Spot, lump: Lump) {
  const { core, round, at, yaw, roll, tall, wound, cut, gone } = lump;
  if (gone >= 1) return;
  const wide = 1 / Math.sqrt(tall);
  const far = (Math.sqrt(core[0] ** 2 + core[1] ** 2 + core[2] ** 2) + round) * wide;
  const [cy, sy, cr, sr] = [Math.cos(yaw), Math.sin(yaw), Math.cos(roll), Math.sin(roll)];
  // From the picture to the clay's own sides: turn it, take the squash out, roll it back.
  const inside = (x: number, y: number, z: number): Vec => {
    const [a, b, c] = [(x * cy - z * sy) / wide, y / tall, (x * sy + z * cy) / wide];
    return [a, b * cr - c * sr, b * sr + c * cr];
  };
  const [dx, dy, dz] = inside(0, -TILT, -1);
  const pace = Math.min(tall, wide) / Math.sqrt(1 + TILT * TILT);
  const midX = cx + at[0] * reach;
  const midY = floor - at[1] * reach + at[2] * reach * TILT;
  const box = far * reach;
  for (let y = Math.max(0, Math.floor(midY - box)); y <= midY + box && y < height; y++) {
    for (let x = Math.max(0, Math.floor(midX - box)); x <= midX + box && x < width; x++) {
      if (gone > 0 && ditherAt(x, y) < gone) continue;
      const wx = (x + 0.5 - midX) / reach;
      const wy = (midY - y - 0.5) / reach;
      if (wx * wx + wy * wy > far * far) continue;
      const [ox, oy, oz] = inside(wx, wy + far * TILT, far);
      let t = 0;
      let [qx, qy, qz, d] = [0, 0, 0, 1];
      for (let n = 0; n < 28 && t < far * 2.2; n++) {
        qx = Math.abs(ox + dx * t) - core[0];
        qy = Math.abs(oy + dy * t) - core[1];
        qz = Math.abs(oz + dz * t) - core[2];
        const [mx, my, mz] = [qx > 0 ? qx : 0, qy > 0 ? qy : 0, qz > 0 ? qz : 0];
        d = Math.sqrt(mx * mx + my * my + mz * mz) - round;
        if (d < 0.004) break;
        t += d * pace;
      }
      if (d >= 0.02) continue;
      const [lx, ly, lz] = [ox + dx * t, oy + dy * t, oz + dz * t];
      const [mx, my, mz] = [(qx > 0 ? qx : 0) * Math.sign(lx), (qy > 0 ? qy : 0) * Math.sign(ly), (qz > 0 ? qz : 0) * Math.sign(lz)];
      // Back out to the picture's sides, for the light.
      const [b, c] = [my * cr + mz * sr, -my * sr + mz * cr];
      let nx = (mx * cy + c * sy) / wide;
      let ny = b / tall;
      let nz = (-mx * sy + c * cy) / wide;
      const n = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);
      nx *= n;
      ny *= n;
      nz *= n;

      const end = Math.abs(mx) / round; // 1 on the two ends
      const patch = cloud(lx * 0.5 + lz * 0.35 + 8, ly * 0.8 + 4);
      const facing = nx * LX + ny * LY + nz * LZ;
      let v = 0.1 + (facing > -0.2 ? (facing + 0.2) / 1.2 : 0) * 0.7 + patch * 0.055 + (hash((lx * 90) | 0, ((ly + lz) * 90) | 0) - 0.5) * 0.06;
      if (wound > 0) {
        const [angle, out] = [Math.atan2(lz, ly), Math.sqrt(ly * ly + lz * lz)];
        v -= wound * (end > 0.55 ? Math.max(0, sine(angle - out * 26)) * 0.3 : Math.max(0, sine(angle * 2 + lx * 9 + patch)) * 0.13);
      } else if (end > 0.9 && lx < 0) v += sine(lz * 46 + ly * ly * 30) * 0.05; // the marks the wire leaves
      v += windowAt(nx, ny + patch * 0.06, nz, 0.5) * 0.12;
      if (Math.abs(lx - CUT) < 0.014 && at[1] + ly > cut) v -= 0.5;
      const low = at[1] + ly * tall; // near the board it's in its own shadow
      if (low < 0.1 && !roll) v -= (0.1 - low) * 2.4;
      px[y * width + x] = tone(RAW, x, y, v);
    }
  }
}

const LINE = { light: packed("#171717")[0], dark: packed("#fafafa")[0] };

/** The wire, held tight between two wooden handles. `front` is the half that's nearer to you than the clay. */
export function drawWire(px: Uint32Array, width: number, height: number, { cx, floor, reach }: Spot, { up, gone }: { up: number; gone: number }, front: boolean, dark: boolean) {
  const edge = up < BLOCK[1] * 2 ? BLOCK[2] : 0; // inside the clay you can't see it
  const place = (along: number) => [cx + (CUT * COS + along * SIN) * reach, floor - up * reach + (-CUT * SIN + along * COS) * reach * TILT];
  const [from, to] = front ? [edge, 1.02] : [-1.02, -edge];
  const [[x0, y0], [x1, y1]] = [place(from), place(to)];
  const put = (x: number, y: number, c: number) => {
    if (x >= 0 && y >= 0 && x < width && y < height && ditherAt(x, y) >= gone) px[y * width + x] = c;
  };
  const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)));
  for (let i = 0; i <= n; i++) {
    const [x, y] = [Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n)];
    put(x, y, dark ? LINE.dark : LINE.light);
  }
  const [hx, hy] = front ? [x1, y1] : [x0, y0];
  const [half, thick] = [Math.round(reach * 0.11), Math.max(4, Math.round(reach * 0.075))];
  const wood = dark ? WOOD.dark : WOOD.light;
  for (let y = -half; y <= half; y++) {
    const end = Math.abs(y) === half ? 1 : 0; // rounded ends
    for (let x = end; x < thick - end; x++) put(Math.round(hx - thick / 2) + x, Math.round(hy) + y, tone(wood, x, y, 0.5 - (x / thick) * 0.55 + (y === -half ? 0.25 : 0)));
  }
}

const DROPS = 18;

/** What flies off when it hits the wheel: drops go out all the way round, up, and back down. */
export function drawSplash(px: Uint32Array, width: number, height: number, { cx, floor, reach }: Spot, ms: number) {
  if (ms < 20 || ms > 620) return;
  const t = ms / 1000;
  for (let i = 0; i < DROPS; i++) {
    const angle = ((i + hash(i, 3)) / DROPS) * TAU;
    const out = 0.52 + (0.5 + hash(i, 5) * 1.5) * t;
    const up = hash(i, 9) * 0.14 + (0.9 + hash(i, 11) * 1.7) * t - 5.4 * t * t;
    const [across, near] = [Math.cos(angle) * out, Math.sin(angle) * out];
    if (up < 0 || (near < 0 && Math.abs(across) < 0.62)) continue; // landed, or behind the clay
    const x = Math.round(cx + across * reach);
    const y = Math.round(floor + (near * TILT - up) * reach);
    const size = hash(i, 7) > 0.6 ? 3 : 2;
    for (let a = 0; a < size; a++) {
      for (let b = 0; b < size; b++) {
        if (x + a >= 0 && y + b >= 0 && x + a < width && y + b < height) px[(y + b) * width + x + a] = tone(RAW, x + a, y + b, 0.62 - b * 0.14);
      }
    }
  }
}
