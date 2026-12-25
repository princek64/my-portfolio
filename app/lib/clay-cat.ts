// The kitten that moves into the pot. It's made the way the pot is: round lumps pushed together, lit by
// the same window and drawn with the same pixels. Only the eyes, the nose and the mouth are put down
// one pixel at a time, because at this size that's what makes a face.
// This file is what it looks like. clay-cat-life.ts decides what it does.
import { TOP, clamp, packed } from "./clay.ts";
import type { Pot } from "./clay.ts";
import { LX, LY, LZ, TILT, ditherAt, hash, lipOf } from "./clay-paint.ts";
import type { Spot } from "./clay-paint.ts";

// The kitten is measured in its own small steps, about one pixel each on a big screen. `x` goes right,
// `y` up and `z` towards you, from the front edge of the pot's mouth.
type V3 = readonly [number, number, number];

/** How the kitten is holding itself. All of it moves on springs in clay-cat-life.ts. */
export type Pose = {
  /** The head: how far it has turned right, up, and tipped over to the right, in radians. */
  yaw: number;
  pitch: number;
  roll: number;
  /** How far the head is to the side, and how high it is. 0 is chin on the rim. */
  x: number;
  y: number;
  /** The eyes, from -1 to 1 each way. */
  lookX: number;
  lookY: number;
  /** 0 is wide open, 1 is shut. */
  lids: number;
  /** Shut eyes curve up when it's happy, and down when it's asleep. */
  happy: boolean;
  /** 0 is a slit, 1 is as big as it gets. */
  pupil: number;
  /** Each ear, turned out to the side, and both of them laid back. Radians. */
  ears: [number, number];
  back: number;
  /** Pulled up tall and thin, or squashed when it's less than 0. */
  stretch: number;
  /** Each paw: 0 is inside the pot, 1 is over the rim. */
  paws: [number, number];
  /** The angle of each link of the tail, from the bottom up. 0 is straight up, and right is positive. */
  tail: number[];
  /** 0 breathed out, 1 breathed in. */
  breath: number;
  /** How far the tips of the whiskers trail behind the face. */
  drag: [number, number];
};

export const LINKS = 9;
export const SITTING: Pose = {
  yaw: 0, pitch: 0, roll: 0, x: 0, y: 0, lookX: 0, lookY: 0, lids: 0, happy: false, pupil: 0.6, ears: [0, 0], back: 0, stretch: 0, paws: [1, 1],
  tail: [0.5, 0.42, 0.26, 0.06, -0.12, -0.2, -0.05, 0.4, 0.95], breath: 0, drag: [0, 0],
};

/** Half the kitten's head, in reaches. */
const WIDE = 0.24;
const HALF = 20;
/** Where the middle of the head is when its chin's on the rim. */
const CHIN = 15;

const COAT = packed("#2b2d36", "#555966", "#858a99", "#b2b7c4", "#dfe2ea");
const WHITE = packed("#6a6a78", "#a5a5b0", "#d6d5da", "#f4f2f1", "#ffffff");
const PINK = packed("#7a4347", "#b56c70", "#e09a9a", "#f4c3bf", "#fde4e0");
const LINE = packed("#1a1718")[0];
/** One for each glaze. They happen to be the four colours cats' eyes come in. */
const EYES = [
  packed("#7a300c", "#c45c14", "#f0952c", "#ffc861", "#fff1c9"),
  packed("#1f4a2c", "#3f8a4c", "#7cc35e", "#bce58c", "#f1fcd6"),
  packed("#173c80", "#2c70cc", "#5aa7f0", "#a0d4fb", "#e8f6ff"),
  packed("#6b430d", "#b57c17", "#e6b52f", "#fadb6c", "#fff6c8"),
];

// What a pixel belongs to.
const NOTHING = 0, BODY = 1, FACE = 2, EAR = 3, TAIL = 4, PAW = 5;

/** What's been built so far: how near you each pixel is, which way it faces and what it's part of. */
type Slab = Record<"z" | "nx" | "ny" | "nz" | "along", Float32Array> & { w: number; h: number; part: Uint8Array };
let slab: Slab | null = null;
function clear(w: number, h: number): Slab {
  if (slab?.w !== w || slab.h !== h) {
    const f = () => new Float32Array(w * h);
    slab = { w, h, z: f(), nx: f(), ny: f(), nz: f(), along: f(), part: new Uint8Array(w * h) };
  }
  slab.part.fill(NOTHING);
  slab.z.fill(-1e6);
  return slab;
}

