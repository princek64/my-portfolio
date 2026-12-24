"use client";

import { useEffect, useRef, useState } from "react";
import { LOGO_DOTS, LOGO_GRID, LOGO_H, LOGO_P, LOGO_RINCE } from "./logo-shapes";

// On hover or focus the wordmark turns into a fine dot matrix with a wave that
// moves left to right, holds for a moment, then wave back to the real text.
//
// The SVG is always the real thing. Ahead of the wave it is shown as is.
// Inside the wave a canvas draws both the bending text and the dots, and the
// SVG is hidden there with a hard CSS mask that lands exactly on a cell edge,
// so the two never overlap. Everything is drawn in whole device pixels.
// Only on screens that are at least 2x, where a dot is a few device pixels.

const FORWARD_MS = 800;
const HOLD_MS = 700;
const BACK_MS = 800;
const BAND = 0.35; // width of the wave edge, as a share of the width

// The artboard, in css pixels. Every straight edge of the logo lands on a whole pixel.
// The word starts 7px in and 16px down. That is room for the Santa hat, and the wordmark
// is pulled left by the same 7px, so the P lines up with the page.
const VB_W = 96;
const VB_H = 46;
const LOGO_X = 7;
const LOGO_Y = 16;
const HAT_RED = "#d8322f";
// The pixel hat: 10 columns by 7 rows, on the same grid as the dots. R is red, W is white.
const PIXEL_HAT = ["......WW..", "...RRRWW..", "..RRRRR...", "..RRRRRR..", ".RRRRRRRR.", "WWWWWWWWWW", "WWWWWWWWWW"];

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
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hatRef = useRef<SVGSVGElement>(null);
  const hatOnRef = useRef(false);
  const [hatOn, setHatOn] = useState(false);
  const runningRef = useRef(false);
  const playRef = useRef<() => void>(() => {});

  // Santa hat from 1 December to 6 January.
  useEffect(() => {
    const d = new Date();
    const festive = d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 6);
    hatOnRef.current = festive;
    setHatOn(festive);
  }, []);

  useEffect(() => {
    const svg = svgRef.current;
    const canvas = canvasRef.current;
    if (!svg || !canvas) return;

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
      const scale = H / VB_H; // device px per css px

      // The word, drawn once off screen the way the SVG draws it.
      const off = document.createElement("canvas");
      off.width = W;
      off.height = H;
      const octx = off.getContext("2d", { willReadFrequently: true });
      if (!octx) return;
      octx.setTransform(scale, 0, 0, scale, LOGO_X * scale, LOGO_Y * scale);
      octx.fillStyle = color;
      octx.fill(new Path2D(LOGO_P));
      octx.fill(new Path2D(LOGO_RINCE));
      const px = octx.getImageData(0, 0, W, H).data;

      // One dot per square of the logo's own grid. On a 2x or 3x screen a square is a whole
      // number of device pixels, so every dot and every gap is sharp.
      const minX = Math.round(LOGO_X * scale);
      const baseline = Math.round((LOGO_Y + LOGO_H) * scale);
      const cell = LOGO_GRID * scale;
      const gap = Math.max(1, Math.round(cell * 0.2));

      // The pixel hat sits level, 1px above the P, one square wider on each side.
      const hatX = minX - cell;
      const hatY = Math.round((LOGO_Y - 1) * scale) - PIXEL_HAT.length * cell;
      const hatXn = (hatX + (PIXEL_HAT[0].length * cell) / 2) / W;
      const darkTheme = document.documentElement.classList.contains("dark");
      const drawPixelHat = (alpha: number) => {
        ctx.globalAlpha = alpha;
        const paint = (kind: string, fill: string, grow: number) => {
          ctx.fillStyle = fill;
          PIXEL_HAT.forEach((row, r) => {
            row.split("").forEach((ch, c) => {
              if (ch !== kind) return;
              const x = Math.round(hatX + c * cell);
              const y = Math.round(hatY + r * cell);
              const x1 = Math.round(hatX + (c + 1) * cell);
              const y1 = Math.round(hatY + (r + 1) * cell);
              ctx.fillRect(x - grow, y - grow, x1 - x + grow * 2, y1 - y + grow * 2);
            });
          });
        };
        // On a white page the white parts get one thin line around the outside.
        if (!darkTheme) paint("W", "#cfcfcf", 1);
        paint("R", HAT_RED, 0);
        paint("W", "#ffffff", 0);
        ctx.globalAlpha = 1;
      };

      type Cell = { x: number; y: number; w: number; h: number; xn: number; on: boolean; wy: number };
      const cells: Cell[] = [];
      const firstCol = -Math.ceil(minX / cell) - 1;
      const lastCol = Math.ceil((W - minX) / cell) + 1;
      const rowCount = Math.ceil(baseline / cell) + 2;
      const colXs: { x: number; xn: number }[] = [];
      for (let c = firstCol; c <= lastCol; c++) {
        const fx = minX + c * cell;
        const x = Math.round(fx);
        if (x >= 0 && x < W) colXs.push({ x, xn: (fx + cell / 2) / W });
      }
      for (let r = 0; r < rowCount; r++) {
        const fy = baseline - (r + 1) * cell;
        const y0 = Math.round(fy);
        const y1 = Math.round(fy + cell);
        if (y1 <= 0 || y0 >= H) continue;
        for (let c = firstCol; c <= lastCol; c++) {
          const fx = minX + c * cell;
          const x0 = Math.round(fx);
          const x1 = Math.round(fx + cell);
          if (x1 <= 0 || x0 >= W) continue;
          let sum = 0;
          let n = 0;
          for (let yy = Math.max(0, y0); yy < Math.min(H, y1); yy++) {
            for (let xx = Math.max(0, x0); xx < Math.min(W, x1); xx++) {
              sum += px[(yy * W + xx) * 4 + 3];
              n++;
            }
          }
          const cov = n ? sum / n / 255 : 0;
          const on = LOGO_DOTS[LOGO_DOTS.length - 1 - r]?.[c] === "#";
          if (cov > 0 || on) {
            cells.push({
              x: x0,
              y: y0,
              w: x1 - x0,
              h: y1 - y0,
              xn: (fx + cell / 2) / W,
              on,
              wy: (fy / dpr) * 0.9,
            });
          }
        }
      }

      const render = (p: number) => {
        ctx.clearRect(0, 0, W, H);
        // The wave bends the text sideways, but only in whole dots, so a stem
        // stays a straight line of dots and never frays into single pixels.
        const reach = 1; // dots, at the strongest point of the wave
        for (const c of cells) {
          const s = state(c.xn, p);
          if (s <= 0) continue; // the SVG draws this cell
          if (s < 1) {
            const bend = Math.round(Math.sin(c.wy + p * 9) * reach * 4 * s * (1 - s));
            ctx.globalAlpha = 1 - s;
            ctx.drawImage(off, Math.round(c.x + bend * cell), c.y, c.w, c.h, c.x, c.y, c.w, c.h);
          }
          if (c.on) {
            ctx.globalAlpha = Math.min(1, s * 1.4);
            ctx.fillStyle = color;
            ctx.fillRect(c.x, c.y, c.w - gap, c.h - gap);
          }
        }
        ctx.globalAlpha = 1;

        // The Santa hat: the classic one fades out as the wave reaches it, the pixel one in.
        if (hatOnRef.current) {
          const sh = state(hatXn, p);
          if (hatRef.current) hatRef.current.style.opacity = String(1 - sh);
          if (sh > 0) drawPixelHat(sh);
        }

        // Real text only where no cell is in the wave. One hard edge, on a
        // cell boundary.
        const forward = p <= 1;
        let edge = -1;
        if (forward) {
          const i = colXs.findIndex((col) => state(col.xn, p) === 0);
          edge = i === -1 ? W : colXs[i].x; // text shows from here to the right
          if (i === 0) setMask(null);
          else if (edge >= W) setMask("linear-gradient(rgba(0,0,0,0),rgba(0,0,0,0))");
          else {
            const e = (edge / dpr).toFixed(3);
            setMask(`linear-gradient(to right, rgba(0,0,0,0) ${e}px, #000 ${e}px)`);
          }
        } else {
          const i = colXs.findIndex((col) => state(col.xn, p) > 0);
          edge = i === -1 ? W : colXs[i].x; // text shows from the left up to here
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
        if (hatRef.current) hatRef.current.style.opacity = hatOnRef.current ? "1" : "0";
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
      if (hatRef.current) hatRef.current.style.opacity = hatOnRef.current ? "1" : "0";
      runningRef.current = false;
    };
  }, []);

  return (
    <span
      className="relative -ml-[7px] inline-block"
      onMouseEnter={() => playRef.current()}
      onFocus={() => playRef.current()}
    >
      <svg
        ref={svgRef}
        xmlns="http://www.w3.org/2000/svg"
        viewBox={`0 0 ${VB_W} ${VB_H}`}
        role="img"
        aria-label="Prince"
        className="-mt-[6px] block h-[46px] w-auto text-[#111111] dark:text-neutral-100"
      >
        <g transform={`translate(${LOGO_X} ${LOGO_Y})`} fill="currentColor">
          <path d={LOGO_P} />
          <path d={LOGO_RINCE} />
        </g>
      </svg>
      <svg
        ref={hatRef}
        aria-hidden="true"
        viewBox={`0 0 ${VB_W} ${VB_H}`}
        className={`pointer-events-none absolute -top-[6px] left-0 block h-[46px] w-auto ${hatOn ? "hat-in" : ""}`}
        style={{ opacity: hatOn ? 1 : 0 }}
      >
        <path d="M7.7 12C8.5 5.1 13.3 .9 20.5 1.7C19.3 4.3 20.3 8.5 22.3 12Z" fill={HAT_RED} />
        <rect x="6" y="11" width="18" height="4" rx="2" fill="#fff" />
        <circle cx="21" cy="2.5" r="2.5" fill="#fff" />
        <g fill="none" stroke="#cfcfcf" strokeWidth="0.5" className="dark:hidden">
          <rect x="6.25" y="11.25" width="17.5" height="3.5" rx="1.75" />
          <circle cx="21" cy="2.5" r="2.25" />
        </g>
      </svg>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute -top-[6px] left-0 opacity-0"
      />
    </span>
  );
}
