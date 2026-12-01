"use client";

import { useEffect, useRef } from "react";

// The wordmark is real SVG text. On load, and on hover or focus, a canvas
// overlay wipes it into a pixel grid left to right, holds, then wipes back.
// The SVG text is hidden only while the canvas is drawing, so the accessible
// name and layout never change.

const CELL = 2.5; // css px per pixel cell
const FORWARD_MS = 650;
const HOLD_MS = 900;
const BACK_MS = 650;
const BAND = 0.3; // width of the wipe edge, as a share of the width

function hash(x: number, y: number) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

export function PixelWordmark() {
  const wrapRef = useRef<HTMLSpanElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const textRef = useRef<SVGTextElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const runningRef = useRef(false);
  const playRef = useRef<() => void>(() => {});

  useEffect(() => {
    const wrap = wrapRef.current;
    const svg = svgRef.current;
    const text = textRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !svg || !text || !canvas) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0;
    let cancelled = false;

    const play = () => {
      if (runningRef.current || reduce.matches) return;
      const rect = svg.getBoundingClientRect();
      const w = Math.round(rect.width);
      const h = Math.round(rect.height);
      if (!w || !h) return;
      runningRef.current = true;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        runningRef.current = false;
        return;
      }

      const scale = h / 90;
      const cs = getComputedStyle(text);
      const color = getComputedStyle(svg).color;

      // Draw the text once into an offscreen canvas, same size as the SVG.
      const off = document.createElement("canvas");
      off.width = w * dpr;
      off.height = h * dpr;
      const octx = off.getContext("2d")!;
      octx.scale(dpr, dpr);
      octx.fillStyle = color;
      octx.textBaseline = "alphabetic";
      octx.font = `700 ${64 * scale}px ${cs.fontFamily}`;
      if ("letterSpacing" in octx) {
        (octx as unknown as { letterSpacing: string }).letterSpacing = `${-0.025 * 64 * scale}px`;
      }
      octx.fillText("Prince", 12 * scale, 66 * scale);

      // Which cells are "on" in the pixel version.
      const cols = Math.ceil(w / CELL);
      const rows = Math.ceil(h / CELL);
      const data = octx.getImageData(0, 0, off.width, off.height).data;
      const on = new Uint8Array(cols * rows);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          let sum = 0;
          let n = 0;
          const x0 = Math.floor(c * CELL * dpr);
          const y0 = Math.floor(r * CELL * dpr);
          const x1 = Math.min(off.width, Math.floor((c + 1) * CELL * dpr));
          const y1 = Math.min(off.height, Math.floor((r + 1) * CELL * dpr));
          for (let y = y0; y < y1; y++) {
            for (let x = x0; x < x1; x++) {
              sum += data[(y * off.width + x) * 4 + 3];
              n++;
            }
          }
          on[r * cols + c] = n && sum / n / 255 > 0.4 ? 1 : 0;
        }
      }

      const draw = (p: number) => {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = color;
        // p: 0..1 forward wipe, 1..2 back wipe
        const forward = p <= 1;
        const t = forward ? p : p - 1;
        const front = t * (1 + BAND);
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const xn = (c * CELL) / w;
            const raw = Math.min(1, Math.max(0, (front - xn) / BAND));
            const s = forward ? raw : 1 - raw; // 1 = pixel, 0 = smooth text
            const pixel = s >= hash(c, r) && s > 0;
            if (pixel) {
              if (on[r * cols + c]) {
                ctx.fillRect(c * CELL, r * CELL, CELL - 0.6, CELL - 0.6);
              }
            } else {
              const sx = c * CELL * dpr;
              const sy = r * CELL * dpr;
              const sw = CELL * dpr;
              ctx.drawImage(off, sx, sy, sw, sw, c * CELL, r * CELL, CELL, CELL);
            }
          }
        }
      };

      text.style.opacity = "0";
      canvas.style.opacity = "1";
      const total = FORWARD_MS + HOLD_MS + BACK_MS;
      const start = performance.now();

      const frame = (now: number) => {
        if (cancelled) return;
        const e = now - start;
        if (e >= total) {
          canvas.style.opacity = "0";
          text.style.opacity = "";
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          runningRef.current = false;
          return;
        }
        let p: number;
        if (e < FORWARD_MS) p = e / FORWARD_MS;
        else if (e < FORWARD_MS + HOLD_MS) p = 1;
        else p = 1 + (e - FORWARD_MS - HOLD_MS) / BACK_MS;
        draw(p);
        raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
    };

    playRef.current = play;

    const fontsReady = document.fonts?.ready ?? Promise.resolve();
    const timer = window.setTimeout(() => {
      let seen = false;
      try {
        seen = sessionStorage.getItem("pixel-wordmark") === "1";
        sessionStorage.setItem("pixel-wordmark", "1");
      } catch {}
      if (!seen) fontsReady.then(() => !cancelled && play());
    }, 400);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      cancelAnimationFrame(raf);
      text.style.opacity = "";
      runningRef.current = false;
    };
  }, []);

  return (
    <span
      ref={wrapRef}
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
