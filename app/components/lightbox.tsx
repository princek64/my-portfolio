"use client";

import { getImageProps } from "next/image";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { createPortal, flushSync } from "react-dom";
import { ArrowUpRight } from "./pill-link";
import {
  DRAG_START,
  dragLook,
  fitPhoto,
  shouldClose,
  shouldTurn,
  sideDrag,
  tilePose,
} from "app/lib/lightbox-math";
import type { Box, Rect, Size } from "app/lib/lightbox-math";

export type LightboxPhoto = {
  src: string;
  alt: string;
  /** Where the photo lives on another site. Shown as a link under the photo. */
  href?: string;
  /** Natural size, when known. Otherwise it is read from the grid tile once that has loaded. */
  width?: number;
  height?: number;
};

type Props = {
  photos: LightboxPhoto[];
  start: number;
  linkLabel?: string;
  /** The grid tile of a photo, so the viewer can grow out of it and fly back into it. */
  getTile: (index: number) => HTMLElement | null;
  /** Called once the viewer has finished closing. The parent then unmounts it. */
  onClose: (lastIndex: number) => void;
};

// Must also be listed in `images.qualities` in next.config.js (tests/photo-quality.test.mjs checks it).
const LIGHTBOX_QUALITY = 90;
const GAP = 16; // space between neighbouring photos while swiping
const RADIUS = 8; // the grid tile's corner radius (rounded-lg)

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const ms = (n: number) => (reduced() ? 0 : n);
const rectOf = (el: Element): Rect => {
  const r = el.getBoundingClientRect();
  return { left: r.left, top: r.top, width: r.width, height: r.height };
};

function measure(root: HTMLElement | null, probe: HTMLElement | null, withLink: boolean): Box {
  const cs = probe ? getComputedStyle(probe) : null;
  return {
    width: root?.clientWidth || window.innerWidth,
    height: root?.clientHeight || window.innerHeight,
    top: 56 + (cs ? parseFloat(cs.paddingTop) || 0 : 0),
    bottom: (withLink ? 100 : 76) + (cs ? parseFloat(cs.paddingBottom) || 0 : 0),
    sideGap: window.matchMedia("(hover: hover)").matches ? 80 : 0,
  };
}

/**
 * Full-screen photo viewer. Tap a photo in the grid and it grows out of its tile. Drag it up or down
 * to close, sideways to move between photos. Arrow keys and Esc work on a computer.
 *
 * It lives in a portal on <body>: the page content fades in with a transform, and a transformed
 * ancestor would make `position: fixed` stop meaning "the whole screen".
 */
