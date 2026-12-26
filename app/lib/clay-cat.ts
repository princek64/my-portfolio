// My cat, who moves into the pot. The head was sculpted and furred in Blender, with the real one's coat
// projected onto it, and photographed from fifteen sides. The paws and chest are the real ones, cut out.
// The page bends those pictures into whatever way the cat is facing. This file is the sums: where every
// bit of it goes, and what the pot hides. clay-cat-gl.ts puts it on the screen and clay-cat-life.ts
// decides what it does.
import { TOP } from "./clay.ts";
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
  /** How far the head is to the side, and how high it is. 0 is chin on the rim. */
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
  /** 0 breathed out, 1 breathed in. */
  breath: number;
};
export const SITTING: Pose = { yaw: 0, pitch: 0, roll: 0, x: 0, y: 0, lookX: 0, lookY: 0, lids: 0, pupil: 0.72, ears: [0, 0], back: 0, stretch: 0, paws: [1, 1], breath: 0 };

/** The cat is measured in its own small steps, about 3 mm each on the real one. This is half its head, in reaches. */
const WIDE = 0.24;
const HALF = 20;
/** How big one of the cat's steps is on the page, in clay pixels, and the box the cat is drawn in. */
export function roomFor(reach: number) {
  return { unit: (reach * WIDE) / HALF, ...BOX };
}
export type Room = ReturnType<typeof roomFor>;
/** The box around it, in its own steps, from the front of the pot's mouth. */
const BOX = { left: -36, right: 36, up: 48, down: 20 };

/** The pot's mouth, in clay pixels: its middle, how far out the clay goes, and how far out the hole does. */
export function mouthOf(pot: Pot, { cx, floor, reach, tallest }: Spot) {
  const rim = pot.r[TOP] * reach;
  const hole = rim * (1 - lipOf(reach, rim));
  const y = floor - pot.h * tallest;
  return { cx, y, rim, hole, front: Math.round(y + hole * TILT) };
}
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
export const CELL = { w: 56, h: 46, px: 4 };
/** The strip with the eyes in it, again with the lids lower: 0 is open and 1 is shut. */
export const STRIP = { w: 28, h: 13 };
export const LIDS = [0, 0.38, 0.72, 1];
/** Points along and down each picture where we know how near the cat is. */
export const GRID = { w: 21, h: 17 };

const CAMERA = rx(11.5 * RAD);
const NECK: V3 = [0, -6, -6]; // the head turns about this
const MIDDLE: V3 = [0, 0.3, 3.5]; // and this is in the middle of every picture
const ARM: V3 = [MIDDLE[0] - NECK[0], MIDDLE[1] - NECK[1], MIDDLE[2] - NECK[2]];
const EYE: V3 = [6.55, -0.35, 10];
const EYEBALL: V3 = [6.7, -0.34, 10.6]; // a bit nearer than the lids, so they wrap round it
export const BALL = 3.45;
/** Where the neck is on the page when it's sitting, up from the front of the pot's mouth. */
const NECK_UP = 18.6;
const facing = (yaw: number, pitch: number) => times(CAMERA, times(ry(yaw), rx(-pitch)));

