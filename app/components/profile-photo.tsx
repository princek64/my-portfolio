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
// The head moves in earlier and takes a little longer, so it stays small enough to read as a cat.
const HEAD_SPREAD = { duration: 1000, easing: "cubic-bezier(0.33, 0, 0.2, 1)" };

type Point = { x: number; y: number; r: number };
const CENTRE: Point = { x: 50, y: 50, r: 52 };

// The reveal grows as a cat's head (the mask in global.css), not a plain circle.
// HEAD says where the middle of its face sits, and how far that face reaches
// from the middle to its nearest edge, as fractions of the shape's size. That
// is enough to put the face exactly on the pointer and size it to cover the photo.
const HEAD = { x: 0.5, y: 0.63, cover: 0.345 };

type Frame = { size: number; x: number; y: number };

// A head of this size, with the middle of its face on the point (in % of the photo).
function headAt(size: number, p: Point, w: number, h: number): Frame {
  return { size, x: (p.x / 100) * w - size * HEAD.x, y: (p.y / 100) * h - size * HEAD.y };
}

const maskFrame = ({ size, x, y }: Frame) => ({
  maskSize: `${size}px ${size}px`,
  maskPosition: `${x}px ${y}px`,
  webkitMaskSize: `${size}px ${size}px`,
  webkitMaskPosition: `${x}px ${y}px`,
});

function canMask() {
  return typeof CSS !== "undefined" && (CSS.supports("mask-size", "0px 0px") || CSS.supports("-webkit-mask-size", "0px 0px"));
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
  const [shape, setShape] = useState<"circle" | "cat">("circle");

  // Shuffle once in the browser, and fetch the first cat so it's ready.
  useEffect(() => {
    const o = shuffled(CATS.length);
    setOrder(o);
    preload(CATS[o[0]]);
  }, []);

  // A browser that can't mask just keeps the plain circle.
  useEffect(() => {
    if (canMask()) setShape("cat");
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

  // The same, for the head: where it is right now (size and position in px).
  function currentHead(fallback: Frame): Frame {
    const el = cat.current;
    if (!el || !anim.current) return fallback;
    const cs = getComputedStyle(el);
    const size = parseFloat(cs.getPropertyValue("mask-size") || cs.getPropertyValue("-webkit-mask-size"));
    const [x, y] = (cs.getPropertyValue("mask-position") || cs.getPropertyValue("-webkit-mask-position")).split(" ").map(parseFloat);
    anim.current.cancel();
    anim.current = null;
    return size > 0.5 && Number.isFinite(x) && Number.isFinite(y) ? { size, x, y } : fallback;
  }

  function show(p: Point) {
    setOn(true);
    const el = cat.current;
    if (!el || reducedMotion()) return;
    if (shape === "cat") {
      const { width: w, height: h } = el.getBoundingClientRect();
      const from = currentHead(headAt(0, p, w, h));
      // It grows from the entry point and settles on the middle of the photo, at the
      // size where its face just covers the round photo. Moving in as it grows keeps
      // it small enough to read as a cat's head for most of the way.
      const to = headAt(((CENTRE.r / 100) * w) / HEAD.cover, CENTRE, w, h);
      anim.current = el.animate([maskFrame(from), maskFrame(to)], { ...HEAD_SPREAD, fill: "forwards" });
      return;
    }
    const from = current(circle(0, p));
    anim.current = el.animate({ clipPath: [from, circle(p.r, p)] }, { ...SPREAD, fill: "forwards" });
  }

  function hide(p: Point) {
    setOn(false);
    const el = cat.current;
    if (!el || reducedMotion()) return;
    let a: Animation;
    if (shape === "cat") {
      const { width: w, height: h } = el.getBoundingClientRect();
      const from = currentHead(headAt(0, p, w, h));
      a = el.animate([maskFrame(from), maskFrame(headAt(0, p, w, h))], { ...SHRINK, fill: "forwards" });
    } else {
      const from = current(circle(0, p));
      a = el.animate({ clipPath: [from, circle(0, p)] }, { ...SHRINK, fill: "forwards" });
    }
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
        data-shape={shape}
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
        {/* The wrapper carries the light outline, so it follows the head's shape. */}
        <span className="pp-catwrap">
          <span ref={cat} className="pp-cat" aria-hidden="true" onTransitionEnd={onTransitionEnd}>
            <Image src={src} alt="" unoptimized width={160} height={160} />
          </span>
        </span>
      </span>
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  );
}
