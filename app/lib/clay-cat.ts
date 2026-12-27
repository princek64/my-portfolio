// My cat, who moves into the pot. The shape was made from photos of the real one, and the coat is the real
// coat: a chest with shoulders, two arms with elbows that lean on the rim, and a head seen from fifteen
// sides. The page bends those pictures into whatever the cat is doing and draws the eyes itself. This file
// is the sums: where every bit of it goes, and what the pot hides. clay-cat-gl.ts puts it on the screen and
// clay-cat-life.ts decides what it does.
import { TOP, clamp } from "./clay.ts";
import type { Pot } from "./clay.ts";
import { TILT, lipOf } from "./clay-paint.ts";
import type { Spot } from "./clay-paint.ts";
import { DEEP, FAR, NEAR } from "./clay-cat-depth.ts";

/** How the cat is holding itself. All of it moves on springs in clay-cat-life.ts. */
export type Pose = {
  /** The head: how far it has turned right, up, and tipped over to the right, in radians. */
  yaw: number;
  pitch: number;
  roll: number;
  /** How far the head is to the side, and how high it is. 0 is sitting up, leaning on its arms. */
  x: number;
  y: number;
  /** The eyes, from -1 to 1 each way. */
  lookX: number;
  lookY: number;
  /** 0 is wide open, 1 is shut. */
  lids: number;
  /** 0 is a slit, 1 is as big as it gets. */
  pupil: number;
  /** Each ear, turned out to the side, and both of them laid back. Radians. */
  ears: [number, number];
  back: number;
  /** Pulled up tall and thin, or squashed when it's less than 0. */
  stretch: number;
  /** Each paw: 0 is inside the pot, 1 is over the rim. */
  paws: [number, number];
  /** And how far it has lifted off the rim again, to knead. */
  knead: [number, number];
  /** 0 breathed out, 1 breathed in. */
  breath: number;
};
export const SITTING: Pose = { yaw: 0, pitch: 0, roll: 0, x: 0, y: 0, lookX: 0, lookY: 0, lids: 0, pupil: 0.72, ears: [0, 0], back: 0, stretch: 0, paws: [1, 1], knead: [0, 0], breath: 0 };

/** The cat is measured in its own small steps, about 3 mm each on the real one. This is half its head, in reaches. */
const WIDE = 0.24;
const HALF = 20;
/** How big one of the cat's steps is on the page, in clay pixels, and the box the cat is drawn in. */
export function roomFor(reach: number) {
  return { unit: (reach * WIDE) / HALF, ...BOX };
}
export type Room = ReturnType<typeof roomFor>;
/** The box around it, in its own steps, from the front of the pot's mouth. */
const BOX = { left: -36, right: 36, up: 62, down: 18 };

/** The pot's mouth, in clay pixels: its middle, how far out the clay goes, and how far out the hole does. */
export function mouthOf(pot: Pot, { cx, floor, reach, tallest }: Spot) {
  const rim = pot.r[TOP] * reach;
  const hole = rim * (1 - lipOf(reach, rim));
  const y = floor - pot.h * tallest;
  const front = Math.round(y + hole * TILT);
  // How wide the pot is level with the front of the rim, and a bit and a bit more below that. Shadows stop there.
  const sides = [0, 1, 2].map((k) => {
    const down = front + k * NECKLINE * ((reach * WIDE) / HALF);
    const row = clamp(((floor - down) / (pot.h * tallest)) * TOP, 0, TOP);
    const i = Math.min(TOP - 1, Math.floor(row));
    return (pot.r[i] + (pot.r[i + 1] - pot.r[i]) * (row - i)) * reach;
  });
  return { cx, y, rim, hole, front, sides };
}
/** How many of the cat's steps there are between those. */
export const NECKLINE = 6;
export type Mouth = ReturnType<typeof mouthOf>;
/** Where the front of the rim starts to cover the cat, at some place across. */
export function edgeAt({ cx, y, hole }: Mouth, x: number) {
  const u = (x - cx) / hole;
  return y + (u > -1 && u < 1 ? Math.sqrt(1 - u * u) * hole * TILT : 0);
}