/** Push a bit of surface onto the slab. Where it's level with what's there, the two run into each other. */
function push(on: Slab, i: number, z: number, nx: number, ny: number, nz: number, part: number, join: number, along: number) {
  const over = z - on.z[i];
  if (over < -join) return;
  if (over >= join || on.part[i] === NOTHING) {
    on.z[i] = z;
    on.nx[i] = nx;
    on.ny[i] = ny;
    on.nz[i] = nz;
    on.part[i] = part;
    on.along[i] = along;
    return;
  }
  const h = 0.5 + (0.5 * over) / join;
  on.z[i] += over * h + join * h * (1 - h);
  on.nx[i] += (nx - on.nx[i]) * h;
  on.ny[i] += (ny - on.ny[i]) * h;
  on.nz[i] += (nz - on.nz[i]) * h;
  if (h > 0.5) {
    on.part[i] = part;
    on.along[i] = along;
  }
}

/** Where the kitten's own measurements land in its picture. */
type Place = { cx: number; cy: number; unit: number };

/** Three rows of numbers that turn a point round. */
type Turn = readonly [V3, V3, V3];
const LEVEL: Turn = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
/** Nod, then turn, then tip. */
function turned(yaw: number, pitch: number, roll: number): Turn {
  const [cy, sy, cp, sp, cr, sr] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch), Math.cos(roll), Math.sin(roll)];
  // Columns are where the face's own right, up and forward end up.
  const tip = ([x, y, z]: V3): V3 => [x * cr + y * sr, -x * sr + y * cr, z];
  const [r, u, a] = [tip([cy, 0, -sy]), tip([-sp * sy, cp, -sp * cy]), tip([cp * sy, sp, cp * cy])];
  return [[r[0], u[0], a[0]], [r[1], u[1], a[1]], [r[2], u[2], a[2]]];
}
const spun = (m: Turn, [x, y, z]: V3): V3 => [m[0][0] * x + m[0][1] * y + m[0][2] * z, m[1][0] * x + m[1][1] * y + m[1][2] * z, m[2][0] * x + m[2][1] * y + m[2][2] * z];
const plus = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

/** A squashed ball. `join` is how softly it runs into what's already there. */
function ball(on: Slab, to: Place, at: V3, size: V3, turn: Turn, part: number, join: number) {
  // The ball as one quadratic, so it can be turned any way and still be solved in one go.
  const q = size.map((s) => 1 / (s * s));
  const Q = (a: number, b: number) => turn[a][0] * q[0] * turn[b][0] + turn[a][1] * q[1] * turn[b][1] + turn[a][2] * q[2] * turn[b][2];
  const [xx, xy, xz, yy, yz, zz] = [Q(0, 0), Q(0, 1), Q(0, 2), Q(1, 1), Q(1, 2), Q(2, 2)];
  const half = (a: number) => Math.hypot(turn[a][0] * size[0], turn[a][1] * size[1], turn[a][2] * size[2]) * to.unit;
  const [sx, sy, hx, hy] = [to.cx + at[0] * to.unit, to.cy - (at[1] - at[2] * TILT) * to.unit, half(0), half(1)];
  for (let y = Math.max(0, Math.floor(sy - hy)); y <= sy + hy && y < on.h; y++) {
    const dy = (sy - y - 0.5) / to.unit;
    for (let x = Math.max(0, Math.floor(sx - hx)); x <= sx + hx && x < on.w; x++) {
      const dx = (x + 0.5 - sx) / to.unit;
      const b = xz * dx + yz * dy;
      const d = b * b - zz * (xx * dx * dx + 2 * xy * dx * dy + yy * dy * dy - 1);
      if (d <= 0) continue;
      const dz = (Math.sqrt(d) - b) / zz;
      const nx = xx * dx + xy * dy + xz * dz;
      const ny = xy * dx + yy * dy + yz * dz;
      const nz = xz * dx + yz * dy + zz * dz;
      const k = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);
      push(on, y * on.w + x, at[2] + dz, nx * k, ny * k, nz * k, part, join, 0);
    }
  }
}

