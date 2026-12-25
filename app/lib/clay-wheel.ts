// Turns the wheel, listens to your hands, and gives the page the pot's tokens.
// No React in here. app/components/clay-hero.tsx puts the words and buttons around it.
import { FORMS, GLAZES, MAX_H, MIN_H, MIN_R, TOP, bellyOf, clamp, copy, mix, press, pull, settle, swell, swellAt, tokensOf } from "./clay.ts";
import type { Glaze, Pot, Tokens } from "./clay.ts";
import { drawCat, mouthOf, onCat, putCat, roomFor } from "./clay-cat.ts";
import { catLife } from "./clay-cat-life.ts";
import type { Sees } from "./clay-cat-life.ts";
import { drawPot, drawWheel, standing } from "./clay-paint.ts";
import type { Scene } from "./clay-paint.ts";
import { LANDS, MADE, READY, STEPS, drawBoard, drawLump, drawSplash, drawWire, making, shadeOf } from "./clay-raw.ts";
import type { Moment } from "./clay-raw.ts";
import { drawSide, lying, smooth } from "./clay-side.ts";

/** What the words around the pot need to know. `form` is -1 once someone has shaped it by hand. */
export type Shown = {
  tokens: Tokens;
  form: number;
  glaze: number;
  ready: boolean;
  /** Which step of making it we're at, or -1 when it's a pot. The last one is the glaze. */
  step: number;
};

const POUR_MS = 1000;
const RUB_MS = 160; // the glaze coming off under your hands
const REST_MS = 280; // how long the clay is left alone before it's glazed again
const SWAP_MS = 240; // from the board to the wheel, if someone can't wait
const TIP_MS = 720; // tipping onto its side for the Code view
const LAP_MS = 1500; // one run of the square under it
const LAPS = 3;
const FULL = 0.52; // the most a belly can swell
const FULL_SPEED = 0.1; // radians a frame
const WEAR_MS = 80; // how often the page picks up new tokens while the clay is moving
const NAP_MS = 24000; // the kitten falls asleep
const STOP_MS = 45000; // and a while later nothing moves any more

/** Your pot, kept while you look at other pages, so it's still there when you come back. */
let kept: { pot: Pot; form: number; glaze: number } | null = null;

/** Put the tokens on the page. They're CSS variables on <html>, so every page follows until a reload. */
function wearTokens(t: Tokens, g: Glaze) {
  const { style, dataset } = document.documentElement;
  style.setProperty("--corner", `${t.corner}px`);
  style.setProperty("--type", `${t.type}px`);
  style.setProperty("--gap", `${t.gap}px`);
  style.setProperty("--ease", t.ease);
  style.setProperty("--glaze", g.accent);
  style.setProperty("--glaze-lit", g.lit);
  dataset.glazed = "";
}

type Kind = "clay" | "corner" | "gap" | "type";
type Grip = {
  kind: Kind;
  /** Which side of the pot: -1 left, 1 right. */
  side: number;
  row: number;
  /** Holding the rim changes the height too. */
  rim: boolean;
  /** Where the clay should go. */
  r: number;
  up: number;
  /** How far off the clay the finger landed, so nothing jumps when you take hold. */
  slip: { r: number; up: number };
  /** The belly's shape when its handle was taken, so it keeps its character. */
  belly: number[];
  from: { x: number; y: number };
  moved: boolean;
};

/**
 * Start the wheel inside `stage`. It needs a canvas, a [data-line] element for each measurement drawn
 * around the pot, and a [data-grip] handle on each of those. `tell` hears about every change.
 */
