// Turns the wheel, listens to your hands, and gives the page the pot's tokens.
// No React in here. app/components/clay-hero.tsx puts the words and buttons around it.
import { FORMS, GLAZES, MAX_H, MIN_H, MIN_R, TOP, bellyOf, clamp, copy, mix, press, swell, swellAt, tokensOf } from "./clay.ts";
import type { Glaze, Pot, Tokens } from "./clay.ts";
import { CHILLING, PICTURE, catLife, drawCat, noseAt, onCat, readCat, sizeFor } from "./clay-cat.ts";
import type { Cat } from "./clay-cat.ts";
import { TILT, ditherAt, drawPot, drawWheel, standing } from "./clay-paint.ts";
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
const NAP_MS = 24000; // the cat goes back to sleep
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
  let over = false;
  let grip: Grip | null = null;
  let belly = tokens.belly;

  let lie = 0; // 0 standing, 1 on its side
  let lieTo = 0;
  let beat = 0;
  let laps = 0;

  let W = 0;
  let H = 0;
  let cell = 2; // css px per clay pixel
  let margin = 0; // css px between the edge of the screen and the first label, on phones
  let spot = standing(1, 1, 0, 0);
  let down = lying(1, 1, spot, 0);
  let image: ImageData | null = null;
  let px = new Uint32Array(0);
  let raf = 0;
  let before = 0;
  let drawn = 0;
  let seen = true;
  let begun = false; // enough of the picture is in view to start making it

  const life = catLife();
  let photo: HTMLImageElement | null = null;
  let cat: Cat | null = null;
  let behind = new Uint32Array(0); // the cat and its shelf, kept so they're only drawn when something moves
  let hidden = calm ? 0 : 1; // how much of the cat hasn't settled yet
  let edge = new Float32Array(0);
  let catStale = true;
  let touched = performance.now();
  let petted = 0;
  let look: { x: number; y: number; at: number } | null = null;

  const dark = () => root.classList.contains("dark");
  const step = () => (made >= 0 ? (moment?.step ?? 0) : ready ? -1 : STEPS.length);

  // ─── Drawing ──────────────────────────────────────────────────────────

  function drawBehind() {
    catStale = false;
    behind.fill(0);
    if (!cat) return;
    const shape = made >= 0 && moment ? moment.pot : pot;
    const bare = lie > 0 || (made >= 0 && made < LANDS) || swap < 1;
    edge.fill(-99);
    if (!bare) {
      const tall = shape.h * spot.tallest;
      for (let y = 0; y < H; y++) {
        const t = (spot.floor - y) / tall;
        if (t >= 0 && t <= 1) edge[y] = spot.cx + shape.r[Math.round(t * TOP)] * spot.reach;
      }
    }
    drawCat(behind, W, H, cat, life.mood, dark(), spot, edge, hidden);
    // In the Code view the pot lies in front of the hanging paw, so none of it comes out underneath.
    if (lie > 0) for (let i = down.base * W; i < behind.length; i++) if (ditherAt(i % W, (i / W) | 0) < lie * 2) behind[i] = 0;
  }

  function draw() {
    if (!image) return;
    if (catStale) drawBehind();
    px.set(behind);
    const night = dark();
    const scene: Scene = { pot, spin, glaze: GLAZES[glaze], under, pour: smooth(pour), rubbed, wet, rings: 1, open: 1, off: 0, gone: 0, dark: night, spot };
    const now = moment;
    if (now) {
      const live = made >= 0;
      const on = live ? now.wheel : Math.max(now.wheel, swap);
      const raw = { ...scene, pot: now.pot, pour: 0, under: null, rubbed: 0, wet: now.wet, rings: now.rings, open: now.open, off: now.off };
      if (last && live && made < SWAP_MS) {
        const gone = made / SWAP_MS;
        drawWheel(px, W, H, { ...scene, pot: last, gone });
        drawPot(px, W, H, { ...scene, pot: last, gone });
      }
      if (on < 1) drawBoard(px, W, H, spot, now.lumps, Math.max(on, live ? 1 - made / READY : 0), night);
      if (now.lumps.length) {
        drawWheel(px, W, H, { ...raw, gone: 1 - on }, shadeOf(now.lumps[0]));
        if (now.wire && live) drawWire(px, W, H, spot, now.wire, false, night);
        for (const lump of now.lumps) drawLump(px, W, H, spot, live ? lump : { ...lump, gone: Math.max(lump.gone, swap) });
        if (now.wire && live) drawWire(px, W, H, spot, now.wire, true, night);
        if (!live) drawPot(px, W, H, { ...scene, gone: 1 - swap });
      } else {
        drawWheel(px, W, H, raw);
        drawPot(px, W, H, raw);
      }
      if (live) drawSplash(px, W, H, spot, now.landed);
    } else {
      const gone = clamp(lie * 1.7, 0, 1);
      drawWheel(px, W, H, { ...scene, gone });
      drawPot(px, W, H, { ...scene, gone });
      drawSide(px, W, H, pot, GLAZES[glaze], night, spot, down, tokens.curve, lie, beat);
    }
    ctx.putImageData(image, 0, 0);
  }

  /** Move the measurements to where the clay is. */
  function place() {
    if (!W) return;
    const { cx, floor, reach, tallest } = spot;
    const at = (el: HTMLElement, x: number, y: number) => (el.style.transform = `translate(${Math.round(x * cell)}px, ${Math.round(y * cell)}px)`);
    const tall = pot.h * tallest;
    const rim = pot.r[TOP] * reach;
    const row = Math.round(belly);
    at(lines.corner, margin / cell, floor - (row / TOP) * tall);
    lines.corner.style.width = `${Math.round((cx - pot.r[row] * reach) * cell - margin)}px`;
    at(lines.gap, cx - rim, floor - tall - rim * TILT - 12 / cell);
    lines.gap.style.width = `${Math.round(rim * 2 * cell)}px`;
    at(lines.type, cx - reach * 1.17 - 8 / cell, floor - tall);
    lines.type.style.height = `${Math.round(tall * cell)}px`;
  }

  /** Give the page what the pot is now. */
  function wear() {
    stale = false;
    wornAt = performance.now();
    if (worn) wearTokens(tokens, GLAZES[glaze]);
    if (ready) kept = { pot: copy(goal ?? pot), form, glaze };
    tell({ tokens, form, glaze, ready, step: step() });
  }

  /** The shape changed: read it again. */
  function shaped() {
    tokens = tokensOf(pot);
    const row = grip?.kind === "corner" ? grip.row : tokens.belly;
    belly += (row - belly) * (calm ? 1 : 0.25);
    place();
    stale = true;
    catStale = true;
  }

  function hold(f: number) {
    if (!grip?.moved) return;
    const firm = 1 - 0.78 ** f;
    if (grip.kind === "type" || grip.rim) pot.h += (clamp(grip.up, MIN_H, MAX_H) - pot.h) * firm;
    if (grip.kind === "clay") press(pot, clamp(grip.up / pot.h, 0, 1) * TOP, grip.r, firm * 0.7);
    if (grip.kind === "corner") {
      const now = swellAt(pot, grip.row);
      const want = clamp(grip.r - (pot.r[grip.row] - now), 0, FULL);
      swell(pot, grip.belly, now + (want - now) * firm);
    }
    if (grip.kind === "gap") press(pot, TOP, grip.r, firm, 8);
    shaped();
  }

  // ─── Time ─────────────────────────────────────────────────────────────

  const lapping = () => lie === 1 && lieTo === 1 && laps > 0;
  const shaping = () => !!goal || !!grip?.moved;
  const busy = () => made >= 0 || swap < 1 || shaping() || pour < 1 || rubbed > 0 || !!grip || over;
  const awake = (now: number) => !calm && !!cat && (hidden > 0 || now - touched < STOP_MS);
  const moving = (now: number) => busy() || speed > 0 || wet > 0 || lie !== lieTo || lapping() || stale || awake(now);

  /** One step of making it. */
  function make(ms: number) {
    const was = made;
    made = begun ? made + ms : Math.min(made + ms, READY);
    const from = moment?.step;
    moment = making(made, aim);
    if (was < 480 && made >= 480) life.flick(); // the wire
    if (was < LANDS && made >= LANDS) life.startle(); // the thud
    if (made < LANDS || was < LANDS) touched = before;
    if (made >= LANDS) catStale = true;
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
        under = null;
        ready = true;
        stale = true;
      }
    }
    wet = shaping() || rubbed > 0 ? 1 : Math.max(0, wet - ms / 900);
  }

  /** Where the cat should be looking: at your hand, or at the clay. */
  function watch(now: number) {
    const nose = noseAt(spot, sizeFor(spot.reach));
    let [x, y] = [spot.cx, spot.floor - pot.h * spot.tallest * 0.8];
    if (made >= 0 && moment) y = spot.floor - (moment.lumps[0]?.at[1] ?? moment.pot.h * 2) * spot.reach;
    else if (lie > 0.5) x = W * (0.05 + 0.9 * clamp(beat, 0, 1));
    if (look && now - look.at < 5000) {
      const box = canvas.getBoundingClientRect();
      [x, y] = [(look.x - box.left) / cell, (look.y - box.top) / cell];
    }
    return { x: clamp((x - nose.x) / (spot.reach * 1.5), -1, 1), y: clamp((y - nose.y) / spot.reach, -1, 1), petted: now < petted, bored: (made >= 0 && made < LANDS) || now - touched > NAP_MS };
  }

  function frame(now: number) {
    raf = 0;
    // A frame's time can be a little before the moment we asked for it, so never let time run backwards.
    const ms = clamp(now - before, 0, 50);
    const f = ms / 16.7;
    before = now;
    let still = !busy() && speed === 0 && lie === lieTo && !lapping() && wet === 0;

    if (made >= 0) make(ms);
    else {
      if (swap < 1) {
        swap = Math.min(1, swap + ms / SWAP_MS);
        if (swap === 1) moment = null;
        catStale = true;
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
    if (Math.abs(belly - (grip?.kind === "corner" ? grip.row : tokens.belly)) > 0.5) shaped();

    if (!calm) {
      const want = made >= 0 && moment ? moment.speed : busy() ? 1 : 0;
      speed = want ? speed + (FULL_SPEED * want - speed) * (1 - (made >= 0 ? 0.86 : 0.92) ** f) : speed * 0.97 ** f;
      if (!want && speed < 0.002) speed = 0;
      spin += speed * f;
    }
    if (lie !== lieTo) {
      lie = lieTo ? Math.min(1, lie + ms / TIP_MS) : Math.max(0, lie - ms / TIP_MS);
      catStale = true;
    } else if (lapping()) {
      beat += ms / LAP_MS;
      if (beat > 1.3) {
        laps--;
        beat = laps ? 0 : 1;
      }
    }
    if (cat && !calm) {
      if (hidden > 0) {
        hidden = Math.max(0, hidden - ms / 420);
        catStale = true;
      }
      if (life.live(ms, watch(now))) catStale = true;
      if (catStale) still = false;
    }

    // Just turning looks right at half the frames, in an old game sort of way, and saves battery.
    const turning = !grip && !goal && made < 0 && swap === 1 && pour === 1 && lie === lieTo && lie < 1;
    if (!still && (!turning || now - drawn > 30)) {
      drawn = now;
      draw();
    }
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
    if (made < 0 || made >= LANDS) life.wake();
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

  function onFur(e: PointerEvent) {
    if (!cat || onClay(e)) return false;
    const box = canvas.getBoundingClientRect();
    return onCat(cat, spot, (e.clientX - box.left) / cell, (e.clientY - box.top) / cell);
  }

  function onDown(e: PointerEvent) {
    if (grip || e.button) return;
    touch();
    const el = (e.target as HTMLElement).closest<HTMLElement>("[data-grip]");
    if (!el && !onClay(e)) {
      if (onFur(e)) petted = performance.now() + 1800;
      return;
    }
    if (made >= 0) return hurry(aim);
    if (goal) return;
    const kind = (el ? el.dataset.grip : "clay") as Kind;
    const at = clayAt(e, kind === "corner" || kind === "gap" ? -1 : 0);
    const rim = kind === "clay" && at.up > pot.h - 0.06;
    const row = rim || kind === "gap" ? TOP : kind === "corner" ? Math.round(belly) : Math.round(clamp(at.up / pot.h, 0, 1) * TOP);
    const slip = { r: pot.r[row] - at.r, up: rim || kind === "type" ? pot.h - at.up : 0 };
    grip = { kind, side: at.side, row, rim, r: pot.r[row], up: at.up + slip.up, slip, belly: bellyOf(pot, row), from: { x: e.clientX, y: e.clientY }, moved: false };
    (el ?? canvas).setPointerCapture(e.pointerId);
    stage.dataset.held = kind;
  }

  function onMove(e: PointerEvent) {
    if (!grip) {
      if (e.pointerType === "touch") return;
      touch();
      const near = onClay(e);
      if (near !== over) {
        over = near;
        stage.dataset.over = String(near);
      }
      if (!near && onFur(e)) petted = performance.now() + 900;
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
    if (!grip) return;
    grip = null;
    delete stage.dataset.held;
    touch();
  }

  function onLeave() {
    over = false;
    stage.dataset.over = "false";
  }

  /** The cat keeps an eye on the pointer, wherever it is on the page. */
  function onLook(e: PointerEvent) {
    look = { x: e.clientX, y: e.clientY, at: performance.now() };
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
    shaped();
    draw();
    touch();
  }

  // ─── Setting up ───────────────────────────────────────────────────────

  /** Read the cat's photo at the size it's drawn. */
  function readPhoto() {
    cat = null;
    if (!photo || !W) return;
    const size = sizeFor(spot.reach);
    const [w, h] = [Math.round(PICTURE.width * size), Math.round(PICTURE.height * size)];
    const paper = document.createElement("canvas");
    paper.width = w;
    paper.height = h;
    const pen = paper.getContext("2d", { willReadFrequently: true });
    if (!pen) return;
    pen.imageSmoothingQuality = "high";
    pen.drawImage(photo, 0, 0, w, h);
    cat = readCat(pen.getImageData(0, 0, w, h).data, w, h, size);
    catStale = true;
  }

  function size() {
    const wide = stage.clientWidth;
    const phone = wide < 440 || wide === window.innerWidth;
    margin = phone ? 12 : 0;
    // Clay pixels are a whole number of screen pixels, so they're all the same size.
    const dpr = window.devicePixelRatio || 1;
    cell = Math.max(1, Math.round((wide >= 440 ? 2 : 1.7) * dpr)) / dpr;
    W = Math.floor(wide / cell);
    H = Math.floor(stage.clientHeight / cell);
    if (!W || !H) return;
    spot = standing(W, H, Math.round(12 / cell), Math.round((phone ? 66 : 64) / cell));
    down = lying(W, H, spot, 10 + 56 / cell);
    canvas.width = W;
    canvas.height = H;
    canvas.style.width = `${W * cell}px`;
    canvas.style.height = `${H * cell}px`;
    image = ctx.createImageData(W, H);
    px = new Uint32Array(image.data.buffer);
    behind = new Uint32Array(W * H);
    edge = new Float32Array(H);
    readPhoto();
    place();
    draw();
  }

  const resized = new ResizeObserver(size);
  resized.observe(stage);
  const themed = new MutationObserver(() => {
    catStale = true;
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

  let stopped = false;
  const img = new Image();
  img.src = PICTURE.src;
  img.decode().then(
    () => {
      if (stopped) return;
      photo = img;
      readPhoto();
      if (calm) draw();
      wake();
    },
    () => {}, // no cat, then
  );

  size();
  if (!fresh) stage.dataset.touched = "";
  if (made < 0) {
    life.wake();
    Object.assign(life.mood, CHILLING);
    worn = true;
    wear();
  } else stale = true;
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
        catStale = true;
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
      stopped = true;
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