// ─── The head ─────────────────────────────────────────────────────────────
// `x` goes right, `y` up and `z` towards you. The numbers match the ones it was rendered with.

type V3 = [number, number, number];
type M3 = [V3, V3, V3];
const times = (a: M3, b: M3) => a.map((r) => [0, 1, 2].map((k) => r[0] * b[0][k] + r[1] * b[1][k] + r[2] * b[2][k])) as M3;
export const turn = (m: M3, [x, y, z]: V3): V3 => [m[0][0] * x + m[0][1] * y + m[0][2] * z, m[1][0] * x + m[1][1] * y + m[1][2] * z, m[2][0] * x + m[2][1] * y + m[2][2] * z];
const back = (m: M3): M3 => [0, 1, 2].map((i) => [m[0][i], m[1][i], m[2][i]]) as M3;
const rx = (a: number): M3 => [[1, 0, 0], [0, Math.cos(a), -Math.sin(a)], [0, Math.sin(a), Math.cos(a)]];
const ry = (a: number): M3 => [[Math.cos(a), 0, Math.sin(a)], [0, 1, 0], [-Math.sin(a), 0, Math.cos(a)]];
const rz = (a: number): M3 => [[Math.cos(a), -Math.sin(a), 0], [Math.sin(a), Math.cos(a), 0], [0, 0, 1]];
const RAD = Math.PI / 180;

/** The sides it was photographed from, in degrees: turned right, and up. */
export const YAWS = [-44, -22, 0, 22, 44];
export const PITCHES = [-18, 3, 24];
/** How wide and tall each picture is, in its own steps, and how many pixels a step is. */
export const CELL = { w: 56, h: 46, px: 6 };
/** Points along and down each picture where we know how near the cat is. */
export const GRID = { w: 21, h: 17 };

const CAMERA = rx(11.5 * RAD);
const NECK: V3 = [0, -6, -6]; // the head turns about this
const MIDDLE: V3 = [0, 0.3, 3.5]; // and this is in the middle of every picture
const LEVER: V3 = [MIDDLE[0] - NECK[0], MIDDLE[1] - NECK[1], MIDDLE[2] - NECK[2]];
/** The right eye: the middle of its opening, which way it runs from the nose outwards, up it, and out of it. The left one is the mirror of it. */
const EYE: V3 = [6.613, -1.248, 14.099];
const EYE_RUNS: V3[] = [[0.871, 0.315, -0.544], [-0.614, 1.035, -0.067], [0.422, 0.306, 0.853]];
/** The middle of the ball behind it. From there it looks straight at you. */
const EYEBALL: V3 = [6.78, -0.68, 10.44];
export const BALL = 3.3;
/** Where the neck is on the page when it's sitting, up from the front of the pot's mouth. */
const NECK_UP = 30;
const facing = (yaw: number, pitch: number) => times(CAMERA, times(ry(yaw), rx(-pitch)));

/** How far down a picture the eyes are, in pixels. */
export const eyesDown = (i: number, j: number) => (CELL.h / 2 - turn(facing(YAWS[i] * RAD, PITCHES[j] * RAD), [-MIDDLE[0], EYE[1] - MIDDLE[1], EYE[2] - MIDDLE[2]])[1]) * CELL.px;

