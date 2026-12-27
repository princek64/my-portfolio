// What the cat does, and how it moves. Every part is a weight on a spring, and the timings are a real cat's:
// a head turn takes about a quarter of a second however far it goes, the eyes set off some 40 ms after the
// head and get there first, and a slow blink narrows before it shuts.
// clay-cat.ts works out where that puts everything.
import { clamp } from "./clay.ts";
import { SITTING, clear } from "./clay-cat.ts";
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
/** How high its head is: out of sight, only the eyes over the rim, up on its arms, and asleep with its chin on them. */
const HEIGHT = { in: -66, peek: -20, up: 0, nap: -9.5 };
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
  /** How high the rim is, and how much there is above it before the picture ends. In the cat's own steps. */
  rim: number;
  above: number;
};

/** One cat. It starts off inside the pot, where you can't see it. */
export function catLife(random = Math.random) {
  const between = (a: number, b: number) => a + random() * (b - a);
  const s = {
    yaw: spring(), pitch: spring(), roll: spring(), x: spring(), y: spring(HEIGHT.in), stretch: spring(),
    lookX: spring(), lookY: spring(), lids: spring(), pupil: spring(0.72), earL: spring(), earR: spring(), back: spring(), knead: spring(),
  };
  const paws = [{ at: 0, wait: 0 }, { at: 0, wait: 0 }];
  const pose: Pose = { ...SITTING, ears: [0, 0], paws: [0, 0], knead: [0, 0], y: HEIGHT.in };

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
  let soft = { t: 99, next: 9 }; // a slow blink, for people it likes
  const first = random() < 0.5 ? 0 : 1; // the paw it leads with
  const saw = { yaw: 0, pitch: 0 }; // what its eyes are on
  let late = 0;
  let shake = 9; // seconds since it began to shake its head
  let dripping = false; // there's glaze on it
  let ear = 2;
  let press = 0; // which paw is up, when it kneads the rim
  let rim: number | null = null;
  let drawn = "";

  const shut = () => (blink = { t: 0, come: 0.065, stay: 0.03, go: 0.13, next: random() < 0.15 ? 0.3 : between(2, 6) });
  const flick = (which = random() > 0.5 ? s.earL : s.earR) => {
    which.speed += 15;
    ear = between(3, 9);
  };

  function step(dt: number, sees: Sees) {
    // ─── In, eyes over the rim, or up ─────────────────────────────────────
    const out = sees.place !== "in";
    const low = Math.min(0, sees.above - 57); // under a low ceiling it keeps its head down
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
      // It reaches for the rim when its head is out, and holds on until it goes back in. It naps on its arms too.
      if (up && (paw.at > 0 || s.y.at > low - 5)) {
        if ((paw.wait -= dt) < 0 && paw.at < 1 && (paw.at = Math.min(1, paw.at + dt / 0.36)) === 1) s.y.speed -= 11; // its weight comes down on them
      } else {
        paw.at = Math.max(0, paw.at - dt / 0.16);
        paw.wait = i === first ? 0 : 0.15;
      }
    });
    // Stroke it and it kneads the clay, one paw and then the other.
    pull(s.knead, petted && paws[0].at === 1 && paws[1].at === 1 ? 1 : 0, 7, 1, dt);
    press = s.knead.at > 0.01 ? (press + dt * 1.05) % 1 : 0;
    if (dripping && paws[0].at === 1 && paws[1].at === 1) [dripping, shake] = [false, -0.12];

    // ─── Where it looks ───────────────────────────────────────────────────
    if ((glance.next -= dt) < 0) {
      if (up && random() < 0.25) tilt = { to: random() < 0.5 ? 0.2 : -0.2, left: between(0.8, 1.8) };
      if (up || sees.place === "peek") glance = random() < 0.5 ? { x: 0, y: 0, next: between(1.2, 3.5) } : { x: between(-0.4, 0.4), y: between(-0.15, 0.2), next: between(0.4, 1.1) };
      else glance = { x: -glance.x, y: 0, next: 0.3 };
    }
    const own = sees.lively || petted ? 0 : 1;
    const want = { yaw: sees.yaw * (petted ? 0.4 : 1) + glance.x * own, pitch: sees.pitch + glance.y * own };
    // Anything near is a job for the eyes. Further off, the head goes in one move and the eyes follow a moment later.
    const off = Math.hypot(want.yaw - aim.yaw / 0.85, want.pitch - aim.pitch / 0.85);
    patience = off > 0.2 ? patience - dt : 0.09;
    if (patience < 0) {
      if (up && off > 0.6 && random() < 0.4) shut();
      aim.yaw = clamp(want.yaw * 0.85, -NECK.side, NECK.side);
      aim.pitch = clamp(want.pitch * 0.85, NECK.down, NECK.up);
      patience = 0.09;
      late = 0.04;
    }
    if ((late -= dt) < 0 && (off <= 0.2 || late > -0.2)) [saw.yaw, saw.pitch] = [want.yaw, want.pitch];
    if ((tilt.left -= dt) < 0) tilt.to = 0;
    shake += dt;
    const shaking = spell(shake, 0.09, 0.25, 0.4);
    const wag = Math.sin(shake * 2 * Math.PI * 7.5) * shaking;
    const steady = alert * (1 - shaking * 0.7); // it shakes its head looking more or less ahead
    const quick = petted ? 7 : 16 - 11 * sleepy;
    pull(s.yaw, clear("yaw", aim.yaw * steady + wag * 0.75), quick + shaking * 43, 0.85, dt);
    pull(s.pitch, clear("pitch", (aim.pitch * (up ? 1 : 0.5) + (petted ? 0.16 : 0)) * steady + shaking * 0.1 - 0.16 * sleepy), quick, 0.85, dt);
    pull(s.roll, (petted ? clamp(sees.yaw * 0.7, -0.24, 0.24) : tilt.to - aim.yaw * 0.12) * steady + 0.15 * smooth(sleepy) + wag * 0.16, quick * 0.8 + shaking * 40, 0.62, dt);
    pull(s.x, (petted ? clamp(sees.yaw * 9, -4, 4) : aim.yaw * 4) * alert * (up ? 1 : 0.3), quick * 0.8, 0.75, dt);
    pull(s.lookX, clamp((saw.yaw - s.yaw.at) / EYES, -1, 1) * alert, 62, 0.95, dt);
    pull(s.lookY, clamp((saw.pitch - s.pitch.at) / EYES, -1, 1) * alert, 62, 0.95, dt);

    // ─── The rest of the face ─────────────────────────────────────────────
    blink.t += dt;
    if ((blink.next -= dt) < 0 && up && !asleep) shut(); // not while it's only eyes
    soft.t += dt;
    if (up && !sees.lively && !petted && sleepy === 0 && (soft.next -= dt) < 0) soft = { t: 0, next: between(11, 22) };
    if (sees.lively) soft.t = Math.max(soft.t, 3.4);
    // Two half blinks, then they narrow, shut and stay shut for a bit.
    const fond = Math.max(0.45 * spell(soft.t, 0.2, 0.06, 0.26), 0.5 * spell(soft.t - 0.7, 0.2, 0.06, 0.26), 0.5 * spell(soft.t - 1.4, 0.7, 1.1, 0.6), spell(soft.t - 2.2, 0.42, 0.5, 0.65));
    const lids = Math.max(fond, petted || shaking > 0.2 ? 1 : 0, smooth(sleepy * 1.25), spell(blink.t, blink.come, blink.stay, blink.go));
    pull(s.lids, lids, petted || sleepy > 0 ? 16 : 70, 1, dt);
    pull(s.pupil, clamp((sees.dark ? 0.86 : 0.72) + (sees.lively ? 0.14 : 0) + (up ? 0 : 0.1), 0, 1), 7, 1, dt);
    if ((ear -= dt) < 0) flick();
    // Ears are light, so they bend back when the head goes up and flap when it shakes.
    const wide = (petted ? 0.5 : 0.35 * sleepy) + Math.abs(wag) * 0.3;
    pull(s.earL, wide - want.yaw * 0.12 * alert, 28, 0.28, dt);
    pull(s.earR, wide + want.yaw * 0.12 * alert, 28, 0.28, dt);
    pull(s.back, clamp((petted ? 0.15 : 0) + s.y.speed * 0.005, -0.25, 0.6), 24, 0.35, dt);

    pose.breath = air * (1 + sleepy);
  }

  /** You can see it, or some of it. */
  const out = () => s.y.at > HEIGHT.in + 8;

  function show() {
    for (const key of ["yaw", "pitch", "roll", "x", "y", "stretch", "lookX", "lookY", "back"] as const) pose[key] = s[key].at;
    pose.lids = clamp(s.lids.at, 0, 1);
    pose.pupil = clamp(s.pupil.at, 0, 1);
    pose.ears = [s.earL.at, s.earR.at];
    pose.paws = [paws[0].at, paws[1].at];
    const wave = Math.sin(press * 2 * Math.PI) * clamp(s.knead.at, 0, 1);
    pose.knead = [Math.max(0, wave), Math.max(0, -wave)];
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
      // When the rim goes up or down under it, the cat's own weight keeps it where it was for a moment.
      if (sees.place !== "in" && rim !== null) s.y.at = clamp(s.y.at - (sees.rim - rim), Math.min(-20, s.y.at), Math.max(12, s.y.at));
      rim = sees.rim;
      const was = out();
      for (let left = ms / 1000; left > 1e-6; left -= STEP) step(Math.min(left, STEP), sees);
      show();
      if (!was && !out()) return false;
      // Everything that shows, in steps too small to see. The same steps mean the same picture.
      const now = [pose.yaw * 90, pose.pitch * 90, pose.roll * 90, pose.x * 5, pose.y * 5, pose.stretch * 80, pose.lookX * 16, pose.lookY * 16, pose.lids * 24, pose.pupil * 16, pose.back * 40, ...pose.ears.map((e) => e * 40), ...pose.paws.map((p) => p * 40), ...pose.knead.map((p) => p * 12), pose.breath * 5].map(Math.round).join();
      if (now === drawn) return false;
      drawn = now;
      return true;
    },
  };
}
