"use client";

import { useEffect, useRef } from "react";

// On hover or focus the wordmark turns into a fine dot matrix with a wave that
// moves left to right, holds for a moment, then wave back to the real text.
//
// The SVG text is always the real thing. Ahead of the wave it is shown as is.
// Inside the wave a canvas draws both the bending text and the dots, and the
// SVG is hidden there with a hard CSS mask that lands exactly on a cell edge,
// so the two never overlap. Everything is drawn in whole device pixels.
// Only on screens that are at least 2x, where a dot is a few device pixels.

const FORWARD_MS = 800;
const HOLD_MS = 700;
const BACK_MS = 800;
const BAND = 0.35; // width of the wave edge, as a share of the width
const DOT_CSS = 1.33; // dot pitch in css px

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const smooth = (t: number) => t * t * (3 - 2 * t);
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// 1 = dots, 0 = real text, at a position across the width, for wave progress p
// (0 to 1 going to dots, 1 to 2 coming back).
function state(xn: number, p: number) {
  const forward = p <= 1;
  const t = forward ? p : p - 1;
  const front = easeInOut(t) * (1 + BAND);
  const raw = smooth(clamp01((front - xn) / BAND));
  return forward ? raw : 1 - raw;
}

export function PixelWordmark() {
  const svgRef = useRef<SVGSVGElement>(null);
  const textRef = useRef<SVGTextElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const runningRef = useRef(false);
  const playRef = useRef<() => void>(() => {});

  useEffect(() => {
    const svg = svgRef.current;
    const text = textRef.current;
    const canvas = canvasRef.current;
    if (!svg || !text || !canvas) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0;
    let cancelled = false;

    const setMask = (value: string | null) => {
      if (value) {
        svg.style.setProperty("mask-image", value);
        svg.style.setProperty("-webkit-mask-image", value);
      } else {
        svg.style.removeProperty("mask-image");
        svg.style.removeProperty("-webkit-mask-image");
      }
    };

    const play = () => {
      if (runningRef.current || reduce.matches) return;
      const dpr = window.devicePixelRatio || 1;
      if (dpr < 2) return;
      const rect = svg.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const W = Math.round(rect.width * dpr);
      const H = Math.round(rect.height * dpr);
      canvas.width = W;
      canvas.height = H;
      canvas.style.width = `${W / dpr}px`;
      canvas.style.height = `${H / dpr}px`;

      const color = getComputedStyle(svg).color;
      const scale = H / 90; // device px per SVG unit

      // The word, drawn once off screen the way the SVG draws it.
      const off = document.createElement("canvas");
      off.width = W;
      off.height = H;
      const octx = off.getContext("2d", { willReadFrequently: true });
      if (!octx) return;
      octx.fillStyle = color;
      octx.textBaseline = "alphabetic";
      octx.font = `700 ${64 * scale}px ${getComputedStyle(text).fontFamily}`;
      if ("letterSpacing" in octx) {
        (octx as unknown as { letterSpacing: string }).letterSpacing = `${-0.025 * 64 * scale}px`;
      }
      const baseline = Math.round(66 * scale);
      const left = Math.round(12 * scale);
      octx.fillText("Prince", left, baseline);
      const px = octx.getImageData(0, 0, W, H).data;

      // Whole device pixels, with the grid lined up to the start of the word
      // and the baseline so stems and feet land on cell edges.
      const cell = Math.max(3, Math.round(DOT_CSS * dpr));
      const gap = 1;
      const dot = cell - gap;
      const ox = left % cell;
      const oy = baseline % cell;

      type Cell = { x: number; y: number; xn: number; on: boolean; wy: number };
      const cells: Cell[] = [];
      for (let y = oy - cell; y < H; y += cell) {
        for (let x = ox - cell; x < W; x += cell) {
          let sum = 0;
          let n = 0;
          for (let yy = Math.max(0, y); yy < Math.min(H, y + cell); yy++) {
            for (let xx = Math.max(0, x); xx < Math.min(W, x + cell); xx++) {
              sum += px[(yy * W + xx) * 4 + 3];
              n++;
            }
          }
          const cov = n ? sum / n / 255 : 0;
          if (cov > 0) {
            cells.push({
              x,
              y,
              xn: (x + cell / 2) / W,
              on: cov >= 0.4,
              // bend of the text inside the wave, in a steady css-px rhythm
              wy: (y / dpr) * 0.96,
            });
          }
        }
      }

      // The columns of cells, left to right, to find where the real text
      // may show.
      const colXs: number[] = [];
      for (let x = ox - cell; x < W; x += cell) colXs.push(x);

      const render = (p: number) => {
        ctx.clearRect(0, 0, W, H);
        const amp = 10 * (dpr / 3);
        for (const c of cells) {
          const s = state(c.xn, p);
          if (s <= 0) continue; // the SVG draws this cell
          if (s < 1) {
            const bend = Math.round(Math.sin(c.wy + p * 9) * amp * 4 * s * (1 - s));
            ctx.globalAlpha = 1 - s;
            ctx.drawImage(off, c.x + bend, c.y, cell, cell, c.x, c.y, cell, cell);
          }
          if (c.on) {
            ctx.globalAlpha = Math.min(1, s * 1.4);
            ctx.fillStyle = color;
            ctx.fillRect(c.x, c.y, dot, dot);
          }
        }
        ctx.globalAlpha = 1;

        // Real text only where no cell is in the wave. One hard edge, on a
        // cell boundary.
        const forward = p <= 1;
        let edge = -1;
        if (forward) {
          const i = colXs.findIndex((x) => state((x + cell / 2) / W, p) === 0);
          edge = i === -1 ? W : colXs[i]; // text shows from here to the right
          if (i === 0) setMask(null);
          else if (edge >= W) setMask("linear-gradient(rgba(0,0,0,0),rgba(0,0,0,0))");
          else {
            const e = (edge / dpr).toFixed(3);
            setMask(`linear-gradient(to right, rgba(0,0,0,0) ${e}px, #000 ${e}px)`);
          }
        } else {
          const i = colXs.findIndex((x) => state((x + cell / 2) / W, p) > 0);
          edge = i === -1 ? W : colXs[i]; // text shows from the left up to here
          if (i === -1) setMask(null);
          else if (i === 0) setMask("linear-gradient(rgba(0,0,0,0),rgba(0,0,0,0))");
          else {
            const e = (edge / dpr).toFixed(3);
            setMask(`linear-gradient(to right, #000 ${e}px, rgba(0,0,0,0) ${e}px)`);
          }
        }
      };

      runningRef.current = true;
      canvas.style.opacity = "1";
      const total = FORWARD_MS + HOLD_MS + BACK_MS;
      const start = performance.now();

      const finish = () => {
        canvas.style.opacity = "0";
        ctx.clearRect(0, 0, W, H);
        setMask(null);
        runningRef.current = false;
      };

      const frame = (now: number) => {
        if (cancelled) return finish();
        const e = now - start;
        if (e >= total) return finish();
        let p: number;
        if (e < FORWARD_MS) p = e / FORWARD_MS;
        else if (e < FORWARD_MS + HOLD_MS) p = 1;
        else p = 1 + (e - FORWARD_MS - HOLD_MS) / BACK_MS;
        render(p);
        raf = requestAnimationFrame(frame);
      };
      render(0);
      raf = requestAnimationFrame(frame);
    };

    playRef.current = play;

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      setMask(null);
      canvas.style.opacity = "0";
      runningRef.current = false;
    };
  }, []);

  return (
    <span
      className="relative inline-block"
      onMouseEnter={() => playRef.current()}
      onFocus={() => playRef.current()}
    >
      <svg
        ref={svgRef}
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 320 90"
        role="img"
        aria-label="Prince"
        className="block h-10 w-auto text-[#111111] dark:text-neutral-100"
      >
        <title>Prince</title>
        <text
          ref={textRef}
          x="12"
          y="66"
          className="font-sans tracking-tight"
          fontWeight="700"
          fontSize="64"
          fill="currentColor"
        >
          Prince
        </text>
      </svg>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0 opacity-0"
      />
    </span>
  );
}