type Point = readonly [number, number, number, number];
/** A round limb through some points, thicker or thinner at each. */
function limb(on: Slab, to: Place, points: readonly Point[], part: number, join: number) {
  const n = points.length - 1;
  for (let k = 0; k < n; k++) {
    const [[ax, ay, az, ar], [bx, by, bz, br]] = [points[k], points[k + 1]];
    const [ex, ey] = [bx - ax, by - ay];
    const long = ex * ex + ey * ey || 1;
    const r = Math.max(ar, br);
    const x1 = Math.min(on.w - 1, to.cx + (Math.max(ax, bx) + r) * to.unit);
    const y1 = Math.min(on.h - 1, to.cy - (Math.min(ay, by) - r) * to.unit);
    for (let y = Math.max(0, Math.floor(to.cy - (Math.max(ay, by) + r) * to.unit)); y <= y1; y++) {
      const wy = (to.cy - y - 0.5) / to.unit;
      for (let x = Math.max(0, Math.floor(to.cx + (Math.min(ax, bx) - r) * to.unit)); x <= x1; x++) {
        const wx = (x + 0.5 - to.cx) / to.unit;
        const t = clamp(((wx - ax) * ex + (wy - ay) * ey) / long, 0, 1);
        const [dx, dy, size] = [wx - ax - ex * t, wy - ay - ey * t, ar + (br - ar) * t];
        const d = size * size - dx * dx - dy * dy;
        if (d > 0) push(on, y * on.w + x, az + (bz - az) * t + Math.sqrt(d), dx / size, dy / size, Math.sqrt(d) / size, part, join, (k + t) / n);
      }
    }
  }
}

/** An ear: a leaf with a hollow front. */
function ear(on: Slab, to: Place, head: V3, turn: Turn, side: number, out: number, back: number, fat: number, tall: number) {
  const root = plus(head, spun(turn, [side * 10.6 * fat, 6.5 * tall, -3]));
  // Its own up and across, before the head turns it.
  const [co, so, cb, sb] = [Math.cos(out), Math.sin(out), Math.cos(back), Math.sin(back)];
  const up = spun(turn, [side * (5 + 5 * back + 5 * so), 18.5 * cb, -1 - 13 * sb]);
  const across = spun(turn, [8.4 * co * fat, -4.4 * side * co, -8.4 * so * side]);
  const det = across[0] * up[1] - across[1] * up[0];
  if (Math.abs(det) < 8) return;
  // Which way the hollow faces.
  const face = [across[1] * up[2] - across[2] * up[1], across[2] * up[0] - across[0] * up[2], det];
  const k = 1 / Math.hypot(face[0], face[1], face[2]);
  const wide = 1 / Math.hypot(...across);
  const pts = [[-1, 0], [1, 0], [0, 1]].map(([u, v]) => [root[0] + across[0] * u + up[0] * v, root[1] + across[1] * u + up[1] * v]);
  const y0 = to.cy + root[2] * TILT * to.unit;
  const [xs, ys] = [pts.map((p) => to.cx + p[0] * to.unit), pts.map((p) => y0 - p[1] * to.unit)];
  for (let y = Math.max(0, Math.floor(Math.min(...ys) - 1)); y <= Math.max(...ys) + 1 && y < on.h; y++) {
    const dy = (y0 - y - 0.5) / to.unit - root[1];
    for (let x = Math.max(0, Math.floor(Math.min(...xs) - 1)); x <= Math.max(...xs) + 1 && x < on.w; x++) {
      const dx = (x + 0.5 - to.cx) / to.unit - root[0];
      const u = (dx * up[1] - dy * up[0]) / det;
      const v = (dy * across[0] - dx * across[1]) / det;
      if (v < 0 || v > 1) continue;
      const half = (1 - v) ** 0.75 * (0.86 + 0.32 * Math.sin(Math.min(v * 1.4, 1) * Math.PI * 0.5));
      if (Math.abs(u) > half) continue;
      const lean = u / half;
      const front = det > 0;
      const bend = (front ? -0.5 : 0.75) * lean;
      const s = front ? k : -k;
      const n: V3 = [face[0] * s + across[0] * wide * bend, face[1] * s + across[1] * wide * bend, face[2] * s + across[2] * wide * bend];
      const l = 1 / Math.hypot(...n);
      // `along` says what's painted there: 1 is the pink inside.
      push(on, y * on.w + x, root[2] + across[2] * u + up[2] * v, n[0] * l, n[1] * l, n[2] * l, EAR, 1.5, front && Math.abs(lean) < 0.62 && v < 0.8 ? 1 : 0);
    }
  }
}