/** Every grid point of every picture, on the head itself, and how much of an ear it is: below 0 for the left one. */
let points: Float32Array | null = null;
const PER = GRID.w * GRID.h;
function onHead() {
  if (points) return points;
  points = new Float32Array(YAWS.length * PITCHES.length * PER * 4);
  const near = atob(DEEP);
  let at = 0;
  for (const pitch of PITCHES) {
    for (const yaw of YAWS) {
      const undo = back(facing(yaw * RAD, pitch * RAD));
      for (let g = 0; g < PER; g++) {
        const z = FAR + ((NEAR - FAR) * near.charCodeAt(at / 4)) / 255;
        const p = turn(undo, [((g % GRID.w) / (GRID.w - 1) - 0.5) * CELL.w, (0.5 - Math.floor(g / GRID.w) / (GRID.h - 1)) * CELL.h, z]);
        const [x, y] = [p[0], p[1] + MIDDLE[1]];
        const up = Math.min(1, Math.max(0, (y - 5 + Math.max(0, Math.abs(x) - 8) * 0.5) / 7)) * Math.min(1, Math.max(0, (Math.abs(x) - 5) / 3.5));
        points.set([...p, up * Math.sign(x)], at);
        at += 4;
      }
    }
  }
  return points;
}

/** A row of numbers from low to high, and where `v` falls: the one below it, and how far on to the next. */
function between(row: number[], v: number) {
  let i = 0;
  while (i < row.length - 2 && v > row[i + 1]) i++;
  return [i, Math.min(1, Math.max(0, (v - row[i]) / (row[i + 1] - row[i])))];
}
/** How far on from one picture the next one takes over, and over how much of the way you see a bit of both. */
const SEAMS = { yaw: [0.68, 0.5, 0.5, 0.32], pitch: [0.5, 0.5] };
const MIXED = 0.1;
/** The nearest angle where you only see one picture. The head passes the ones in between, and never stops there. */
export function clear(way: "yaw" | "pitch", angle: number) {
  const row = way === "yaw" ? YAWS : PITCHES;
  const [i, t] = between(row, angle / RAD);
  const off = t - SEAMS[way][i];
  const by = MIXED / 2 + 0.01;
  return Math.abs(off) < by ? (row[i] + (row[i + 1] - row[i]) * (SEAMS[way][i] + (off < 0 ? -by : by))) * RAD : angle;
}
const EAR: V3 = [11.3, 6.5, 1]; // the root of an ear
/** Which way the ear goes back: about the line across its root. */
function earTurn(side: number, out: number, laid: number) {
  return times(rz(-side * out * 0.55), times(ry(side * (out * 0.9 + laid * 0.5)), rx(-laid * 0.9)));
}