export function startWheel(stage: HTMLElement, tell: (now: Shown) => void) {
  const canvas = stage.querySelector("canvas") as HTMLCanvasElement;
  const ctx = canvas.getContext("2d") as CanvasRenderingContext2D;
  const line = (kind: Kind) => stage.querySelector(`[data-line="${kind}"]`) as HTMLElement;
  const lines = { corner: line("corner"), gap: line("gap"), type: line("type") };
  const root = document.documentElement;
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const fresh = !kept;
  const pot = copy(kept ? kept.pot : FORMS[0].pot);
  let form = kept ? kept.form : 0;
  let glaze = kept ? kept.glaze : 0;
  let tokens = tokensOf(pot);

  // Making it: ms since the block of clay turned up, or -1 once it's a pot. `aim` is the pot it'll be.
  let made = fresh && !calm ? 0 : -1;
  let aim = copy(pot);
  let moment: Moment | null = made < 0 ? null : making(0, aim);
  let swap = 1; // 0 is still what `moment` was, 1 is the pot on the wheel
  let last: Pot | null = null; // the one that's cleared away first

  let goal: Pot | null = null; // the pot it's turning into
  let under: Glaze | null = null;
  let pour = made < 0 ? 1 : 0;
  let rubbed = 0;
  let rest = 0;
  let wet = made < 0 ? 0 : 1;
  let worn = !fresh; // the page has this glaze on
  let ready = made < 0;
  let stale = false; // the page is behind the pot
  let wornAt = 0;

  let spin = 0.6;
  let speed = 0;
  let over = ""; // what the pointer is on
  let grip: Grip | null = null;
  let belly = clamp(tokens.belly, TOP * 0.22, TOP * 0.62);

  let lie = 0; // 0 standing, 1 on its side
  let lieTo = 0;
  let beat = 0;
  let laps = 0;

  let W = 0;
  let H = 0;
  let cell = 2; // css px per clay pixel
  let spot = standing(1, 1, 0, 0);
  let down = lying(1, 1, spot, 0);
  let image: ImageData | null = null;
  let px = new Uint32Array(0);
  let base = new Uint32Array(0); // the same without the kitten, so it can move without drawing the pot again
  let raf = 0;
  let before = 0;
  let drawn = 0;
  let behind = false; // the picture is behind the clay
  let seen = true;
  let begun = false; // enough of the picture is in view to start making it

  // The kitten moves in once there's a pot. It's drawn on its own first, and then put in.
  const life = catLife();
  const { pose } = life;
  let room = roomFor(1);
  let pic = new Uint32Array(0);
  let eyes = glaze; // they match the pot
  let touched = performance.now();
  let petted = 0;
  let stroking = false; // a finger is on it
  let look: { x: number; y: number; at: number } | null = null; // where the pointer is, in picture pixels

  const dark = () => root.classList.contains("dark");
  const step = () => (made >= 0 ? (moment?.step ?? 0) : ready ? -1 : STEPS.length);

  // ─── Drawing ──────────────────────────────────────────────────────────

  /** The wheel and whatever's on it. */
  function drawClay() {
    base.fill(0);
    const night = dark();
    const scene: Scene = { pot, spin, glaze: GLAZES[glaze], under, pour: smooth(pour), rubbed, wet, rings: 1, open: 1, off: 0, gone: 0, dark: night, spot };
    const now = moment;
    if (now) {
      const live = made >= 0;
      const on = live ? now.wheel : Math.max(now.wheel, swap);
      const raw = { ...scene, pot: now.pot, pour: 0, under: null, rubbed: 0, wet: now.wet, rings: now.rings, open: now.open, off: now.off };
      if (last && live && made < SWAP_MS) {
        const gone = made / SWAP_MS;
        drawWheel(base, W, H, { ...scene, pot: last, gone });
        drawPot(base, W, H, { ...scene, pot: last, gone });
      }
      if (on < 1) drawBoard(base, W, H, spot, now.lumps, Math.max(on, live ? 1 - made / READY : 0), night);
      if (now.lumps.length) {
        drawWheel(base, W, H, { ...raw, gone: 1 - on }, shadeOf(now.lumps[0]));
        if (now.wire && live) drawWire(base, W, H, spot, now.wire, false, night);
        for (const lump of now.lumps) drawLump(base, W, H, spot, live ? lump : { ...lump, gone: Math.max(lump.gone, swap) });
        if (now.wire && live) drawWire(base, W, H, spot, now.wire, true, night);
        if (!live) drawPot(base, W, H, { ...scene, gone: 1 - swap });
      } else {
        drawWheel(base, W, H, raw);
        drawPot(base, W, H, raw);
      }
      if (live) drawSplash(base, W, H, spot, now.landed);
    } else {
      const gone = clamp(lie * 1.7, 0, 1);
      drawWheel(base, W, H, { ...scene, gone });
      drawPot(base, W, H, { ...scene, gone });
      drawSide(base, W, H, pot, GLAZES[glaze], night, spot, down, tokens.curve, lie, beat);
    }
  }

  /** The kitten, on its own. Its eyes only change colour while it's out of sight. */
  function drawKitten() {
    if (calm || !life.out()) eyes = glaze;
    if (life.out()) drawCat(pic, room, pose, eyes, mouthOf(pot, spot).hole / room.unit);
  }

  /** Put the kitten in the pot and the picture on the page. */
  function show() {
    if (!image) return;
    px.set(base);
    if (life.out()) {
      const gone = made >= 0 ? made / SWAP_MS : lie * 1.7;
      putCat(px, W, H, pic, room, pose, mouthOf((made >= 0 && last) || pot, spot), dark(), gone);
    }
    ctx.putImageData(image, 0, 0);
  }

  function draw() {
    if (!image) return;
    drawClay();
    drawKitten();
    show();
  }

  /** Move the measurements to where the clay is: the height on the left, the rim and the belly on the right. */
  function place() {
    if (!W) return;
    const { cx, floor, reach, tallest } = spot;
    const css = (v: number) => Math.round(v * cell);
    const at = (el: HTMLElement, x: number, y: number) => (el.style.transform = `translate(${css(x)}px, ${css(y)}px)`);
    const tall = pot.h * tallest;
    const out = reach * 1.17; // clear of the wheel
    const row = Math.round(belly);
    const across = (el: HTMLElement, from: number, up: number) => {
      at(el, cx + from, floor - up);
      el.style.width = `${css(cx + out) - css(cx + from)}px`;
    };
    across(lines.corner, pot.r[row] * reach, (row / TOP) * tall);
    across(lines.gap, Math.max(pot.r[TOP] * reach, 24 * room.unit), tall); // round the kitten, if the neck's narrower than it is
    at(lines.type, cx - out, floor - tall);
    lines.type.style.height = `${css(tall)}px`;
  }

  /** Give the page what the pot is now. */
  function wear() {
    stale = false;
    wornAt = performance.now();
    if (worn) wearTokens(tokens, GLAZES[glaze]);
    if (ready) kept = { pot: copy(goal ?? pot), form, glaze };
    tell({ tokens, form, glaze, ready, step: step() });
  }

  /** Which row the belly's label is on. Not too near the rim's or the wheel. */
  const bellyRow = () => (grip?.kind === "corner" ? grip.row : clamp(tokens.belly, TOP * 0.22, TOP * 0.62));

  /** The shape changed: read it again. */
  function shaped() {
    tokens = tokensOf(pot);
    belly += (bellyRow() - belly) * (calm ? 1 : 0.25);
    place();
    stale = true;
  }

  function hold(f: number) {
    if (!grip?.moved) return;
    const firm = 1 - 0.78 ** f;
    if (grip.kind === "type" || grip.rim) pot.h += (clamp(grip.up, MIN_H, MAX_H) - pot.h) * firm;
    if (grip.kind === "clay") pull(pot, clamp(grip.up / pot.h, 0, 1) * TOP, grip.r, firm * 0.7);
    if (grip.kind === "corner") {
      const now = swellAt(pot, grip.row);
      const want = clamp(grip.r - (pot.r[grip.row] - now), 0, FULL);
      swell(pot, grip.belly, now + (want - now) * firm);
    }
    if (grip.kind === "gap") pull(pot, TOP, grip.r, firm, 8);
    settle(pot);
    shaped();
  }

  // ─── Time ─────────────────────────────────────────────────────────────

  const lapping = () => lie === 1 && lieTo === 1 && laps > 0;
  const shaping = () => !!goal || !!grip?.moved;
  const busy = () => made >= 0 || swap < 1 || shaping() || pour < 1 || rubbed > 0 || !!grip;
  const awake = (now: number) => !calm && now - touched < STOP_MS;
  const moving = (now: number) => busy() || speed > 0 || wet > 0 || lie !== lieTo || lapping() || stale || behind || awake(now);

  /** One step of making it. */
  function make(ms: number) {
    made = begun ? made + ms : Math.min(made + ms, READY);
    const from = moment?.step;
    moment = making(made, aim);
    if (made > SWAP_MS) last = null;
    if (made >= MADE) {
      made = -1;
      moment = null;
      pour = 0;
      wet = 0.3;
      mix(pot, aim, aim, 0);
      touched = before;
      shaped();
    } else if (moment.step !== from) stale = true;
  }

  /** The glaze: off while someone's shaping, and back on when they let go. */
  function coat(ms: number) {
    if (shaping()) {
      rubbed = Math.min(1, rubbed + ms / RUB_MS);
      rest = 0;
    } else if (rubbed > 0) {
      rest += ms;
      if (rest > REST_MS) {
        under = null;
        rubbed = 0;
        pour = 0;
      }
    } else if (pour < 1) {
      pour = Math.min(1, pour + ms / POUR_MS);
      // The page takes the new colour while the glaze is still running, so you see where it came from.
      if (pour > 0.3 && !worn) {
        worn = true;
        stale = true;
      }
      if (pour === 1) {
        if (under) life.shakeOff(); // it was in there when the new one went on
        under = null;
        ready = true;
        stale = true;
      }
    }
    wet = shaping() || rubbed > 0 ? 1 : Math.max(0, wet - ms / 900);
  }

  /** What the kitten notices: the wheel, the glaze and your hand. */
  function sees(now: number): Sees {
    const { front } = mouthOf(pot, spot);
    // It stays inside until there's a pot with glaze on it, and the wheel has nearly stopped.
    const inside = made >= 0 || swap < 1 || !!goal || pour < 1 || (rubbed > 0 && !grip) || lie > 0 || lieTo > 0 || (speed > 0.06 && !grip && !life.out());
    let [yaw, pitch] = [0, 0];
    if (look && now - look.at < 5000) {
      const [x, y] = [look.x - spot.cx, front - 14 * room.unit - look.y];
      yaw = Math.atan2(x, spot.reach);
      pitch = Math.atan2(y, Math.hypot(x, spot.reach));
    }
    return {
      place: inside ? "in" : grip?.moved || speed > 0.015 ? "peek" : "up",
      yaw,
      pitch,
      lively: !!grip?.moved || (!!look && now - look.at < 900),
      petted: now < petted,
      bored: now - touched > NAP_MS,
      dark: dark(),
      rim: (spot.floor - front) / room.unit,
      above: front / room.unit,
    };
  }

  function frame(now: number) {
    raf = 0;
    // A frame's time can be a little before the moment we asked for it, so never let time run backwards.
    const ms = clamp(now - before, 0, 50);
    const f = ms / 16.7;
    before = now;
    if (busy() || speed > 0 || lie !== lieTo || lapping() || wet > 0) behind = true;

    if (made >= 0) make(ms);
    else {
      if (swap < 1) {
        swap = Math.min(1, swap + ms / SWAP_MS);
        if (swap === 1) moment = null;
      }
      coat(ms);
    }
    if (goal) {
      mix(pot, pot, goal, 1 - 0.87 ** f);
      const to = goal;
      if (Math.abs(to.h - pot.h) < 0.002 && pot.r.every((r, i) => Math.abs(to.r[i] - r) < 0.002)) {
        mix(pot, to, to, 0);
        goal = null;
      }
      shaped();
    }
    hold(f);
    if (Math.abs(belly - bellyRow()) > 0.5) shaped();

    if (!calm) {
      const want = made >= 0 && moment ? moment.speed : busy() ? 1 : 0;
      speed = want ? speed + (FULL_SPEED * want - speed) * (1 - (made >= 0 ? 0.86 : 0.92) ** f) : speed * 0.97 ** f;
      if (!want && speed < 0.002) speed = 0;
      spin += speed * f;
    }
    if (lie !== lieTo) {
      lie = lieTo ? Math.min(1, lie + ms / TIP_MS) : Math.max(0, lie - ms / TIP_MS);
    } else if (lapping()) {
      beat += ms / LAP_MS;
      if (beat > 1.3) {
        laps--;
        beat = laps ? 0 : 1;
      }
    }
    // Just turning looks right at half the frames, in an old game sort of way, and saves battery.
    const turning = !grip && !goal && made < 0 && swap === 1 && pour === 1 && lie === lieTo && lie < 1;
    const repaint = behind && (!turning || now - drawn > 30);
    if (repaint) {
      drawn = now;
      behind = false;
      drawClay();
    }
    const stirred = !calm && life.live(ms, sees(now));
    if (stirred || (repaint && calm)) drawKitten();
    if (repaint || stirred) show();
    if (stale && (now - wornAt > WEAR_MS || (!grip && !goal))) wear();
    if (seen && moving(now)) raf = requestAnimationFrame(frame);
  }

  function wake() {
    if (raf || !seen) return;
    before = performance.now();
    raf = requestAnimationFrame(frame);
  }

  function touch() {
    touched = performance.now();
    wake();
  }

  /** Someone can't wait. Whatever the clay is now, it turns into this pot. */
  function hurry(to: Pot) {
    if (made < 0 || !moment) return;
    mix(pot, moment.pot, moment.pot, 0);
    swap = made < LANDS ? 0 : 1;
    if (swap) moment = null;
    made = -1;
    last = null;
    goal = to;
    pour = 0;
    ready = true;
    stale = true;
  }

  /** Someone took over, so the shape is theirs. */
  function takeOver() {
    hurry(aim);
    goal = null;
    form = -1;
    ready = true;
    stage.dataset.touched = "";
  }

  // ─── Hands ────────────────────────────────────────────────────────────

  /** Where the pointer is, measured in clay: how far out from the middle, and how high up. */
  function clayAt(e: PointerEvent, side = 0) {
    const box = canvas.getBoundingClientRect();
    const { cx, floor, reach, tallest } = spot;
    const x = (e.clientX - box.left) / cell - cx;
    const y = (e.clientY - box.top) / cell;
    return { r: (side ? x * side : Math.abs(x)) / reach, up: (floor - y) / tallest, side: side || (x < 0 ? -1 : 1) };
  }

  function onClay(e: PointerEvent) {
    if (lieTo || !W) return false;
    const { r, up } = clayAt(e);
    if (made >= 0) return r < 1 && up > -0.1 && up < 0.6;
    return up > -0.05 && up < pot.h + 0.08 && r < pot.r[Math.round(clamp(up / pot.h, 0, 1) * TOP)] + 0.14;
  }

  /** Whether the pointer is on the kitten. */
  function onFur(e: PointerEvent) {
    if (made >= 0 || lie || !life.out()) return false;
    const box = canvas.getBoundingClientRect();
    return onCat(pic, room, pose, mouthOf(pot, spot), (e.clientX - box.left) / cell, (e.clientY - box.top) / cell);
  }

  /** Which of the two the pointer is over, for the cursor. */
  function hover(what: "clay" | "cat" | "") {
    if (what !== over) stage.dataset.over = over = what;
  }

  function onDown(e: PointerEvent) {
    if (grip || e.button) return;
    touch();
    const el = (e.target as HTMLElement).closest<HTMLElement>("[data-grip]");
    if (!el && onFur(e)) {
      stroking = true;
      petted = performance.now() + 1500;
      return life.boop();
    }
    if (!el && !onClay(e)) return;
    if (made >= 0) return hurry(aim);
    if (goal) return;
    const kind = (el ? el.dataset.grip : "clay") as Kind;
    const at = clayAt(e, kind === "corner" || kind === "gap" ? 1 : 0);
    const rim = kind === "clay" && at.up > pot.h - 0.06;
    const row = rim || kind === "gap" ? TOP : kind === "corner" ? Math.round(belly) : Math.round(clamp(at.up / pot.h, 0, 1) * TOP);
    const slip = { r: pot.r[row] - at.r, up: rim || kind === "type" ? pot.h - at.up : 0 };
    grip = { kind, side: at.side, row, rim, r: pot.r[row], up: at.up + slip.up, slip, belly: bellyOf(pot, row), from: { x: e.clientX, y: e.clientY }, moved: false };
    (el ?? canvas).setPointerCapture(e.pointerId);
    stage.dataset.held = kind;
  }

  function onMove(e: PointerEvent) {
    if (!grip) {
      if (e.pointerType === "touch" && !stroking) return;
      touch();
      const fur = stroking || onFur(e);
      if (fur) petted = Math.max(petted, performance.now() + 700);
      hover(fur ? "cat" : onClay(e) ? "clay" : "");
      return;
    }
    if (!grip.moved) {
      // A finger going up or down on the clay is someone scrolling past, so wait for it to go sideways.
      const across = Math.abs(e.clientX - grip.from.x);
      const along = grip.kind === "clay" && e.pointerType === "touch" ? 0 : Math.abs(e.clientY - grip.from.y);
      if (Math.max(across, along) < 3) return;
      grip.moved = true;
      takeOver();
    }
    const at = clayAt(e, grip.side);
    grip.r = at.r + grip.slip.r;
    grip.up = at.up + grip.slip.up;
  }

  function onUp() {
    stroking = false;
    if (!grip) return;
    grip = null;
    delete stage.dataset.held;
    touch();
  }

  const onLeave = () => hover("");

  /** The kitten keeps an eye on the pointer, wherever it is on the page. */
  function onLook(e: PointerEvent) {
    const box = canvas.getBoundingClientRect();
    look = { x: (e.clientX - box.left) / cell, y: (e.clientY - box.top) / cell, at: performance.now() };
  }

  function onKey(e: KeyboardEvent) {
    const kind = (e.target as HTMLElement).dataset.grip as Kind | undefined;
    const way = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key];
    const end = { Home: 0, End: 1 }[e.key]; // all the way in, or all the way out
    if (!kind || (!way && end === undefined)) return;
    e.preventDefault();
    takeOver();
    const row = kind === "gap" ? TOP : Math.round(belly);
    const to = (from: number, step: number, min: number, max: number) => (way ? from + way * step : min + (max - min) * (end ?? 0));
    if (kind === "type") pot.h = clamp(to(pot.h, 0.036, MIN_H, MAX_H), MIN_H, MAX_H);
    else if (kind === "gap") press(pot, row, to(pot.r[row], 0.05, MIN_R, 0.75), 1, 8);
    else swell(pot, bellyOf(pot, row), clamp(to(swellAt(pot, row), 0.045, 0, FULL), 0, FULL));
    for (let i = 0; i < 8; i++) settle(pot);
    shaped();
    draw();
    touch();
  }

  // ─── Setting up ───────────────────────────────────────────────────────

  function size() {
    const wide = stage.clientWidth;
    // Clay pixels are a whole number of screen pixels, so they're all the same size.
    const dpr = window.devicePixelRatio || 1;
    cell = Math.max(1, Math.round((wide >= 440 ? 2 : 1.7) * dpr)) / dpr;
    W = Math.floor(wide / cell);
    H = Math.floor(stage.clientHeight / cell);
    if (!W || !H) return;
    const side = Math.round(60 / cell); // for the labels
    spot = standing(W, H, side, side);
    down = lying(W, H, spot, 10 + 64 / cell);
    canvas.width = W;
    canvas.height = H;
    canvas.style.width = `${W * cell}px`;
    canvas.style.height = `${H * cell}px`;
    image = ctx.createImageData(W, H);
    px = new Uint32Array(image.data.buffer);
    base = new Uint32Array(W * H);
    room = roomFor(spot.reach);
    pic = new Uint32Array(room.w * room.h);
    place();
    draw();
  }

  const resized = new ResizeObserver(size);
  resized.observe(stage);
  const themed = new MutationObserver(() => {
    life.notice();
    draw();
  });
  themed.observe(root, { attributes: true, attributeFilter: ["class"] });
  // Nothing runs while it's out of view. On a phone the wheel starts off below the fold, so the clay
  // waits there until most of the picture is showing.
  const inView = new IntersectionObserver(
    ([{ isIntersecting, intersectionRatio, intersectionRect }]) => {
      seen = isIntersecting;
      if (intersectionRatio > 0.8 || intersectionRect.height > window.innerHeight * 0.8) begun = true;
      if (seen && moving(performance.now())) wake();
    },
    { threshold: [0, 0.8, 0.85] },
  );
  inView.observe(stage);

  stage.addEventListener("pointerdown", onDown);
  stage.addEventListener("pointermove", onMove);
  stage.addEventListener("pointerup", onUp);
  stage.addEventListener("pointercancel", onUp);
  stage.addEventListener("pointerleave", onLeave);
  stage.addEventListener("keydown", onKey);
  window.addEventListener("pointermove", onLook, { passive: true });

  if (!fresh) stage.dataset.touched = "";
  if (made < 0) {
    life.sit();
    worn = true;
    wear();
  } else stale = true;
  size();
  wake();

  return {
    /** Turn it into one of the ready-made pots. */
    form(i: number) {
      touch();
      if (made >= 0) hurry(FORMS[i].pot);
      stage.dataset.touched = "";
      form = i;
      goal = FORMS[i].pot;
      laps = LAPS;
      beat = 0;
      if (calm) {
        mix(pot, goal, goal, 0);
        goal = null;
        shaped();
        draw();
      }
      wake();
    },
    /** Pour another glaze over it. */
    glaze(i: number) {
      if (i === glaze) return;
      touch();
      hurry(aim);
      under = pour > 0.5 && !rubbed ? GLAZES[glaze] : null;
      glaze = i;
      pour = calm ? 1 : 0;
      worn = calm;
      stale = true;
      if (calm) draw();
      wake();
    },
    /** Tip it onto its side for the Code view, or stand it back up. */
    side(on: boolean) {
      if (on) hurry(aim);
      lieTo = on ? 1 : 0;
      laps = calm ? 0 : LAPS;
      beat = calm ? 0.3 : 0;
      if (calm) {
        lie = lieTo;
        draw();
      }
      wake();
    },
    /** Go straight to the finished pot. */
    skip() {
      touch();
      hurry(aim);
    },
    /** Clear it away and make the same pot again, from a block of clay. */
    again() {
      if (calm || made >= 0 || lieTo) return;
      if (goal) mix(pot, goal, goal, 0);
      goal = null;
      aim = copy(pot);
      last = copy(pot);
      made = 0;
      moment = making(0, aim);
      rubbed = 0;
      under = null;
      ready = false;
      stale = true;
      touch();
    },
    stop() {
      if (made > 300 || (made < 0 && !ready)) kept = { pot: copy(aim), form, glaze };
      cancelAnimationFrame(raf);
      raf = 0;
      seen = false;
      resized.disconnect();
      themed.disconnect();
      inView.disconnect();
      stage.removeEventListener("pointerdown", onDown);
      stage.removeEventListener("pointermove", onMove);
      stage.removeEventListener("pointerup", onUp);
      stage.removeEventListener("pointercancel", onUp);
      stage.removeEventListener("pointerleave", onLeave);
      stage.removeEventListener("keydown", onKey);
      window.removeEventListener("pointermove", onLook);
    },
  };
}