/** A shade of fur. Softer steps than the pot's, or a face this small gets lost in the dots. */
function fur(tones: Uint32Array, x: number, y: number, light: number) {
  const v = light <= 0 ? 0 : light >= 1 ? 3.999 : light * 4;
  const k = v | 0;
  return tones[(v - k - 0.5) * 1.9 + 0.5 > ditherAt(x, y) ? k + 1 : k];
}

/** How big the kitten's picture is, for a wheel of this size, and where the middle of the rim's front edge is in it. */
export function roomFor(reach: number) {
  const unit = (reach * WIDE) / HALF;
  return { unit, w: Math.ceil(80 * unit), h: Math.ceil(68 * unit), cx: Math.round(40 * unit), cy: Math.round(52 * unit) };
}
export type Room = ReturnType<typeof roomFor>;

/** How wide and how tall it is right now. Cats are liquid: it goes thin to get down a narrow neck. */
function shapeOf({ y, stretch }: Pose, mouth: number) {
  const thin = 1 - (1 - clamp(mouth / 21, 0.5, 1)) * clamp((-y - 2) / 12, 0, 1);
  return [thin * (1 - stretch * 0.7), (1 + stretch) / Math.sqrt(thin)];
}

/** Draw the kitten into its own little picture. Nothing's hidden by the pot yet. */
export function drawCat(px: Uint32Array, room: Room, pose: Pose, eyes: number, mouth = 40) {
  const { w, h, unit } = room;
  const on = clear(w, h);
  px.fill(0);
  // The head only ever moves by whole pixels, so the face doesn't shimmer.
  const hx = Math.round(pose.x * unit);
  const [fat, tall] = shapeOf(pose, mouth);
  const hy = Math.round((pose.y + CHIN * tall) * unit);
  const to: Place = { cx: room.cx, cy: room.cy, unit };
  const head: V3 = [hx / unit, hy / unit, 0];
  const turn = turned(pose.yaw, pose.pitch, pose.roll);
  const pulled = ([x, y, z]: V3): V3 => [x * fat, y * tall, z * fat];
  const bit = (at: V3, size: V3, join: number) => ball(on, to, plus(head, spun(turn, pulled(at))), pulled(size), turn, FACE, join);

  // Behind the head: the tail and the shoulders.
  const tail: Point[] = [[Math.min(17, mouth * 0.6), head[1] - 33, -20, 3.4]];
  pose.tail.forEach((a, i) => {
    const [x, y] = tail[i];
    tail.push([x + Math.sin(a) * 5.2, y + Math.cos(a) * 5.2, -20, 3.4 - i * 0.05]);
  });
  limb(on, to, tail, TAIL, 1);
  ball(on, to, [head[0] * 0.6, head[1] - 22, -14], [18.5, 17 + pose.breath, 15], LEVEL, BODY, 3);

  ear(on, to, head, turn, -1, pose.ears[0], pose.back, fat, tall);
  ear(on, to, head, turn, 1, pose.ears[1], pose.back, fat, tall);
  bit([0, 0.5, 0], [19.4, 15.6, 16], 1);
  bit([-8.5, -4.6, 3], [11.6, 9.8, 11], 4);
  bit([8.5, -4.6, 3], [11.6, 9.8, 11], 4);
  bit([-3.2, -7.4, 11.6], [5, 3.9, 4.6], 2.4);
  bit([3.2, -7.4, 11.6], [5, 3.9, 4.6], 2.4);
  bit([0, -11, 10.5], [4.2, 3, 4.2], 2);

  // Colour and light.
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const part = on.part[i];
      if (part === NOTHING) continue;
      const l = 1 / Math.sqrt(on.nx[i] * on.nx[i] + on.ny[i] * on.ny[i] + on.nz[i] * on.nz[i]);
      const facing = (on.nx[i] * LX + on.ny[i] * LY + on.nz[i] * LZ) * l;
      const day = facing > -0.4 ? (facing + 0.4) / 1.4 : 0;
      const rim = 1 - on.nz[i] * l;
      let v = 0.16 + day * 0.6 + rim * rim * rim * 0.12;
      let tones = COAT;
      const wx = (x + 0.5 - to.cx) / unit;
      const wy = (to.cy - y - 0.5) / unit;
      if (part === FACE) {
        const [dx, dy, dz] = [wx - head[0], wy - head[1], on.z[i]];
        const fx = (turn[0][0] * dx + turn[1][0] * dy + turn[2][0] * dz) / fat;
        const fy = (turn[0][1] * dx + turn[1][1] * dy + turn[2][1] * dz) / tall;
        const fz = turn[0][2] * dx + turn[1][2] * dy + turn[2][2] * dz;
        const ax = Math.abs(fx);
        if (fz > 0) {
          // White round the mouth, and up between the eyes.
          if ((ax / 7.8) ** 2 + ((fy + 9) / 4.9) ** 2 < 1 || (fy > -8 && fy < 5 && ax < 2.8 * (1 - (fy + 8) / 13) + 0.5)) {
            tones = WHITE;
            v += 0.16;
          } else if (fy > 8.2 - ax * 0.12 && Math.min(ax, Math.abs(ax - 4.4)) < 0.85) v -= 0.25; // three stripes
          else if (ax > 14.5 && Math.abs(Math.abs(fy + 5) - 1.9) < 0.75) v -= 0.22; // and two on each cheek
          if (tones === COAT && fy < -10) v -= (-10 - fy) * 0.04;
        }
      } else if (part === EAR) {
        if (on.along[i]) {
          tones = PINK;
          v = v * 0.55 + 0.2;
        }
      } else if (part === BODY) {
        v -= 0.34; // in the pot, under its own head
        if (Math.abs(wx - head[0]) < 9) tones = WHITE;
      } else if (part === TAIL) {
        const a = on.along[i];
        if (a > 0.86) tones = WHITE;
        else if ((a * 6.5) % 1 < 0.3) v -= 0.16;
      }
      px[i] = fur(tones, x, y, v + (hash(x, y) - 0.5) * 0.02);
    }
  }
  face(px, room, turn, hx, hy, fat, tall, pose, EYES[eyes]);
}