/** Which pictures to use for a pose, how much of each, and where all their points go, in the cat's steps from the mouth. */
export function headAt(pose: Pose) {
  const all = onHead();
  const [i, u] = between(YAWS, pose.yaw / RAD);
  const [j, v] = between(PITCHES, pose.pitch / RAD);
  // It goes from one picture to the next quickly, so you don't see both.
  const lean = (t: number, seam: number) => {
    const k = Math.min(1, Math.max(0, (t - seam) / MIXED + 0.5));
    return k * k * (3 - 2 * k);
  };
  const [p, q] = [lean(u, SEAMS.yaw[i]), lean(v, SEAMS.pitch[j])];
  // The top of the head comes up from behind as it looks down. Only the lower picture has it, so that one goes
  // under the other early on, and what comes into view is solid fur from the start.
  const early = Math.min(1, (1 - v) * 8);
  const now = times(rz(-pose.roll), facing(pose.yaw, pose.pitch));
  const [ox, oy] = [pose.x, NECK_UP + pose.y];
  const [wide, tall] = [1 - pose.stretch * 0.6, 1 + pose.stretch];
  const put = (p: V3): [number, number, number] => {
    const [x, y, z] = turn(now, [p[0] + LEVER[0], p[1] + LEVER[1], p[2] + LEVER[2]]);
    return [ox + x * wide, oy + y * tall, z];
  };
  const ears = [earTurn(-1, pose.ears[0], pose.back), earTurn(1, pose.ears[1], pose.back)];
  const still = Math.abs(pose.ears[0]) + Math.abs(pose.ears[1]) + Math.abs(pose.back) < 0.002;
  const views = [[0, 0], [1, 0], [0, 1], [1, 1]]
    .map(([a, b]) => ({ a: a + i, b: b + j, much: (a ? p : 1 - p) * (b ? q : 1 - q), under: b ? 0 : (a ? p : 1 - p) * early }))
    .filter(({ much, under }) => much > 0 || under > 0.004)
    .map(({ a, b, much, under }) => {
      const from = (b * YAWS.length + a) * PER * 4;
      const to = new Float32Array(PER * 2);
      for (let g = 0; g < PER; g++) {
        const k = from + g * 4;
        let p: V3 = [all[k], all[k + 1], all[k + 2]];
        const ear = all[k + 3];
        if (ear && !still) {
          const side = Math.sign(ear);
          const root: V3 = [EAR[0] * side - MIDDLE[0], EAR[1] - MIDDLE[1], EAR[2] - MIDDLE[2]];
          const q = turn(ears[side < 0 ? 0 : 1], [p[0] - root[0], p[1] - root[1], p[2] - root[2]]);
          const e = Math.abs(ear);
          p = [p[0] + (q[0] + root[0] - p[0]) * e, p[1] + (q[1] + root[1] - p[1]) * e, p[2] + (q[2] + root[2] - p[2]) * e];
        }
        const [x, y] = put(p);
        to[g * 2] = x;
        to[g * 2 + 1] = y;
      }
      return { view: [a, b] as [number, number], much, under, to };
    });
  // The page draws the eyes, lids and all. For each one: where its opening is, how to get from the page back onto
  // it, which way it sticks out, where the ball is, and how to undo the ball's own turning.
  const eyes = [-1, 1].map((side) => {
    const flip = ([x, y, z]: V3): V3 => [x * side, y, z];
    const at = put(flip([EYE[0], EYE[1] - MIDDLE[1], EYE[2] - MIDDLE[2]]));
    const [along, up, out] = EYE_RUNS.map((way) => turn(now, flip(way))).map(([x, y]) => [x * wide, y * tall]);
    const size = along[0] * up[1] - up[0] * along[1];
    return {
      at: at.slice(0, 2) as [number, number],
      onto: [up[1] / size, -along[1] / size, -up[0] / size, along[0] / size],
      out,
      ball: put(flip([EYEBALL[0], EYEBALL[1] - MIDDLE[1], EYEBALL[2] - MIDDLE[2]])).slice(0, 2) as [number, number],
      undo: back(times(now, times(ry(pose.lookX * 0.34), rx(-11.5 * RAD - pose.lookY * 0.26)))),
    };
  });
  return { views, eyes };
}

// ─── The rest of it ───────────────────────────────────────────────────────

/** The pictures of the chest, the right arm and its shadow: the box each one covers, in the cat's steps from the mouth. */
export const BODY = { left: -28, top: 39, w: 56, h: 48 };
export const ARM = { left: 0, top: 15.5, w: 28, h: 24 };
export const SHADE = { left: -4, top: 3, w: 36, h: 17 };
/** The pot it was photographed in, and where the right elbow was. */
const VASE = { rim: 31.7, hole: 27.5 };
const ELBOW = [19, 5.9];
/** Where some spot in one of those pictures goes. */
export type Move = (x: number, y: number) => [number, number];
const ease = (from: number, to: number, v: number) => {
  const k = clamp((v - from) / (to - from), 0, 1);
  return k * k * (3 - 2 * k);
};

/** The chest hangs from the head while the cat climbs, and from the shoulders once its arms are over the rim. */
export function bodyAt(pose: Pose, { hole }: Mouth, { unit }: Room): Move {
  const held = ease(0.25, 1, Math.max(...pose.paws));
  const down = pose.y * (1 - 0.65 * held) - (1 - held) * 6 + pose.breath * 0.35;
  const swell = 1 + pose.breath * 0.012;
  // Cats are liquid: it goes thin to get down a narrow neck. Its own neck stays as it is, or you'd see past the head.
  const thin = Math.min(1, (hole / unit + 1) / 27);
  return (x, y) => {
    const wide = (thin + (1 - thin) * ease(0, 30, y)) * swell * (1 - pose.stretch * 0.5);
    return [x * wide + pose.x * (0.15 + 0.45 * ease(8, 34, y)), y * swell + down];
  };
}