export function Lightbox({ photos, start, linkLabel = "View original", getTile, onClose }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const bgRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const chromeRef = useRef<HTMLDivElement>(null);
  const probeRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const prevRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);

  const withLink = photos.some((p) => p.href);
  const [idx, setIdx] = useState(start);
  const [box, setBox] = useState<Box>(() => measure(null, null, withLink));
  const [, bump] = useState(0);
  const natural = useRef<Record<number, Size>>({});
  const live = useRef({ idx: start, closing: false, busy: false, box });
  live.current.box = box;
  const timers = useRef<number[]>([]);
  const later = (fn: () => void, delay: number) => {
    timers.current.push(window.setTimeout(fn, delay));
  };

  /** The size of a photo: given, or measured on a loaded copy, or a square until one has loaded. */
  const dimOf = (i: number): Size & { known: boolean } => {
    const p = photos[i];
    if (p?.width && p?.height) return { w: p.width, h: p.height, known: true };
    const n = natural.current[i];
    if (n) return { ...n, known: true };
    const im = getTile(i)?.querySelector("img");
    if (im && im.naturalWidth > 0) return { w: im.naturalWidth, h: im.naturalHeight, known: true };
    return { w: 1, h: 1, known: false };
  };
  const curEl = () =>
    trackRef.current?.querySelector<HTMLElement>(`.pl-img[data-i="${live.current.idx}"]`) ?? null;
  const hideTile = (i: number) =>
    photos.forEach((_, k) => {
      const t = getTile(k);
      if (t) t.style.visibility = k === i ? "hidden" : "";
    });
  const setChrome = (v: number, animate = false) => {
    const c = chromeRef.current;
    if (!c) return;
    c.style.transition = animate ? `opacity ${ms(220)}ms ease` : "none";
    c.style.opacity = String(v);
  };
  const setBackdrop = (v: number, time = 0) => {
    const b = bgRef.current;
    if (!b) return;
    b.style.transition = time ? `opacity ${ms(time)}ms ease` : "none";
    b.style.opacity = String(v);
  };

  /* ───── open ───── */
  useLayoutEffect(() => {
    const root = rootRef.current!;
    // Everything behind the viewer stops taking taps, focus and screen reader attention.
    const inerted: Element[] = [];
    for (const el of Array.from(document.body.children)) {
      if (el !== root && !el.hasAttribute("inert")) {
        el.setAttribute("inert", "");
        inerted.push(el);
      }
    }
    const b = measure(root, probeRef.current, withLink);
    live.current.box = b;
    setBox(b);

    hideTile(start);
    const el = curEl()!;
    const f = fitPhoto(dimOf(start), b);
    const tile = getTile(start);
    const grow = !reduced() && !!tile;
    setBackdrop(0);
    setChrome(0);
    el.style.transition = "none";
    if (grow) {
      const t = tilePose(rectOf(tile!), f, RADIUS);
      el.style.transform = `translate3d(${t.dx}px, ${t.dy}px, 0) scale(${t.scale})`;
      el.style.clipPath = `inset(${t.insetY}px ${t.insetX}px round ${t.radius}px)`;
    } else {
      el.style.opacity = "0";
      el.style.transform = reduced() ? "none" : "scale(0.96)";
    }
    void root.offsetWidth; // start from that pose, then animate to the open one
    setBackdrop(1, 300);
    el.style.transition = `transform ${ms(grow ? 380 : 300)}ms var(--pl-ease), clip-path ${ms(380)}ms var(--pl-ease), opacity ${ms(260)}ms ease`;
    el.style.transform = "none";
    el.style.clipPath = grow ? "inset(0px round 0px)" : "none";
    el.style.opacity = "1";
    later(() => setChrome(1, true), grow ? ms(180) : 0);
    later(() => {
      el.style.clipPath = "none";
      el.style.transition = "none";
    }, ms(400) + 20);
    closeRef.current?.focus({ preventScroll: true });

    return () => {
      inerted.forEach((n) => n.removeAttribute("inert"));
      photos.forEach((_, k) => {
        const t = getTile(k);
        if (t) t.style.visibility = "";
      });
      timers.current.forEach((id) => clearTimeout(id));
      timers.current = [];
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ───── close, turn, drag, keys ───── */
  useEffect(() => {
    const root = rootRef.current!;
    const s = live.current;

    const close = () => {
      if (s.closing) return;
      s.closing = true;
      const i = s.idx;
      const el = curEl();
      const tile = getTile(i);
      const inView = (r: Rect) =>
        r.top + r.height > 0 && r.top < innerHeight && r.left + r.width > 0 && r.left < innerWidth;
      const grow = !reduced() && !!tile && !!el && inView(rectOf(tile));
      hideTile(i);
      setChrome(0, true);
      setBackdrop(0, 300);
      if (grow && el) {
        const t = tilePose(rectOf(tile!), fitPhoto(dimOf(i), s.box), RADIUS);
        el.style.clipPath = "inset(0px round 0px)";
        void root.offsetWidth;
        el.style.transition = `transform ${ms(340)}ms var(--pl-ease), clip-path ${ms(340)}ms var(--pl-ease)`;
        el.style.transform = `translate3d(${t.dx}px, ${t.dy}px, 0) scale(${t.scale})`;
        el.style.clipPath = `inset(${t.insetY}px ${t.insetX}px round ${t.radius}px)`;
      } else if (el) {
        el.style.transition = `opacity ${ms(240)}ms ease, transform ${ms(240)}ms ease`;
        el.style.opacity = "0";
      }
      later(() => onClose(i), ms(340) + 40);
    };

    const turn = (dir: 1 | -1) => {
      const j = s.idx + dir;
      if (s.busy || s.closing || j < 0 || j >= photos.length) return;
      s.busy = true;
      const track = trackRef.current!;
      track.style.transition = `transform ${ms(300)}ms var(--pl-ease)`;
      track.style.transform = `translate3d(${-dir * (s.box.width + GAP)}px, 0, 0)`;
      later(() => {
        // Neighbouring photos keep their elements, so nothing reloads or flashes at the hand-over.
        flushSync(() => setIdx(j));
        s.idx = j;
        track.style.transition = "none";
        track.style.transform = "";
        hideTile(j);
        getTile(j)?.scrollIntoView({ block: "nearest" });
        s.busy = false;
      }, ms(300) + 10);
    };

    type Drag = {
      id: number;
      onPhoto: boolean;
      x: number;
      y: number;
      t: number;
      axis: "x" | "y" | null;
      dx: number;
      dy: number;
      trail: { t: number; x: number; y: number }[];
    };
    let drag: Drag | null = null;
    const speed = (d: Drag, axis: "x" | "y") => {
      const a = d.trail[0];
      const b = d.trail[d.trail.length - 1];
      return (b[axis] - a[axis]) / Math.max(1, b.t - a.t); // px per ms
    };

    const down = (e: PointerEvent) => {
      if (s.busy || s.closing || (e.target as Element).closest("button, a")) return;
      const now = performance.now();
      drag = {
        id: e.pointerId,
        onPhoto: !!(e.target as Element).closest(".pl-img"),
        x: e.clientX,
        y: e.clientY,
        t: now,
        axis: null,
        dx: 0,
        dy: 0,
        trail: [{ t: now, x: e.clientX, y: e.clientY }],
      };
      root.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      drag.dx = e.clientX - drag.x;
      drag.dy = e.clientY - drag.y;
      drag.trail.push({ t: performance.now(), x: e.clientX, y: e.clientY });
      if (drag.trail.length > 8) drag.trail.shift();
      if (!drag.axis) {
        if (Math.hypot(drag.dx, drag.dy) < DRAG_START) return;
        drag.axis = Math.abs(drag.dy) > Math.abs(drag.dx) ? "y" : "x";
        const el = curEl();
        if (el) el.style.transition = "none";
        trackRef.current!.style.transition = "none";
      }
      if (drag.axis === "y") {
        const look = dragLook(drag.dy);
        const el = curEl();
        if (el) el.style.transform = `translate3d(0, ${drag.dy}px, 0) scale(${look.scale})`;
        setBackdrop(look.backdrop);
        setChrome(look.chrome);
      } else {
        const atEdge = (drag.dx > 0 && s.idx === 0) || (drag.dx < 0 && s.idx === photos.length - 1);
        trackRef.current!.style.transform = `translate3d(${sideDrag(drag.dx, atEdge)}px, 0, 0)`;
      }
    };
    const up = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      const d = drag;
      drag = null;
      if (!d.axis) {
        // a tap on the dark area closes; a tap on the photo does nothing
        if (performance.now() - d.t < 300 && !d.onPhoto) close();
        return;
      }
      if (d.axis === "y") {
        if (shouldClose(d.dy, speed(d, "y"))) close();
        else {
          const el = curEl();
          if (el) {
            el.style.transition = `transform ${ms(320)}ms var(--pl-ease)`;
            el.style.transform = "none";
          }
          setBackdrop(1, 260);
          setChrome(1, true);
        }
      } else {
        const dir = d.dx < 0 ? 1 : -1;
        if (shouldTurn(d.dx, speed(d, "x"), s.box.width) && photos[s.idx + dir]) turn(dir);
        else {
          const track = trackRef.current!;
          track.style.transition = `transform ${ms(320)}ms var(--pl-ease)`;
          track.style.transform = "none";
        }
      }
    };
    const wheel = (e: WheelEvent) => e.preventDefault();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
      } else if (e.key === "ArrowLeft") turn(-1);
      else if (e.key === "ArrowRight") turn(1);
      else if (e.key === "Tab") {
        const stops = [
          closeRef.current,
          prevRef.current,
          nextRef.current,
          ...Array.from(root.querySelectorAll<HTMLElement>(".pl-link")),
        ].filter((b): b is HTMLElement => !!b && !b.hidden && getComputedStyle(b).display !== "none");
        if (!stops.length) return;
        e.preventDefault();
        const at = stops.indexOf(document.activeElement as HTMLElement);
        stops[(at + (e.shiftKey ? -1 : 1) + stops.length) % stops.length].focus();
      }
    };
    const resize = () => setBox(measure(root, probeRef.current, withLink));

    root.addEventListener("pointerdown", down);
    root.addEventListener("pointermove", move);
    root.addEventListener("pointerup", up);
    root.addEventListener("pointercancel", up);
    root.addEventListener("wheel", wheel, { passive: false });
    document.addEventListener("keydown", key);
    window.addEventListener("resize", resize);
    closeRef.current!.onclick = close;
    prevRef.current!.onclick = () => turn(-1);
    nextRef.current!.onclick = () => turn(1);
    return () => {
      root.removeEventListener("pointerdown", down);
      root.removeEventListener("pointermove", move);
      root.removeEventListener("pointerup", up);
      root.removeEventListener("pointercancel", up);
      root.removeEventListener("wheel", wheel);
      document.removeEventListener("keydown", key);
      window.removeEventListener("resize", resize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const shown = [idx - 1, idx, idx + 1].filter((i) => i >= 0 && i < photos.length);
  const photo = photos[idx];

  return createPortal(
    <div ref={rootRef} className="pl" role="dialog" aria-modal="true" aria-label="Photo viewer">
      <div ref={bgRef} className="pl-bg" />
      <div ref={trackRef} className="pl-track">
        {shown.map((i) => {
          const p = photos[i];
          const d = dimOf(i);
          const f = fitPhoto(d, box);
          const { props } = getImageProps({
            src: p.src,
            alt: i === idx ? p.alt : "",
            width: d.w,
            height: d.h,
            sizes: "100vw",
            quality: LIGHTBOX_QUALITY,
            loading: "eager",
          });
          // The grid tile's small copy is already on screen, so it stands in until the sharp one arrives.
          const tileImg = getTile(i)?.querySelector("img");
          const stand = tileImg?.currentSrc || tileImg?.src;
          return (
            <div
              key={i}
              className="pl-slide"
              style={{ "--pos": i - idx } as CSSProperties}
              aria-hidden={i !== idx}
            >
              <div
                className="pl-img"
                data-i={i}
                style={{ left: f.left, top: f.top, width: f.width, height: f.height }}
              >
                {stand && <img className="pl-ph" src={stand} alt="" draggable={false} />}
                <img
                  {...props}
                  className="pl-hi"
                  draggable={false}
                  onLoad={(e) => {
                    if (!dimOf(i).known) {
                      natural.current[i] = { w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight };
                      bump((n) => n + 1);
                    }
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div ref={chromeRef} className="pl-chrome">
        <div className="pl-top">
          <span className="pl-count" aria-live="polite">
            {idx + 1} / {photos.length}
          </span>
          <button ref={closeRef} className="pl-btn" type="button" aria-label="Close photo viewer">
            <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              <path d="M4 4l10 10M14 4L4 14" />
            </svg>
          </button>
        </div>
        <button ref={prevRef} className="pl-btn pl-nav pl-prev" type="button" aria-label="Previous photo" hidden={idx === 0}>
          <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M11 3.5L5.5 9l5.5 5.5" />
          </svg>
        </button>
        <button ref={nextRef} className="pl-btn pl-nav pl-next" type="button" aria-label="Next photo" hidden={idx === photos.length - 1}>
          <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M7 3.5L12.5 9 7 14.5" />
          </svg>
        </button>
        <div className="pl-bottom">
          {photo.alt && <p className="pl-cap">{photo.alt}</p>}
          {photo.href && (
            <a className="pl-link" href={photo.href} target="_blank" rel="noopener noreferrer">
              {linkLabel} <ArrowUpRight className="inline-block align-[-2px]" />
            </a>
          )}
        </div>
      </div>
      <div ref={probeRef} className="pl-probe" aria-hidden="true" />
    </div>,
    document.body,
  );
}