/** A whisker. It gets its colour when the kitten's put on the page, and it only shows against the page. */
const HAIR = 1;

/** The eyes, the nose, the mouth and the whiskers, each on whole pixels. */
function face(px: Uint32Array, { w, h, cx, cy, unit }: Room, turn: Turn, hx: number, hy: number, fat: number, tall: number, pose: Pose, iris: Uint32Array) {
  const put = (x: number, y: number, c: number) => {
    if (x >= 0 && y >= 0 && x < w && y < h) px[y * w + x] = c;
  };
  const at = (p: V3) => {
    const [x, y, z] = spun(turn, [p[0] * fat, p[1] * tall, p[2]]);
    return [cx + hx + x * unit, cy - hy - (y - z * TILT) * unit, z];
  };

  // Whiskers, from the edge of the cheek out.
  for (const side of [-1, 1]) {
    for (const [from, to] of [[-4.5, -2.6], [-8, -9.6]]) {
      const [x0, y0] = at([side * 16, from, 8]);
      const [x1, y1] = at([side * 27.5, to, 5]);
      const [ex, ey] = [x1 + pose.drag[0] * unit, y1 - pose.drag[1] * unit];
      const n = Math.ceil(Math.max(Math.abs(ex - x0), Math.abs(ey - y0)));
      for (let s = 0; s <= n; s++) {
        const [x, y] = [Math.floor(x0 + ((ex - x0) * s) / n), Math.floor(y0 + ((ey - y0) * s) / n)];
        if (x >= 0 && y >= 0 && x < w && y < h && !px[y * w + x]) px[y * w + x] = HAIR;
      }
    }
  }

  for (const side of [-1, 1]) {
    const [ex, ey] = at([side * 8.8, -1.4, 13.5]);
    // The eye that's further round is narrower.
    const facing = turn[2][0] * side * 0.5 + turn[2][2];
    if (facing < 0.3) continue;
    const ew = Math.max(3, Math.round(9 * unit * fat * clamp(facing * 1.08, 0, 1)));
    const eh = Math.max(4, Math.round(9.6 * unit));
    const [left, top] = [Math.round(ex - ew / 2), Math.round(ey - eh / 2)];
    const inside = (i: number, j: number) => Math.abs((i + 0.5) / (ew / 2) - 1) ** 2.1 + Math.abs((j + 0.5) / (eh / 2) - 1) ** 2.1 <= 1.02;
    if (pose.lids > 0.8) {
      // Shut: one curved line.
      const deep = Math.max(1, Math.round(eh * 0.26));
      for (let i = 0; i < ew; i++) {
        const u = Math.abs((i + 0.5) / (ew / 2) - 1);
        const bow = Math.round(u ** 2.4 * deep);
        put(left + i, top + (pose.happy ? Math.round(eh * 0.36) + bow : Math.round(eh * 0.5) + deep - bow), LINE);
      }
      continue;
    }
    // The lid comes down further on the outside, so it looks sleepy and not cross.
    const lidAt = (i: number) => Math.round(pose.lids * eh * (1 + 0.45 * clamp(side * ((i + 0.5) / (ew / 2) - 1), 0, 1) ** 2));
    const lid = lidAt(side < 0 ? ew - 1 : 0);
    const slim = ew < 7; // no room for an outline down the sides
    // An even number of pixels in an even eye, and odd in an odd one, so it's always in the middle.
    const pw = Math.max(2 - (ew % 2), 2 * Math.round(((ew - (slim ? 1 : 2)) * (0.42 + 0.42 * pose.pupil) - (ew % 2)) / 2) + (ew % 2)) + 0.02;
    const ph = eh * 0.8;
    const [gx, gy] = [Math.round(pose.lookX * ew * 0.15), Math.round(-pose.lookY * eh * 0.12)];
    for (let j = lid; j < eh; j++) {
      for (let i = 0; i < ew; i++) {
        if (!inside(i, j) || j < lidAt(i)) continue;
        const [u, v] = [(i + 0.5 - ew / 2 - gx) / (pw / 2), (j + 0.5 - eh / 2 - gy) / (ph / 2)];
        const above = j === lidAt(i) || !inside(i, j - 1);
        const aside = !inside(i - 1, j) || !inside(i + 1, j);
        const low = !inside(i, j + 1);
        put(left + i, top + j, above || u * u + v * v < 1 || (aside && !slim) ? LINE : low ? iris[slim ? 1 : 0] : iris[j < eh * 0.4 ? 1 : slim || j < eh * 0.7 ? 2 : 3]);
      }
    }
    // The window, in the eye, and a bit of light from below.
    const shine = Math.max(1, Math.round(ew * 0.24));
    const [sx, sy] = [left + Math.round(ew * 0.28), top + Math.max(lid + 1, Math.round(eh * 0.2))];
    if (pose.lids < 0.35) for (let j = 0; j < shine; j++) for (let i = 0; i < shine; i++) put(sx + i, sy + j, WHITE[4]);
    if (!slim && unit > 0.6 && pose.lids < 0.35) put(left + Math.round(ew * 0.62), top + Math.round(eh * 0.66), iris[3]);
  }

  // The nose, and the mouth under it.
  const [nx, ny] = at([0, -5, 16]);
  const [x, y, m] = [Math.floor(nx), Math.floor(ny), Math.max(2, Math.round(3 * unit))];
  for (let i = -1; i <= 1; i++) put(x + i, y, PINK[2]);
  put(x, y + 1, PINK[1]);
  put(x, y + 2, LINE);
  for (const side of [-1, 1]) {
    for (let i = 1; i < m; i++) put(x + side * i, y + 3, LINE);
    put(x + side * m, y + 2, LINE);
  }
}

