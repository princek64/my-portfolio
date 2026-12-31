"use client";

import { useEffect, useRef } from "react";

// The pot on the home page's shelf, with my cat in it. Nothing to pull here: the one you can shape is in
// the Playground. The cat looks at the pointer and likes a stroke. The drawing code loads after the page.

const W = 104;
const H = 122;
const NAP_MS = 24000;

export function ShelfPot() {
  const box = useRef<HTMLSpanElement>(null);
  const clay = useRef<HTMLCanvasElement>(null);
  const den = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let left = false;
    let stop = () => {};
    Promise.all([import("app/lib/clay"), import("app/lib/clay-paint"), import("app/lib/clay-cat"), import("app/lib/clay-cat-life"), import("app/lib/clay-cat-gl")])
      .then(([{ FORMS, GLAZES }, { standing, drawPot, TILT }, { roomFor, mouthOf }, { catLife }, { startCat }]) => {
        const [el, pots, fur] = [box.current, clay.current, den.current];
        const ctx = pots?.getContext("2d");
        if (left || !el || !pots || !fur || !ctx) return;

        const { pot } = FORMS[0];
        const spot = standing(W, H, 2, 2);
        const room = roomFor(spot.reach);
        const mouth = mouthOf(pot, spot);
        const wide = Math.max(...pot.r) * spot.reach * 2 + 2;
        const foot = Math.ceil(spot.floor + pot.r[0] * spot.reach * TILT) + 1;
        [pots.width, pots.height] = [W, H];
        const image = ctx.createImageData(W, H);
        drawPot(new Uint32Array(image.data.buffer), W, H, { pot, spin: 0.3, glaze: GLAZES[0], under: null, pour: 1, rubbed: 0, wet: 0, rings: 1, open: 1, off: 0, gone: 0, dark: false, spot });
        ctx.putImageData(image, 0, 0);

        const life = catLife();
        life.sit();
        let cell = 0;
        let raf = 0;
        let before = 0;
        let petted = 0;
        let touched = performance.now();
        let look = { x: 0, y: 0, at: -Infinity };
        const draw = () => {
          if (cell && cat?.ready()) cat.draw(life.pose, room, mouth, cell);
        };
        const cat = startCat(fur, draw);

        // A clay pixel is a whole number of screen pixels, so they all come out the same size.
        const fit = () => {
          const dpr = window.devicePixelRatio || 1;
          cell = Math.max(1, Math.round((el.clientWidth / wide) * dpr)) / dpr;
          const inner = pots.parentElement!;
          inner.style.left = `${el.clientWidth / 2 - spot.cx * cell}px`;
          inner.style.bottom = `${(foot - H) * cell}px`;
          inner.style.width = pots.style.width = `${W * cell}px`;
          inner.style.height = pots.style.height = `${H * cell}px`;
          draw();
        };
        const sized = new ResizeObserver(fit);
        sized.observe(el);

        const still = window.matchMedia("(prefers-reduced-motion: reduce)");
        const frame = (now: number) => {
          raf = requestAnimationFrame(frame);
          const ms = Math.min(50, Math.max(0, now - before));
          before = now;
          if (!cat?.ready() || still.matches) return;
          const near = now - look.at < 5000;
          const r = fur.parentElement!.getBoundingClientRect();
          const x = (look.x - r.left) / cell - spot.cx;
          const y = mouth.front - 30 * room.unit - (look.y - r.top) / cell;
          const moved = life.live(ms, {
            place: "up",
            yaw: near ? Math.atan2(x, spot.reach) : 0,
            pitch: near ? Math.atan2(y, Math.hypot(x, spot.reach)) : 0,
            lively: now - look.at < 900,
            petted: now < petted,
            bored: now - touched > NAP_MS,
            dark: document.documentElement.classList.contains("dark"),
            rim: (spot.floor - mouth.front) / room.unit,
            above: mouth.front / room.unit,
          });
          if (moved) draw();
        };
        // Nothing runs while it's out of view.
        const inView = new IntersectionObserver(([{ isIntersecting }]) => {
          cancelAnimationFrame(raf);
          if (isIntersecting) raf = requestAnimationFrame(frame);
        });
        inView.observe(el);

        const onLook = (e: PointerEvent) => {
          look = { x: e.clientX, y: e.clientY, at: performance.now() };
          touched = look.at;
          const r = fur.getBoundingClientRect();
          if (e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom) petted = look.at + 700;
        };
        window.addEventListener("pointermove", onLook, { passive: true });

        stop = () => {
          cancelAnimationFrame(raf);
          sized.disconnect();
          inView.disconnect();
          cat?.stop();
          window.removeEventListener("pointermove", onLook);
        };
      })
      .catch(() => {});
    return () => {
      left = true;
      stop();
    };
  }, []);

  return (
    <span ref={box} aria-hidden="true" className="shelf-pot">
      <span className="absolute block">
        <canvas ref={clay} className="absolute left-0 top-0 [image-rendering:pixelated]" />
        <canvas ref={den} className="absolute left-0 top-0" />
      </span>
    </span>
  );
}