/** An arm. It comes up inside, goes over the top and lands with its elbow on the rim. */
export function armAt(pose: Pose, k: 0 | 1, mouth: Mouth, room: Room): Move {
  const [side, over] = [k ? 1 : -1, pose.paws[k]];
  const [r, h] = [mouth.rim / room.unit, mouth.hole / room.unit];
  const shoulder = bodyAt(pose, mouth, room);
  // The paw is up while it comes over the edge, and drops onto the outside.
  const lift = -30 * (1 - ease(0, 0.55, over)) + 3.5 * ease(0.2, 0.5, over) * (1 - ease(0.6, 1, over)) + pose.knead[k] * 0.9;
  const bend = -side * (1.2 * (1 - ease(0.5, 1, over)) + pose.knead[k] * 0.13);
  const [co, si] = [Math.cos(bend), Math.sin(bend)];
  // How far the outside of the rim has curved up by some place across, here and on the pot it was photographed in.
  const curve = (x: number, out: number, hole: number) => (hole - Math.sqrt(Math.max(0, out * out - x * x))) * TILT;
  // On a narrower pot the paws go closer together, and the elbows come in as far as they need to.
  const small = Math.min(1, r / VASE.rim);
  const tuck = (x: number) => {
    const a = side * x;
    const paw = Math.min(a, 14) - 2.5 * (1 - small) * ease(0, 6, a);
    return side * (paw + Math.max(0, a - 14) * Math.max(0.3, 1 - (1 - small) * 2.2));
  };
  return (x, y) => {
    const [ax, ay] = [x - side * ELBOW[0], y - ELBOW[1]];
    const [bx, by] = [side * ELBOW[0] + ax * co - ay * si, ELBOW[1] + ax * si + ay * co + lift];
    const near = Math.min(Math.abs(bx), 26);
    const on: [number, number] = [tuck(bx), by + curve(Math.abs(tuck(side * near)), r, h) - curve(near, VASE.rim, VASE.hole)];
    // Its top end is part of the shoulder, so that goes where the chest goes.
    const [sx, sy] = shoulder(x, y);
    const up = ease(7, 15, y) * ease(0.6, 1, over);
    return [on[0] + (sx - on[0]) * up, on[1] + (sy - on[1]) * up];
  };
}

/** Whether a point in the big picture is on the cat, give or take a finger. */
export function onCat(room: Room, pose: Pose, mouth: Mouth, x: number, y: number) {
  const { unit } = room;
  const [dx, up] = [(x - mouth.cx) / unit, (mouth.front - y) / unit];
  const onArm = [0, 1].some((k) => {
    if (pose.paws[k] < 0.8) return false;
    const move = armAt(pose, k as 0 | 1, mouth, room);
    return [[8.3, 0.5], [13, 3.5], [19, 5]].some(([ax, ay]) => {
      const [px, py] = move(k ? ax : -ax, ay);
      return Math.hypot(dx - px, up - py) < 8;
    });
  });
  if (onArm) return true;
  if (up <= 0) return false;
  const [hx, hy] = turn(times(rz(-pose.roll), facing(pose.yaw, pose.pitch)), [0, 5, 9]);
  const [ex, ey] = [dx - pose.x - hx, up - NECK_UP - pose.y - hy];
  if (Math.hypot(ex / 19, ey / 16) < 1) return true;
  if (Math.hypot((Math.abs(ex) - 13) / 7, (ey - 14) / 8) < 1) return true;
  const [sx, sy] = bodyAt(pose, mouth, room)(24, 20);
  return up < sy && Math.abs(dx) < sx;
}