/** The pot's mouth, in picture pixels: its middle, how far out the clay goes, and how far out the hole does. */
export function mouthOf(pot: Pot, { cx, floor, reach, tallest }: Spot) {
  const rim = pot.r[TOP] * reach;
  const hole = rim * (1 - lipOf(reach, rim));
  const y = floor - pot.h * tallest;
  return { cx, y, rim, hole, front: Math.round(y + hole * TILT) };
}
type Mouth = ReturnType<typeof mouthOf>;

/** Put the kitten's picture in the pot, behind the front of the rim, and its paws over it. */
export function putCat(px: Uint32Array, width: number, height: number, pic: Uint32Array, room: Room, pose: Pose, { cx, y: top, rim, hole, front }: Mouth, dark: boolean, gone = 0) {
  if (gone >= 1) return;
  /** Where the front of the rim starts to cover it. */
  const edge = (x: number) => {
    const u = (x + 0.5 - cx) / hole;
    return top + (u > -1 && u < 1 ? Math.sqrt(1 - u * u) * hole * TILT : 0);
  };
  const [left, up] = [cx - room.cx, front - room.cy];
  for (let x = Math.max(0, -left); x < room.w && left + x < width; x++) {
    const low = Math.min(edge(left + x), height);
    for (let y = Math.max(0, -up); y < room.h && up + y + 0.5 < low; y++) {
      const c = pic[y * room.w + x];
      if (!c || (gone && ditherAt(x, y) < gone)) continue;
      const i = (up + y) * width + left + x;
      if (c !== HAIR) px[i] = c;
      else if (!px[i]) px[i] = dark ? COAT[2] : COAT[3];
    }
  }
  pose.paws.forEach((over, k) => {
    if (over <= 0) return;
    const { unit } = room;
    const out = Math.min(hole * 0.8, 11.5 * unit);
    const x = Math.round(cx + (k ? out : -out));
    // It comes up inside, goes over the top and lands on the outside.
    const rest = top + Math.sqrt(1 - (out / rim) ** 2) * rim * TILT + 1.6 * unit;
    const y = Math.round(rest - Math.sin(over * Math.PI) * 6 * unit + (1 - over) * 5 * unit) + 0.5;
    paw(px, width, height, x, y, unit, gone, over < 0.5 ? edge : null);
  });
}

