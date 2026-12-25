// What the kitten does, and how it moves. Nothing here slides or follows a sine wave: every part is a weight
// on a spring, so it speeds up, goes a touch too far and settles. The eyes go first and the head follows.
// clay-cat.ts draws the pose that comes out.
import { clamp } from "./clay.ts";
import { LINKS, SITTING } from "./clay-cat.ts";
import type { Pose } from "./clay-cat.ts";

type Spring = { at: number; speed: number };
const spring = (at = 0): Spring => ({ at, speed: 0 });
/** One moment of a spring. `quick` is how fast it gets there. `firm` 1 stops dead, and less goes past it first. */
function pull(s: Spring, to: number, quick: number, firm: number, dt: number) {
  s.speed += (quick * quick * (to - s.at) - 2 * firm * quick * s.speed) * dt;
  s.at += s.speed * dt;
}
const smooth = (t: number) => {
  const k = clamp(t, 0, 1);
  return k * k * (3 - 2 * k);
};
/** Something that comes, stays and goes again, all in seconds. 0 before and after. */
const spell = (t: number, come: number, stay: number, go: number) => (t < 0 ? 0 : smooth(t / come) * (1 - smooth((t - come - stay) / go)));

const STEP = 1 / 240;
/** How high its head is: out of sight, only the eyes over the rim, chin on the rim, and asleep on its paws. */
const HEIGHT = { in: -54, peek: -8.5, up: 0, nap: -3.5 };
/** How far it can turn its head, and how far its eyes go on their own. Radians. */
const NECK = { side: 0.6, down: -0.2, up: 0.32 };
const EYES = 0.4;

export type Sees = {
  /** Where it should be: hidden, only its eyes over the rim, or up. */
  place: "in" | "peek" | "up";
  /** Which way the thing it's watching is, in radians: right and up. */
  yaw: number;
  pitch: number;
  /** That thing is moving, so it's interesting. */
  lively: boolean;
  /** Someone's stroking it. */
  petted: boolean;
  /** Nobody has done anything for a while. */
  bored: boolean;
  dark: boolean;
  /** How high the rim is, and how much there is above it before the picture ends. In the kitten's own steps. */
  rim: number;
  above: number;
};

