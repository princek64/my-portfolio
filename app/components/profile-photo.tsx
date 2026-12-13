"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { PointerEvent, TransitionEvent } from "react";

/**
 * My photo, and one of ten photos of my cat hiding behind it.
 *
 * Hover and the cat grows out of the exact point where the pointer came in, as
 * a circle that starts as a dot and spreads until it just covers the photo,
 * while my photo dims and softens underneath. Leave and the circle shrinks
 * away into the point where the pointer left. Each visit shows the next cat,
 * in a shuffled order, so every one turns up before any repeats.
 *
 * Every cat is framed with its face where mine is, on the same dark backdrop,
 * in the same black and white, so it reads as one portrait changing.
 */
const CATS = Array.from({ length: 10 }, (_, i) => `/cats/cat-${String(i + 1).padStart(2, "0")}.jpg`);

const SPREAD = { duration: 900, easing: "cubic-bezier(0.5, 0, 0.15, 1)" };
const SHRINK = { duration: 650, easing: "cubic-bezier(0.33, 1, 0.68, 1)" };

type Point = { x: number; y: number; r: number };
const CENTRE: Point = { x: 50, y: 50, r: 52 };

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

const circle = (r: number, p: Point) => `circle(${r}% at ${p.x}% ${p.y}%)`;

function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function ProfilePhoto({ href, className = "" }: { href: string; className?: string }) {
  const box = useRef<HTMLSpanElement>(null);
  const cat = useRef<HTMLSpanElement>(null);
  const anim = useRef<Animation | null>(null);
  const [order, setOrder] = useState<number[]>(() => CATS.map((_, i) => i));
  const [step, setStep] = useState(0);
  const [on, setOn] = useState(false);

  // Shuffle once in the browser, and fetch the first cat so it's ready.
  useEffect(() => {
    const o = shuffled(CATS.length);
    setOrder(o);
    preload(CATS[o[0]]);
  }, []);

  const src = CATS[order[step % order.length]];

  function nextCat() {
    setStep((s) => {
      preload(CATS[order[(s + 2) % order.length]]);
      return s + 1;
    });
  }

  // Where the pointer crossed the edge, and how big the circle must grow from
  // there to just cover the round photo, so all of the motion is visible.
  function pointFrom(e: PointerEvent): Point {
    const r = box.current?.getBoundingClientRect();
    if (!r) return CENTRE;
    const x = Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100));
    const y = Math.min(100, Math.max(0, ((e.clientY - r.top) / r.height) * 100));
    return { x, y, r: Math.hypot(x - 50, y - 50) + 52 };
  }

  // Start from wherever the circle is right now, so a quick back-and-forth
  // reverses smoothly instead of jumping.
  function current(fallback: string) {
    const el = cat.current;
    if (!el || !anim.current) return fallback;
    const now = getComputedStyle(el).clipPath;
    anim.current.cancel();
    anim.current = null;
    return /circle\(0(px|%)?\s/.test(now) ? fallback : now;
  }

  function show(p: Point) {
    setOn(true);
    const el = cat.current;
    if (!el || reducedMotion()) return;
    const from = current(circle(0, p));
    anim.current = el.animate({ clipPath: [from, circle(p.r, p)] }, { ...SPREAD, fill: "forwards" });
  }

  function hide(p: Point) {
    setOn(false);
    const el = cat.current;
    if (!el || reducedMotion()) return;
    const from = current(circle(0, p));
    const a = el.animate({ clipPath: [from, circle(0, p)] }, { ...SHRINK, fill: "forwards" });
    anim.current = a;
    a.onfinish = () => {
      if (anim.current === a) nextCat();
    };
  }

  // With reduced motion the cat just fades, so line up the next one after that.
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
          src="/profile.png"
          alt="Prince Kukreja"
          className="pp-me"
          unoptimized
          width={160}
          height={160}
          priority
        />
        <span ref={cat} className="pp-cat" aria-hidden="true" onTransitionEnd={onTransitionEnd}>
          <Image src={src} alt="" unoptimized width={160} height={160} />
        </span>
      </span>
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  );
}