/** Whether a point in the big picture is on the kitten, give or take a finger. */
export function onCat(pic: Uint32Array, { w, h, cx, cy, unit }: Room, { paws }: Pose, mouth: Mouth, x: number, y: number) {
  const [dx, dy] = [Math.round(x - mouth.cx), Math.round(y - mouth.front)];
  if (dy > 0) return paws[0] + paws[1] > 1 && dy < 6 * unit && Math.abs(dx) < 16 * unit;
  const near = Math.ceil(2 * unit);
  return [[0, 0], [-near, 0], [near, 0], [0, -near], [0, near]].some(([a, b]) => {
    const [px, py] = [cx + dx + a, cy + dy + b];
    return px >= 0 && py >= 0 && px < w && py < h && pic[py * w + px] > HAIR;
  });
}

/** A paw, and its shadow on the pot. `edge` is there while it's still inside. */
function paw(px: Uint32Array, width: number, height: number, x: number, y: number, unit: number, gone: number, edge: ((x: number) => number) | null) {
  const [rx, ry] = [5 * unit, 4.7 * unit];
  for (let yy = Math.floor(y - ry); yy <= y + ry + 3; yy++) {
    for (let xx = Math.floor(x - rx); xx <= x + rx + 2; xx++) {
      if (xx < 0 || yy < 0 || xx >= width || yy >= height || (gone && ditherAt(xx, yy) < gone)) continue;
      if (edge && yy + 0.5 >= edge(xx)) continue;
      const [u, v] = [(xx + 0.5 - x) / rx, (yy + 0.5 - y) / ry];
      const i = yy * width + xx;
      if (Math.abs(u) ** 2.4 + Math.abs(v) ** 2.4 > 1) {
        const [su, sv] = [u - 1.2 / rx, v - 2 / ry];
        if (!edge && px[i] && su * su + sv * sv < 1) px[i] = dimmed(px[i]);
        continue;
      }
      const facing = u * LX * 0.8 - v * LY * 0.8 + Math.sqrt(1 - Math.min(1, u * u * 0.7 + v * v * 0.7)) * LZ;
      const toe = v > 0.12 && Math.abs(Math.abs(u) - 0.36) < 0.5 / rx;
      px[i] = fur(WHITE, xx, yy, 0.22 + 0.72 * Math.max(0, facing) - (toe ? 0.55 : 0));
    }
  }
}
/** The same colour with less light on it. */
const dimmed = (c: number) => ((c & 0xff000000) | (((c & 0xff) * 0.62) & 0xff) | ((((c >> 8) & 0xff) * 0.6) << 8) | ((((c >> 16) & 0xff) * 0.62) << 16)) >>> 0;