/** One kitten. It starts off inside the pot, where you can't see it. */
export function catLife(random = Math.random) {
  const between = (a: number, b: number) => a + random() * (b - a);
  const s = {
    yaw: spring(), pitch: spring(), roll: spring(), x: spring(), y: spring(HEIGHT.in), stretch: spring(),
    lookX: spring(), lookY: spring(), lids: spring(), pupil: spring(0.6), earL: spring(), earR: spring(), back: spring(),
    dragX: spring(), dragY: spring(),
  };
  const tail = SITTING.tail.map((a) => spring(a));
  const paws = [{ at: 0, wait: 0 }, { at: 0, wait: 0 }];
  const pose: Pose = { ...SITTING, ears: [0, 0], paws: [0, 0], tail: [...SITTING.tail], drag: [0, 0], y: HEIGHT.in };

  let asleep = false;
  let sleepy = 0; // 0 is wide awake. It goes up slowly, so it nods off instead of dropping off.
  let breath = random();
  let peeking = 0; // seconds it has had only its eyes out
  let risen = false; // it's had a look round, and comes all the way up
  const aim = { yaw: 0, pitch: 0 }; // where the head has decided to point
  let patience = 0;
  let glance = { x: 0, y: 0, next: 1.2 }; // small looks of its own
  let blink = { t: 9, come: 0.065, stay: 0.03, go: 0.13, next: 2.5 };
  let tilt = { to: 0, left: 0 };
  let swish = { t: 9, long: 1, size: 0, way: 1, next: 1 };
  let shake = 9; // seconds since it began to shake its head
  let dripping = false; // there's glaze on it
  let ear = 2;
  let rim: number | null = null;
  let drawn = "";

  const shut = (slow = false) => (blink = slow ? { t: 0, come: 0.3, stay: 0.25, go: 0.45, next: between(2.5, 6) } : { t: 0, come: 0.065, stay: 0.03, go: 0.13, next: random() < 0.15 ? 0.3 : between(2, 6) });
  const flick = (which = random() > 0.5 ? s.earL : s.earR) => {
    which.speed += 15;
    ear = between(3, 9);
  };

  function step(dt: number, sees: Sees) {
    // ─── In, eyes over the rim, or up ─────────────────────────────────────
    const out = sees.place !== "in";
    const low = Math.min(0, sees.above - 43); // under a low ceiling it keeps its head down
    if (!out) [peeking, risen] = [0, false];
    else if (sees.place === "peek") risen = s.y.at > HEIGHT.peek - 3;
    else if (!risen && s.y.at > HEIGHT.peek - 3) {
      // The ears come up, then the eyes. It has a look to both sides before it trusts you.
      if (peeking === 0) glance = { x: random() < 0.5 ? -0.32 : 0.32, y: 0, next: 0.3 };
      if ((peeking += dt) > 0.62) risen = true;
    }
    const up = sees.place === "up" && risen;
    const petted = sees.petted && up;

    if (sees.bored && up) {
      sleepy = Math.min(1, sleepy + dt / 4);
      if (sleepy === 1) asleep = true;
    } else {
      sleepy = Math.max(0, sleepy - dt / 0.35);
      asleep = false;
    }
    const alert = 1 - sleepy;

    breath = (breath + dt / (asleep ? 4.2 : petted ? 2.2 : 3)) % 1;
    const air = breath < 0.4 ? smooth(breath / 0.4) : 1 - smooth((breath - 0.4) / 0.42); // in, out, and a rest
    const high = !out ? HEIGHT.in : !up ? HEIGHT.peek + Math.max(0, -s.pitch.at) * 14 : low + HEIGHT.nap * smooth(sleepy) + (petted ? 2.4 : 0) + air * 0.9;
    if (!out) pull(s.y, high, 17, 0.9, dt);
    else if (!up) pull(s.y, high, s.y.at > high ? 20 : 8.5, 0.85, dt);
    else pull(s.y, high, sleepy > 0 ? 5 : 15, sleepy > 0 ? 1 : 0.5, dt);
    // It gets longer on the way up and flatter when it stops.
    pull(s.stretch, clamp(s.y.speed * 0.0018, -0.12, 0.14), 26, 0.4, dt);

    paws.forEach((paw, i) => {
      if (up && s.y.at > low - 5) {
        if ((paw.wait -= dt) < 0 && paw.at < 1 && (paw.at = Math.min(1, paw.at + dt / 0.17)) === 1) s.y.speed -= 9; // its weight comes down on them
      } else {
        paw.at = Math.max(0, paw.at - dt / 0.1);
        paw.wait = i === (swish.way > 0 ? 0 : 1) ? 0.02 : 0.11;
      }
    });
    if (dripping && paws[0].at === 1 && paws[1].at === 1) [dripping, shake] = [false, -0.12];

    // ─── Where it looks ───────────────────────────────────────────────────
    if ((glance.next -= dt) < 0) {
      if (up && random() < 0.25) tilt = { to: random() < 0.5 ? 0.2 : -0.2, left: between(0.8, 1.8) };
      if (up || sees.place === "peek") glance = random() < 0.5 ? { x: 0, y: 0, next: between(1.2, 3.5) } : { x: between(-0.4, 0.4), y: between(-0.15, 0.2), next: between(0.4, 1.1) };
      else glance = { x: -glance.x, y: 0, next: 0.3 };
    }
    const own = sees.lively || petted ? 0 : 1;
    const want = { yaw: sees.yaw * (petted ? 0.4 : 1) + glance.x * own, pitch: sees.pitch + glance.y * own };
    // The head holds still until the eyes have been off to one side for a bit. Then it catches up in one go.
    const off = Math.hypot(want.yaw - aim.yaw, want.pitch - aim.pitch);
    patience = off > 0.2 ? patience - dt : 0.12;
    if (patience < 0) {
      if (up && off > 0.6 && random() < 0.4) shut();
      aim.yaw = clamp(want.yaw * 0.85, -NECK.side, NECK.side);
      aim.pitch = clamp(want.pitch * 0.85, NECK.down, NECK.up);
      patience = 0.12;
    }
    if ((tilt.left -= dt) < 0) tilt.to = 0;
    shake += dt;
    const shaking = spell(shake, 0.09, 0.25, 0.4);
    const wag = Math.sin(shake * 2 * Math.PI * 7.5) * shaking;
    const steady = alert * (1 - shaking * 0.7); // it shakes its head looking more or less ahead
    const quick = petted ? 7 : 12.5 - 8 * sleepy;
    pull(s.yaw, aim.yaw * steady + wag * 0.75, quick + shaking * 47, 0.7, dt);
    pull(s.pitch, (aim.pitch * (up ? 1 : 0.5) + (petted ? 0.16 : 0)) * steady + shaking * 0.1 - 0.1 * sleepy, quick, 0.7, dt);
    pull(s.roll, (petted ? clamp(sees.yaw * 0.7, -0.24, 0.24) : tilt.to - aim.yaw * 0.12) * steady + 0.15 * smooth(sleepy) + wag * 0.16, quick * 0.8 + shaking * 40, 0.62, dt);
    pull(s.x, (petted ? clamp(sees.yaw * 9, -4, 4) : aim.yaw * 4) * alert * (up ? 1 : 0.3), quick * 0.8, 0.75, dt);
    pull(s.lookX, clamp((want.yaw - s.yaw.at) / EYES, -1, 1) * alert, 38, 0.9, dt);
    pull(s.lookY, clamp((want.pitch - s.pitch.at) / EYES, -1, 1) * alert, 38, 0.9, dt);

    // ─── The rest of the face ─────────────────────────────────────────────
    blink.t += dt;
    if ((blink.next -= dt) < 0 && up && !asleep) shut(random() < 0.12); // not while it's only eyes
    const lids = Math.max(petted || shaking > 0.2 ? 1 : 0, smooth(sleepy * 1.25), spell(blink.t, blink.come, blink.stay, blink.go));
    pull(s.lids, lids, petted || sleepy > 0 ? 16 : 70, 1, dt);
    pull(s.pupil, clamp((sees.dark ? 0.85 : 0.65) + (sees.lively ? 0.3 : 0) + (up ? 0 : 0.2), 0, 1), 7, 1, dt);
    if ((ear -= dt) < 0) flick();
    // Ears are light, so they bend back when the head goes up and flap when it shakes.
    const wide = (petted ? 0.5 : 0.35 * sleepy) + Math.abs(wag) * 0.3;
    pull(s.earL, wide - want.yaw * 0.12 * alert, 28, 0.28, dt);
    pull(s.earR, wide + want.yaw * 0.12 * alert, 28, 0.28, dt);
    pull(s.back, clamp((petted ? 0.15 : 0) + s.y.speed * 0.005, -0.25, 0.6), 24, 0.35, dt);
    pull(s.dragX, clamp(-(s.yaw.speed * 16 + s.x.speed) * 0.06, -5, 5), 24, 0.4, dt);
    pull(s.dragY, clamp(-(s.pitch.speed * 16 + s.y.speed) * 0.05, -5, 5), 24, 0.4, dt);

    // ─── The tail. Each link follows the one below it, a moment later, so a move at the bottom runs up it ─────
    swish.t += dt;
    if ((swish.next -= dt) < 0) {
      const keen = petted || sees.lively;
      swish = { t: 0, long: keen ? 0.8 : between(1.1, 1.7), size: asleep ? 0.04 : keen ? 0.26 : between(0.12, 0.24), way: -swish.way, next: keen ? 0.75 : between(1.2, 4) };
    }
    const sway = swish.size * (swish.way > 0 ? 1 : -0.35) * spell(swish.t, swish.long * 0.45, 0, swish.long * 0.55) - s.x.speed * 0.004 - s.yaw.speed * 0.02;
    for (let i = 0; i < LINKS; i++) {
      const t = tail[i];
      const rest = SITTING.tail[i] - (i ? SITTING.tail[i - 1] : 0);
      const to = i ? tail[i - 1].at + rest * (1 - 0.3 * sleepy) + sway * 0.12 : rest + sway;
      t.speed += (900 * (to - t.at) - 44 * t.speed) * dt;
    }
    for (const t of tail) t.at += t.speed * dt;
    pose.breath = air * (1 + sleepy);
    pose.happy = petted || shaking > 0;
  }

  /** You can see it, or some of it. */
  const out = () => s.y.at > HEIGHT.in + 8;

  function show() {
    for (const key of ["yaw", "pitch", "roll", "x", "y", "stretch", "lookX", "lookY", "back"] as const) pose[key] = s[key].at;
    pose.lids = clamp(s.lids.at, 0, 1);
    pose.pupil = clamp(s.pupil.at, 0, 1);
    pose.ears = [s.earL.at, s.earR.at];
    pose.paws = [paws[0].at, paws[1].at];
    pose.drag = [s.dragX.at, s.dragY.at];
    pose.tail = tail.map((t) => t.at);
  }

  return {
    pose,
    out,
    asleep: () => asleep,
    /** It's been here all along: chin on the rim, no big entrance. */
    sit() {
      s.y.at = HEIGHT.up;
      paws.forEach((paw) => (paw.at = 1));
      risen = true;
      show();
    },
    /** Some glaze got on its head. It shakes it off when it has both paws on the rim. */
    shakeOff: () => (dripping = true),
    /** Something small: an ear turns to it, and sometimes the whole head. */
    notice() {
      flick();
      if (random() < 0.7) tilt = { to: random() < 0.5 ? 0.24 : -0.24, left: 1.1 };
    },
    /** A finger on its head: down a little, eyes shut. */
    boop() {
      s.y.speed -= 34;
      s.stretch.speed -= 2.4;
      shut();
    },
    /** Let some time go by. Says whether there's anything new to draw. */
    live(ms: number, sees: Sees) {
      // When the rim goes up or down under it, the kitten's own weight keeps it where it was for a moment.
      if (sees.place !== "in" && rim !== null) s.y.at = clamp(s.y.at - (sees.rim - rim), Math.min(-20, s.y.at), Math.max(12, s.y.at));
      rim = sees.rim;
      const was = out();
      for (let left = ms / 1000; left > 1e-6; left -= STEP) step(Math.min(left, STEP), sees);
      show();
      if (!was && !out()) return false;
      // Everything that shows, in steps too small to see. The same steps mean the same picture.
      const now = [pose.yaw * 24, pose.pitch * 24, pose.roll * 30, pose.x, pose.y, pose.stretch * 24, pose.lookX * 3, pose.lookY * 3, pose.lids * 9, pose.pupil * 5, pose.back * 16, ...pose.ears.map((e) => e * 14), ...pose.paws.map((p) => p * 8), ...pose.drag, ...pose.tail.map((t) => t * 8)].map(Math.round).join();
      if (now === drawn) return false;
      drawn = now;
      return true;
    },
  };
}
