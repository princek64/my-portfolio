"use client";

import { useEffect, useRef } from "react";

// The wordmark is always the real SVG text. A canvas layer on top draws the
// pixel version. A wave moves left to right: behind the wave front the text
// fades out (through a CSS mask) while the pixels fade in, so there is no
// swap and no jump. After a short hold the wave goes back.

const FORWARD_MS = 800;
const HOLD_MS = 700;
const BACK_MS = 800;
const BAND = 0.35; // width of the soft edge, as a share of the width
const MASK_STOPS = 28;

const easeInOut = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const smooth = (t: number) => t * t * (3 - 2 * t);
const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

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

    const clearMask = () => {
      svg.style.removeProperty("mask-image");
      svg.style.removeProperty("-webkit-mask-image");
    };

    const play = () => {
      if (runningRef.current || reduce.matches) return;
      const rect = svg.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      const W = Math.round(rect.width * dpr);
      const H = Math.round(rect.height * dpr);
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      runningRef.current = true;

      canvas.width = W;
      canvas.height = H;
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;

      const color = getComputedStyle(svg).color;
      const scale = H / 90; // device px per SVG unit

      // Render the text once, off screen, to decide which cells are on.
      const off = document.createElement("canvas");
      off.width = W;
      off.height = H;
      const octx = off.getContext("2d", { willReadFrequently: true })!;
      octx.fillStyle = "#000";
      octx.textBaseline = "alphabetic";
      octx.font = `700 ${64 * scale}px ${getComputedStyle(text).fontFamily}`;
      if ("letterSpacing" in octx) {
        (octx as unknown as { letterSpacing: string }).letterSpacing = `${-0.025 * 64 * scale}px`;
      }
      const baseline = Math.round(66 * scale);
      const left = Math.round(12 * scale);
      octx.fillText("Prince", left, baseline);
      const alpha = octx.getImageData(0, 0, W, H).data;

      // Whole device pixels, with the grid lined up to the baseline and the
      // start of the word so stems and bottoms land on cell edges.
      const cell = Math.max(3, Math.round(2.5 * dpr));
      const gap = Math.max(1, Math.round(cell * 0.2));
      const ox = left % cell;
      const oy = baseline % cell;
      const cols = Math.ceil((W - ox) / cell);
      const rows = Math.ceil((H - oy) / cell);

      type Dot = { x: number; y: number; cx: number };
      const dots: Dot[] = [];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x0 = ox + c * cell;
          const y0 = oy + r * cell;
          let sum = 0;
          let n = 0;
          for (let y = Math.max(0, y0); y < Math.min(H, y0 + cell); y++) {
            for (let x = Math.max(0, x0); x < Math.min(W, x0 + cell); x++) {
              sum += alpha[(y * W + x) * 4 + 3];
              n++;
            }
          }
          if (n && sum / n / 255 >= 0.42) {
            dots.push({ x: x0, y: y0, cx: (x0 + cell / 2) / W });
          }
        }
      }

      // 1 = pixels, 0 = text, for a position across the width.
      const state = (xn: number, p: number) => {
        const forward = p <= 1;
        const t = forward ? p : p - 1;
        const front = easeInOut(t) * (1 + BAND);
        const raw = smooth(clamp01((front - xn) / BAND));
        return forward ? raw : 1 - raw;
      };

      const render = (p: number) => {
        ctx.clearRect(0, 0, W, H);
        ctx.fillStyle = color;
        const size = cell - gap;
        let last = -1;
        for (const d of dots) {
          const s = state(d.cx, p);
          if (s <= 0) continue;
          if (s !== last) {
            ctx.globalAlpha = s;
            last = s;
          }
          ctx.fillRect(d.x, d.y, size, size);
        }
        ctx.globalAlpha = 1;

        // Text fades with the same curve, so the two always add up.
        let stops = "";
        for (let i = 0; i <= MASK_STOPS; i++) {
          const xn = i / MASK_STOPS;
          const a = 1 - state(xn, p);
          stops += `${i ? "," : ""}rgba(0,0,0,${a.toFixed(3)}) ${(xn * 100).toFixed(2)}%`;
        }
        const g = `linear-gradient(to right,${stops})`;
        svg.style.setProperty("-webkit-mask-image", g);
        svg.style.setProperty("mask-image", g);
      };

      canvas.style.opacity = "1";
      const total = FORWARD_MS + HOLD_MS + BACK_MS;
      const start = performance.now();

      const finish = () => {
        canvas.style.opacity = "0";
        ctx.clearRect(0, 0, W, H);
        clearMask();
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
      raf = requestAnimationFrame(frame);
    };

    playRef.current = play;

    const timer = window.setTimeout(() => {
      let seen = false;
      try {
        seen = sessionStorage.getItem("pixel-wordmark") === "1";
        sessionStorage.setItem("pixel-wordmark", "1");
      } catch {}
      if (!seen) (document.fonts?.ready ?? Promise.resolve()).then(() => !cancelled && play());
    }, 500);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      cancelAnimationFrame(raf);
      clearMask();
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