/** Where the middle of the eyes is in a picture, in pixels from its corner. */
export function stripAt(i: number, j: number) {
  const [x, y] = turn(facing(YAWS[i] * RAD, PITCHES[j] * RAD), [-MIDDLE[0], EYE[1] - MIDDLE[1], EYE[2] - MIDDLE[2]]);
  return [Math.round((CELL.w / 2 + x - STRIP.w / 2) * CELL.px), Math.round((CELL.h / 2 - y - STRIP.h / 2) * CELL.px)];
}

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
  // It goes from one picture to the next quickly, and never where the head comes to rest, so you don't see both.
  const lean = (t: number, middle = 0.5) => {
    const k = Math.min(1, Math.max(0, (t - middle) / 0.1 + 0.5));
    return k * k * (3 - 2 * k);
  };
  const [p, q] = [lean(u, [0.68, 0.5, 0.5, 0.32][i]), lean(v)];
  const now = times(rz(-pose.roll), facing(pose.yaw, pose.pitch));
  const [ox, oy] = [pose.x, NECK_UP + pose.y];
  const [wide, tall] = [1 - pose.stretch * 0.6, 1 + pose.stretch];
  const put = (p: V3): [number, number, number] => {
    const [x, y, z] = turn(now, [p[0] + ARM[0], p[1] + ARM[1], p[2] + ARM[2]]);
    return [ox + x * wide, oy + y * tall, z];
  };
  const ears = [earTurn(-1, pose.ears[0], pose.back), earTurn(1, pose.ears[1], pose.back)];
  const still = Math.abs(pose.ears[0]) + Math.abs(pose.ears[1]) + Math.abs(pose.back) < 0.002;
  const views = [[i, j, (1 - p) * (1 - q)], [i + 1, j, p * (1 - q)], [i, j + 1, (1 - p) * q], [i + 1, j + 1, p * q]]
    .filter(([, , much]) => much > 0.004)
    .map(([a, b, much]) => {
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
      return { view: [a, b] as [number, number], much, to };
    });
  const sum = views.reduce((n, { much }) => n + much, 0);
  for (const one of views) one.much /= sum;
  // The eyes turn on their own, so the page draws them. Each has a middle, and a way to undo its turning.
  const eyes = [-1, 1].map((side) => ({
    at: put([EYEBALL[0] * side - MIDDLE[0], EYEBALL[1] - MIDDLE[1], EYEBALL[2] - MIDDLE[2]]).slice(0, 2) as [number, number],
    undo: back(times(now, times(ry(side * 13 * RAD + pose.lookX * 0.3), rx(-pose.lookY * 0.24)))),
  }));
  return { views, eyes };
}

// ─── The rest of it ───────────────────────────────────────────────────────

/** The chest and the paws, each one picture: its middle in the cat's steps from the mouth, and its size. */
export const BODY = { w: 56, h: 42, y: 3.6 };
export const PAW = { w: 24, h: 30, y: -1.9 };
/** The pot it was photographed in. On any other, the paws go where that rim is. */
const POT = { rim: 31.5, out: 10.4, drop: 0.45 };

/** Where the chest is. Cats are liquid: it goes thin to get down a narrow neck. */
export function bodyAt(pose: Pose, { hole }: Mouth, { unit }: Room) {
  const thin = Math.min(1, (hole / unit + 3) / 27);
  const swell = 1 + pose.breath * 0.012;
  return { x: pose.x * 0.35, y: BODY.y + pose.y * 0.9 + pose.breath * 0.25, wide: thin * swell * (1 - pose.stretch * 0.5), tall: swell };
}
/** Where a paw is: it comes up inside, goes over the top and lands on the outside. */
export function pawAt(pose: Pose, k: 0 | 1, { rim, hole }: Mouth, { unit }: Room) {
  const over = pose.paws[k];
  const [r, h] = [rim / unit, hole / unit];
  const out = Math.min(h * 0.72, POT.out);
  // How much further round the rim it is than the middle, so it always sits on the clay.
  const drop = (h - Math.sqrt(Math.max(0, r * r - out * out))) * TILT;
  return { over, x: (k ? 1 : -1) * out, y: PAW.y + drop + POT.drop + Math.sin(over * Math.PI) * 6 - (1 - over) * 9, turn: (k ? 1 : -1) * (1 - over) * 0.25 };
}

/** Whether a point in the big picture is on the cat, give or take a finger. */
export function onCat(room: Room, pose: Pose, mouth: Mouth, x: number, y: number) {
  const { unit } = room;
  const [dx, up] = [(x - mouth.cx) / unit, (mouth.front - y) / unit];
  if (up <= 0) return [0, 1].some((k) => pose.paws[k] > 0.8 && Math.hypot(dx - pawAt(pose, k as 0 | 1, mouth, room).x, (up + 6) / 1.5) < 8);
  const [hx, hy] = turn(times(rz(-pose.roll), facing(pose.yaw, pose.pitch)), [0, 5, 9]);
  const [ex, ey] = [dx - pose.x - hx, up - NECK_UP - pose.y - hy];
  if (Math.hypot(ex / 19, ey / 16) < 1) return true;
  return (Math.hypot((Math.abs(ex) - 13) / 7, (ey - 14) / 8) < 1) || (up < 14 && Math.abs(dx) < 20);
}
