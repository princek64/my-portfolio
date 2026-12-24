"use client";

import { useEffect, useRef, useState } from "react";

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

// The artboard has some room above the word, for the Santa hat.
const VB_Y = -14;
const VB_H = 104;
const HAT_RED = "#d8322f";
// The pixel hat: 10 columns by 6 rows. R is red, W is white.
const PIXEL_HAT = ["...RRR....", "..RRRRRR..", ".RRRRRRRWW", ".RRRRRRRWW", "WWWWWWWWW.", "WWWWWWWWW."];

// The dot on the i is a pixel crown. It is already made of pixels, so it stays put while the letters
// turn to dots. The letters use the dotless i, and screen readers get "Prince" from the label.
const LETTERS = "Pr\u0131nce";
const CROWN = [
  "#....##....#",
  "##...##...##",
  "###.####.###",
  "############",
  "############",
  "............",
  "############",
];
const CROWN_BLUE = "#47a3f3";
const CROWN_CELL = VB_H / 46; // 1 css px at the 46px height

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
      const scale = H / VB_H; // device px per SVG unit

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
      const baseline = Math.round((66 - VB_Y) * scale);
      const left = Math.round(12 * scale);
      octx.fillText(LETTERS, left, baseline);
      const px = octx.getImageData(0, 0, W, H).data;

      // Measure the word: where its left edge, top and baseline are, and how
      // thick a stem is. Then pick a dot pitch so the stem is a whole number
      // of dots wide and the capital height a whole number of dots tall. That
      // is what keeps the P's line straight.
      const solid = (x: number, y: number) =>
        x >= 0 && y >= 0 && x < W && y < H && px[(y * W + x) * 4 + 3] > 128;
      let minX = W;
      let minY = H;
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          if (solid(x, y)) {
            if (x < minX) minX = x;
            if (y < minY) minY = y;
          }
        }
      }
      const capH = Math.max(1, baseline - minY);
      const stemRow = Math.round(baseline - capH * 0.15);
      let stem = 0;
      while (solid(minX + stem, stemRow)) stem++;
      const target = DOT_CSS * dpr;
      let cell = target;
      let bestError = Infinity;
      for (let n = Math.round(capH / (target * 1.25)); n <= Math.round(capH / (target * 0.8)); n++) {
        const c = capH / n;
        const error = Math.abs(stem / c - Math.round(stem / c));
        if (error < bestError - 0.001) {
          bestError = error;
          cell = c;
        }
      }
      const dot = cell * 0.78;

      // The pixel hat, sitting on the P. Cells are whole device pixels.
      let pTop = H;
      for (let y = 0; y < H && pTop === H; y++) {
        for (let x = minX; x < minX + Math.max(2, stem); x++) {
          if (solid(x, y)) {
            pTop = y;
            break;
          }
        }
      }
      const hs = Math.max(2, Math.round(3.6 * scale));
      const hatX = minX - Math.round(hs * 0.6);
      const hatY = pTop + Math.round(hs * 0.6) - PIXEL_HAT.length * hs;
      const hatXn = (hatX + (PIXEL_HAT[0].length * hs) / 2) / W;
      const darkTheme = document.documentElement.classList.contains("dark");
      const drawPixelHat = (alpha: number) => {
        ctx.globalAlpha = alpha;
        PIXEL_HAT.forEach((row, r) => {
          for (let c = 0; c < row.length; c++) {
            const ch = row[c];
            if (ch === ".") continue;
            const x = hatX + c * hs;
            const y = hatY + r * hs;
            ctx.fillStyle = ch === "R" ? HAT_RED : "#ffffff";
            ctx.fillRect(x, y, hs, hs);
            if (ch === "W" && !darkTheme) {
              ctx.strokeStyle = "rgba(0,0,0,0.22)";
              ctx.lineWidth = 1;
              ctx.strokeRect(x + 0.5, y + 0.5, hs - 1, hs - 1);
            }
          }
        });
        ctx.globalAlpha = 1;
      };

      type Cell = { x: number; y: number; w: number; h: number; fx: number; fy: number; xn: number; on: boolean; wy: number };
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
          if (cov > 0) {
            cells.push({
              x: x0,
              y: y0,
              w: x1 - x0,
              h: y1 - y0,
              fx: fx + (cell - dot) / 2,
              fy: fy + (cell - dot) / 2,
              xn: (fx + cell / 2) / W,
              on: cov >= 0.45,
              wy: (fy / dpr) * 0.9,
            });
          }
        }
      }

      const render = (p: number) => {
        ctx.clearRect(0, 0, W, H);
        // The wave bends the text sideways, but only in whole dots, so a stem
        // stays a straight line of dots and never frays into single pixels.
        const reach = 1.5; // dots, at the strongest point of the wave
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
            ctx.fillRect(c.fx, c.fy, dot, dot);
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
      className="relative inline-block"
      onMouseEnter={() => playRef.current()}
      onFocus={() => playRef.current()}
    >
      <svg
        ref={svgRef}
        xmlns="http://www.w3.org/2000/svg"
        viewBox={`0 ${VB_Y} 320 ${VB_H}`}
        role="img"
        aria-label="Prince"
        className="-mt-[6px] block h-[46px] w-auto text-[#111111] dark:text-neutral-100"
      >
        <title>Prince</title>
        <text
          ref={textRef}
          x="12"
          y="66"
          className="font-display tracking-tight"
          fontWeight="700"
          fontSize="64"
          fill="currentColor"
        >
          {LETTERS}
        </text>
      </svg>
      <svg
        aria-hidden="true"
        viewBox={`0 ${VB_Y} 320 ${VB_H}`}
        shapeRendering="crispEdges"
        className="pointer-events-none absolute -top-[6px] left-0 block h-[46px] w-auto"
      >
        {CROWN.flatMap((row, r) =>
          row.split("").map((ch, c) =>
            ch === "#" ? (
              <rect
                key={`${r}-${c}`}
                x={(30 + c) * CROWN_CELL}
                y={VB_Y + (12 + r) * CROWN_CELL}
                width={CROWN_CELL}
                height={CROWN_CELL}
                fill={CROWN_BLUE}
              />
            ) : null,
          ),
        )}
      </svg>
      <svg
        ref={hatRef}
        aria-hidden="true"
        viewBox={`0 ${VB_Y} 320 ${VB_H}`}
        className={`pointer-events-none absolute -top-[6.2px] left-0 block h-[46.2px] w-auto ${hatOn ? "hat-in" : ""}`}
        style={{ opacity: hatOn ? 1 : 0 }}
      >
        <g transform="translate(33 20.5) rotate(-12) scale(0.95)">
          <path d="M-17 0 C-15 -16 -4 -26 13 -24 C10 -18 13 -8 19 0 Z" fill={HAT_RED} />
          <path d="M-17 0 C-15 -9 -10 -16 -4 -20 C-9 -12 -8 -5 -6 0 Z" fill="#a82320" opacity="0.55" />
          <circle cx="14" cy="-24" r="5.2" fill="#fff" stroke="rgba(0,0,0,0.2)" strokeWidth="1" />
          <rect x="-20" y="-4" width="42" height="8" rx="4" fill="#fff" stroke="rgba(0,0,0,0.2)" strokeWidth="1" />
        </g>
      </svg>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute -top-[6.2px] left-0 opacity-0"
      />
    </span>
  );
}
