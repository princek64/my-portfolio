"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { PointerEvent, TransitionEvent } from "react";
import { BLOCK, PHOTO, lookAt, progressAt, squaresFrom } from "../lib/pixel-swap";

/**
 * My photo, and one of ten photos of my cat hiding behind it.
 *
 * Hover and my photo breaks into pixels, starting where the pointer came in.
 * They get bigger, turn into the cat, and get smaller again until it is sharp.
 * Leave and it runs backwards, into the point where the pointer left. Each
 * visit shows the next cat, in a shuffled order, so every one turns up before
 * any repeats.
 *
 * Every cat is framed with its face where mine is, on the same dark backdrop,
 * in the same black and white, so it reads as one portrait changing.
 */
const CATS = Array.from({ length: 10 }, (_, i) => `/cats/cat-${String(i + 1).padStart(2, "0")}.jpg`);

const SHOW_MS = 900;
const HIDE_MS = 650;

type Point = { x: number; y: number };
const CENTRE: Point = { x: PHOTO / 2, y: PHOTO / 2 };

const easeInOut = (t: number) => t * t * (3 - 2 * t);

const loaded = (img: HTMLImageElement) => img.complete && img.naturalWidth > 0;

/** The photo at each pixel size, one canvas pixel per square. Halving each time gives a true average. */
function pixelated(img: HTMLImageElement) {
  const sizes = new Map<number, HTMLCanvasElement>();
  let from: CanvasImageSource = img;
  for (let pixel = 1; pixel <= BLOCK; pixel *= 2) {
    const small = document.createElement("canvas");
    small.width = small.height = PHOTO / pixel;
    const ctx = small.getContext("2d");
    if (!ctx) break;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(from, 0, 0, small.width, small.height);
    sizes.set(pixel, small);
    from = small;
  }
  return sizes;
}

function shuffled(n: number) {
  const order = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

function preload(src: string) {
  const img = new window.Image();
  img.src = src;
}

function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function ProfilePhoto({ href, className = "" }: { href: string; className?: string }) {
  const box = useRef<HTMLSpanElement>(null);
  const me = useRef<HTMLImageElement>(null);
  const cat = useRef<HTMLImageElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  // Where the change is: 0 is my photo, 1 is the cat. A quick back and forth just turns it around.
  const run = useRef({ at: 0, to: 0, raf: 0, last: 0, start: CENTRE, squares: squaresFrom(CENTRE.x, CENTRE.y), photos: null as Map<number, HTMLCanvasElement>[] | null });
  const [order, setOrder] = useState<number[]>(() => CATS.map((_, i) => i));
  const [step, setStep] = useState(0);
  const [on, setOn] = useState(false);

  // Shuffle once in the browser, and fetch the first cat so it's ready.
  useEffect(() => {
    const o = shuffled(CATS.length);
    setOrder(o);
    preload(CATS[o[0]]);
  }, []);

  useEffect(() => {
    const r = run.current;
    return () => cancelAnimationFrame(r.raf);
  }, []);

  const src = CATS[order[step % order.length]];

  function nextCat() {
    setStep((s) => {
      preload(CATS[order[(s + 2) % order.length]]);
      return s + 1;
    });
  }

  // Where the pointer crossed the edge, in px on the photo.
  function pointFrom(e: PointerEvent): Point {
    const r = box.current?.getBoundingClientRect();
    if (!r) return CENTRE;
    const at = (v: number) => Math.min(1, Math.max(0, v)) * PHOTO;
    return { x: at((e.clientX - r.left) / r.width), y: at((e.clientY - r.top) / r.height) };
  }

  function draw(p: number) {
    const ctx = canvas.current?.getContext("2d");
    const { photos, squares } = run.current;
    if (!ctx || !photos || !me.current || !cat.current) return;
    const sharp = [me.current, cat.current];
    const k = ctx.canvas.width / PHOTO; // device px per css px
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    for (const s of squares) {
      const { photo, pixel } = lookAt(progressAt(p, s.far));
      if (photo === 0 && pixel === 0) continue; // my real photo shows through
      const from = pixel ? photos[photo].get(pixel) : sharp[photo];
      if (!from) continue;
      const scale = (pixel ? from.width : sharp[photo].naturalWidth) / PHOTO;
      const x = Math.round(s.x * k);
      const y = Math.round(s.y * k);
      ctx.imageSmoothingEnabled = !pixel;
      ctx.drawImage(from, s.x * scale, s.y * scale, BLOCK * scale, BLOCK * scale, x, y, Math.round((s.x + BLOCK) * k) - x, Math.round((s.y + BLOCK) * k) - y);
    }
  }

  function frame(now: number) {
    const r = run.current;
    const passed = now - r.last;
    r.last = now;
    r.at = r.to === 1 ? Math.min(1, r.at + passed / SHOW_MS) : Math.max(0, r.at - passed / HIDE_MS);
    draw(easeInOut(r.at));
    if (r.at !== r.to) {
      r.raf = requestAnimationFrame(frame);
      return;
    }
    r.raf = 0;
    if (r.to === 0) {
      r.photos = null;
      nextCat();
    }
  }

  function go(to: 0 | 1, p: Point) {
    const r = run.current;
    r.to = to;
    if (!r.raf) r.start = p;
    if (r.raf || r.at === to) return; // already moving, so it turns around where it is
    const c = canvas.current;
    if (!c || !me.current || !cat.current) return;
    if (!r.photos) {
      if (!loaded(me.current) || !loaded(cat.current)) return; // it starts when the cat has loaded
      c.width = c.height = Math.round(PHOTO * (window.devicePixelRatio || 1));
      r.photos = [pixelated(me.current), pixelated(cat.current)];
    }
    r.squares = squaresFrom(p.x, p.y);
    r.last = performance.now();
    r.raf = requestAnimationFrame(frame);
  }

  function show(p: Point) {
    setOn(true);
    if (!reducedMotion()) go(1, p);
  }

  function hide(p: Point) {
    setOn(false);
    if (!reducedMotion()) go(0, p);
  }

  // With reduced motion the cat just fades in and out, so line up the next one after that.
  function onTransitionEnd(e: TransitionEvent) {
    if (on || e.target !== e.currentTarget || e.propertyName !== "opacity") return;
    nextCat();
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener"
      className={`block rounded-full ${className}`}
      onFocus={(e) => {
        if (e.currentTarget.matches(":focus-visible")) show(CENTRE);
      }}
      onBlur={() => {
        if (on) hide(CENTRE);
      }}
    >
      <span
        ref={box}
        className="pp"
        data-on={on}
        // Touch has no hover, and a tap opens LinkedIn, so only a mouse or pen plays.
        onPointerEnter={(e) => {
          if (e.pointerType !== "touch") show(pointFrom(e));
        }}
        onPointerLeave={(e) => {
          if (e.pointerType !== "touch") hide(pointFrom(e));
        }}
      >
        <Image
          ref={me}
          src="/profile.png"
          alt="Prince Kukreja"
          className="pp-me"
          unoptimized
          width={160}
          height={160}
          loading="eager"
        />
        <span className="pp-cat" aria-hidden="true" onTransitionEnd={onTransitionEnd}>
          <Image
            ref={cat}
            src={src}
            alt=""
            unoptimized
            width={160}
            height={160}
            onLoad={() => {
              if (run.current.to === 1) go(1, run.current.start);
            }}
          />
        </span>
        <canvas ref={canvas} className="pp-pixels" aria-hidden="true" />
      </span>
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  );
}
