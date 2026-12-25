// Turns the wheel, listens to your hands, and gives the page the pot's tokens.
// No React in here. app/components/clay-hero.tsx puts the words and buttons around it.
import { FORMS, GLAZES, LUMP, MAX_H, MIN_H, MIN_R, TILT, TOP, TUBE, bellyOf, clamp, copy, dissolve, drawPot, drawSide, mix, press, smooth, standing, swell, swellAt, tokensOf } from "./clay";
import type { Glaze, Pot, Scene, Tokens } from "./clay";

/** What the words around the pot need to know. `form` is -1 once someone has shaped it by hand. */
export type Shown = { tokens: Tokens; form: number; glaze: number; ready: boolean };

// The first few seconds: a lump is pulled up into a tube, the tube becomes a vase, the glaze runs down.
const PULL_MS = 850;
const SHAPE_MS = 950;
const POUR_MS = 950;
const TIP_MS = 720; // tipping onto its side for the Code view
const LAP_MS = 1500; // one run of the square under it
const LAPS = 3;
const FULL = 0.52; // the most a belly can swell
const FULL_SPEED = 0.1; // radians a frame
const WEAR_MS = 80; // how often the page picks up new tokens while the clay is moving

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
  const pot = copy(kept ? kept.pot : calm ? FORMS[0].pot : LUMP);
  let form = kept ? kept.form : 0;
  let glaze = kept ? kept.glaze : 0;
  let under: Glaze | null = null;
  let tokens = tokensOf(fresh ? FORMS[0].pot : pot);

  let intro = fresh && !calm ? 0 : -1; // ms since the lump landed, or -1 when that's over
  let goal: Pot | null = null; // the pot it's turning into
  let pour = fresh && !calm ? 0 : 1;
  let worn = !fresh; // the page has this glaze on
  let ready = !fresh || calm;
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
  let cell = 3; // css px per clay pixel
  let room = 12; // clear rows at the top, for the rim's measurement
  let image: ImageData | null = null;
  let px = new Uint32Array(0);
  let raf = 0;
  let last = 0;
  let drawn = 0;
  let seen = true;

  const scene = (): Scene => ({ pot, spin, glaze: GLAZES[glaze], under, pour: smooth(pour), dark: root.classList.contains("dark"), top: room });

  function draw() {
    if (!image) return;
    if (lie < 1) {
      drawPot(px, W, H, scene());
      dissolve(px, W, lie * 1.7);
    } else px.fill(0);
    drawSide(px, W, H, scene(), tokens.curve, lie, beat);
    ctx.putImageData(image, 0, 0);
  }

  /** Move the measurements to where the clay is. */
  function place() {
    if (!W) return;
    const { cx, floor, reach, tallest } = standing(W, H, room);
    const at = (el: HTMLElement, x: number, y: number) => (el.style.transform = `translate(${Math.round(x * cell)}px, ${Math.round(y * cell)}px)`);
    const tall = pot.h * tallest;
    const rim = pot.r[TOP] * reach;
    const row = Math.round(belly);
    at(lines.corner, 0, floor - (row / TOP) * tall);
    lines.corner.style.width = `${Math.round((cx - pot.r[row] * reach) * cell)}px`;
    at(lines.gap, cx - rim, floor - tall - rim * TILT - 12 / cell);
    lines.gap.style.width = `${Math.round(rim * 2 * cell)}px`;
    at(lines.type, cx + reach + 10 / cell, floor - tall);
    lines.type.style.height = `${Math.round(tall * cell)}px`;
  }

  /** Give the page what the pot is now. */
  function wear() {
    stale = false;
    wornAt = performance.now();
    if (worn) wearTokens(tokens, GLAZES[glaze]);
    if (ready) kept = { pot: copy(goal ?? pot), form, glaze };
    tell({ tokens, form, glaze, ready });
  }

  /** The shape changed: read it again. */
  function shaped() {
    tokens = tokensOf(pot);
    const row = grip?.kind === "corner" ? grip.row : tokens.belly;
    belly += (row - belly) * (calm ? 1 : 0.25);
    place();
    stale = true;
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

  const lapping = () => lie === 1 && lieTo === 1 && laps > 0;
  const busy = () => intro >= 0 || !!goal || pour < 1 || !!grip || over;
  const moving = () => busy() || speed > 0 || lie !== lieTo || lapping() || stale;

  function frame(now: number) {
    raf = 0;
    // A frame's time can be a little before the moment we asked for it, so never let time run backwards.
    const ms = clamp(now - last, 0, 50);
    const f = ms / 16.7;
    last = now;

    if (intro >= 0) {
      intro += ms;
      const shape = clamp((intro - PULL_MS) / SHAPE_MS, 0, 1);
      if (shape > 0) mix(pot, TUBE, FORMS[0].pot, smooth(shape));
      else mix(pot, LUMP, TUBE, smooth(Math.min(1, intro / PULL_MS)));
      if (shape === 1) intro = -1;
      place();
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
      speed = busy() ? speed + (FULL_SPEED - speed) * (1 - 0.92 ** f) : speed * 0.97 ** f;
      if (!busy() && speed < 0.002) speed = 0;
      spin += speed * f;
    }
    if (lie !== lieTo) lie = lieTo ? Math.min(1, lie + ms / TIP_MS) : Math.max(0, lie - ms / TIP_MS);
    else if (lapping()) {
      beat += ms / LAP_MS;
      if (beat > 1.3) {
        laps--;
        beat = laps ? 0 : 1;
      }
    }

    // Just turning looks right at half the frames, in an old game sort of way, and saves battery.
    const turning = !grip && !goal && intro < 0 && pour === 1 && lie === lieTo && lie < 1;
    if (!turning || now - drawn > 30) {
      drawn = now;
      draw();
    }
    if (stale && (now - wornAt > WEAR_MS || (!grip && !goal))) wear();
    if (seen && moving()) raf = requestAnimationFrame(frame);
  }

  function wake() {
    if (raf || !seen) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  /** Someone took over, so the opening is done. */
  function takeOver() {
    intro = -1;
    goal = null;
    form = -1;
    stage.dataset.touched = "";
  }

  // ─── Hands ────────────────────────────────────────────────────────────

  /** Where the pointer is, measured in clay: how far out from the middle, and how high up. */
  function clayAt(e: PointerEvent, side = 0) {
    const box = canvas.getBoundingClientRect();
    const { cx, floor, reach, tallest } = standing(W, H, room);
    const x = ((e.clientX - box.left) / box.width) * W - cx;
    const y = ((e.clientY - box.top) / box.height) * H;
    return { r: (side ? x * side : Math.abs(x)) / reach, up: (floor - y) / tallest, side: side || (x < 0 ? -1 : 1) };
  }

  function onClay(e: PointerEvent) {
    if (lieTo || !W) return false;
    const { r, up } = clayAt(e);
    return up > -0.05 && up < pot.h + 0.08 && r < pot.r[Math.round(clamp(up / pot.h, 0, 1) * TOP)] + 0.14;
  }

  function onDown(e: PointerEvent) {
    if (grip || e.button) return;
    const el = (e.target as HTMLElement).closest<HTMLElement>("[data-grip]");
    if (!el && !onClay(e)) return;
    const kind = (el ? el.dataset.grip : "clay") as Kind;
    const at = clayAt(e, kind === "corner" || kind === "gap" ? -1 : 0);
    const rim = kind === "clay" && at.up > pot.h - 0.06;
    const row = rim || kind === "gap" ? TOP : kind === "corner" ? Math.round(belly) : Math.round(clamp(at.up / pot.h, 0, 1) * TOP);
    const slip = { r: pot.r[row] - at.r, up: rim || kind === "type" ? pot.h - at.up : 0 };
    grip = { kind, side: at.side, row, rim, r: pot.r[row], up: at.up + slip.up, slip, belly: bellyOf(pot, row), from: { x: e.clientX, y: e.clientY }, moved: false };
    (el ?? canvas).setPointerCapture(e.pointerId);
    stage.dataset.held = kind;
    wake();
  }

  function onMove(e: PointerEvent) {
    if (!grip) {
      const near = e.pointerType !== "touch" && onClay(e);
      if (near !== over) {
        over = near;
        stage.dataset.over = String(near);
        wake();
      }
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
    wake();
  }

  function onLeave() {
    over = false;
    stage.dataset.over = "false";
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
    wake();
  }

  // ─── Setting up ───────────────────────────────────────────────────────

  function size() {
    const wide = stage.clientWidth;
    cell = wide >= 440 ? 3 : 2;
    room = Math.round(38 / cell);
    W = Math.floor(wide / cell);
    H = Math.floor(stage.clientHeight / cell);
    if (!W || !H) return;
    canvas.width = W;
    canvas.height = H;
    canvas.style.width = `${W * cell}px`;
    canvas.style.height = `${H * cell}px`;
    image = ctx.createImageData(W, H);
    px = new Uint32Array(image.data.buffer);
    place();
    draw();
  }

  const resized = new ResizeObserver(size);
  resized.observe(stage);
  const themed = new MutationObserver(draw);
  themed.observe(root, { attributes: true, attributeFilter: ["class"] });
  const inView = new IntersectionObserver(([entry]) => {
    seen = entry.isIntersecting;
    if (seen && moving()) wake();
  });
  inView.observe(stage);

  stage.addEventListener("pointerdown", onDown);
  stage.addEventListener("pointermove", onMove);
  stage.addEventListener("pointerup", onUp);
  stage.addEventListener("pointercancel", onUp);
  stage.addEventListener("pointerleave", onLeave);
  stage.addEventListener("keydown", onKey);

  size();
  if (!fresh) stage.dataset.touched = "";
  if (ready) {
    worn = true;
    wear();
  }
  wake();

  return {
    /** Turn it into one of the ready-made pots. */
    form(i: number) {
      takeOver();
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
      if (pour > 0.5) under = GLAZES[glaze];
      glaze = i;
      pour = calm ? 1 : 0;
      worn = calm;
      stale = true;
      if (calm) draw();
      wake();
    },
    /** Tip it onto its side for the Code view, or stand it back up. */
    side(on: boolean) {
      lieTo = on ? 1 : 0;
      laps = calm ? 0 : LAPS;
      beat = calm ? 0.3 : 0;
      if (calm) {
        lie = lieTo;
        draw();
      }
      wake();
    },
    stop() {
      if (intro > 300 || (intro < 0 && !ready)) kept = { pot: copy(goal ?? FORMS[0].pot), form: 0, glaze };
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
    },
  };
}
