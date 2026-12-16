"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { emSpacing, prettyFamily, shorthand, sizeAndLeading, toHex } from "app/lib/inspect";

/**
 * Inspect mode: point at anything and see its real size, spacing, type and
 * colours, read live from the page's own CSS. It's the handoff between design
 * and code, on the page itself.
 *
 * While it's on, the page underneath is frozen: clicks, drags and links do
 * nothing, so you can't trigger something by accident. Mouse and touch point at
 * things (a click or tap pins one), and Tab walks through the page for
 * keyboard users. Escape leaves.
 */

type Sides = { t: number; r: number; b: number; l: number };
type Rect = { x: number; y: number; w: number; h: number };
type Reading = {
  rect: Rect;
  margin: Sides;
  border: Sides;
  padding: Sides;
  label: string;
  text: null | { family: string; weight: string; size: string; spacing: string | null; color: string | null };
  fill: string | null;
};

const n = (v: string) => parseFloat(v) || 0;
const sides = (cs: CSSStyleDeclaration, p: "margin" | "padding"): Sides => ({
  t: n(cs[`${p}Top`]),
  r: n(cs[`${p}Right`]),
  b: n(cs[`${p}Bottom`]),
  l: n(cs[`${p}Left`]),
});

function read(el: Element): Reading {
  const r = el.getBoundingClientRect();
  const cs = getComputedStyle(el);
  const ownText = Array.from(el.childNodes).some((c) => c.nodeType === 3 && (c.textContent ?? "").trim() !== "");
  let fill: string | null = null;
  for (let e: Element | null = el; e && !fill; e = e.parentElement) fill = toHex(getComputedStyle(e).backgroundColor);
  return {
    rect: { x: r.left, y: r.top, w: r.width, h: r.height },
    margin: sides(cs, "margin"),
    border: { t: n(cs.borderTopWidth), r: n(cs.borderRightWidth), b: n(cs.borderBottomWidth), l: n(cs.borderLeftWidth) },
    padding: sides(cs, "padding"),
    label: el.tagName.toLowerCase() + (el.id ? `#${el.id}` : ""),
    text: ownText
      ? {
          family: prettyFamily(cs.fontFamily),
          weight: cs.fontWeight,
          size: sizeAndLeading(cs.fontSize, cs.lineHeight),
          spacing: emSpacing(cs.letterSpacing, n(cs.fontSize)),
          color: toHex(cs.color),
        }
      : null,
    fill,
  };
}

/** The same spec as a sentence, read out when someone tabs to something. */
function sentence(rd: Reading): string {
  const parts = [`${rd.label}, ${whole(rd.rect.w)} by ${whole(rd.rect.h)} pixels.`];
  if (rd.text) {
    parts.push(`${rd.text.family}, weight ${rd.text.weight}, ${rd.text.size} pixels${rd.text.spacing ? `, letter spacing ${rd.text.spacing}` : ""}.`);
    if (rd.text.color) parts.push(`Text colour ${rd.text.color}.`);
  }
  if (rd.fill) parts.push(`Background ${rd.fill}.`);
  const m = shorthand(rd.margin.t, rd.margin.r, rd.margin.b, rd.margin.l);
  const pd = shorthand(rd.padding.t, rd.padding.r, rd.padding.b, rd.padding.l);
  if (m) parts.push(`Margin ${m}.`);
  if (pd) parts.push(`Padding ${pd}.`);
  return parts.join(" ");
}

const grow = (r: Rect, s: Sides): Rect => ({ x: r.x - s.l, y: r.y - s.t, w: r.w + s.l + s.r, h: r.h + s.t + s.b });
const shrink = (r: Rect, s: Sides): Rect => ({
  x: r.x + s.l,
  y: r.y + s.t,
  w: Math.max(0, r.w - s.l - s.r),
  h: Math.max(0, r.h - s.t - s.b),
});
const box = (r: Rect) => `M${r.x} ${r.y}h${r.w}v${r.h}h${-r.w}z`;
const zero: Sides = { t: 0, r: 0, b: 0, l: 0 };
const atLeastZero = (s: Sides): Sides => ({ t: Math.max(0, s.t), r: Math.max(0, s.r), b: Math.max(0, s.b), l: Math.max(0, s.l) });
const whole = (v: number) => Math.round(v * 10) / 10;

function Swatch({ hex }: { hex: string }) {
  return (
    <i
      aria-hidden="true"
      className="mr-1 inline-block h-2.5 w-2.5 rounded-[2px] border border-white/40 align-[-1px] dark:border-black/30"
      style={{ background: hex }}
    />
  );
}

export function InspectOverlay({ onExit }: { onExit: () => void }) {
  const [info, setInfo] = useState<Reading | null>(null);
  const [pinned, setPinned] = useState(false);
  const [say, setSay] = useState("");
  const target = useRef<Element | null>(null);
  const pin = useRef(false);
  const frame = useRef(0);

  useEffect(() => {
    const isUi = (t: EventTarget | null) => t instanceof Element && !!t.closest("[data-inspect-ui]");
    const refresh = () => {
      cancelAnimationFrame(frame.current);
      frame.current = requestAnimationFrame(() => {
        const el = target.current;
        setInfo(el && el.isConnected ? read(el) : null);
      });
    };
    const aim = (el: Element | null) => {
      target.current = el;
      refresh();
    };

    // What's under the pointer, looking through decorations marked data-inspect-skip
    // (the headline's selection box covers the text, and the text is what you want).
    const pick = (x: number, y: number) =>
      document.elementsFromPoint(x, y).find((el) => !isUi(el) && !el.hasAttribute("data-inspect-skip")) ?? null;

    const onMove = (e: PointerEvent) => {
      if (pin.current || e.pointerType === "touch") return;
      const el = pick(e.clientX, e.clientY);
      if (el) aim(el);
    };
    // A press pins what's under it; pressing the pinned thing again lets go.
    // Stopping it here keeps the page's own handlers (the draggable handle, tabs) from seeing it.
    const onDown = (e: PointerEvent) => {
      if (isUi(e.target)) return;
      e.stopPropagation();
      const el = pick(e.clientX, e.clientY);
      if (!el) return;
      if (pin.current && el === target.current) {
        pin.current = false;
        setPinned(false);
      } else {
        aim(el);
        pin.current = true;
        setPinned(true);
      }
    };
    const onClick = (e: MouseEvent) => {
      if (isUi(e.target)) return;
      e.preventDefault();
      e.stopPropagation();
    };
    const onFocus = (e: FocusEvent) => {
      if (isUi(e.target) || pin.current) return;
      if (e.target instanceof Element) {
        aim(e.target);
        setSay(sentence(read(e.target)));
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onExit();
      }
    };

    document.addEventListener("pointermove", onMove, true);
    document.addEventListener("pointerdown", onDown, true);
    document.addEventListener("click", onClick, true);
    document.addEventListener("focusin", onFocus, true);
    document.addEventListener("keydown", onKey, true);
    window.addEventListener("scroll", refresh, true);
    window.addEventListener("resize", refresh);
    return () => {
      cancelAnimationFrame(frame.current);
      document.removeEventListener("pointermove", onMove, true);
      document.removeEventListener("pointerdown", onDown, true);
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("focusin", onFocus, true);
      document.removeEventListener("keydown", onKey, true);
      window.removeEventListener("scroll", refresh, true);
      window.removeEventListener("resize", refresh);
    };
  }, [onExit]);

  const r = info?.rect;
  const margin = info ? atLeastZero(info.margin) : zero;
  const padBox = info && r ? shrink(r, info.border) : null;
  const content = info && padBox ? shrink(padBox, info.padding) : null;

  // The size tag sits under the thing, or above it if there's no room below.
  let tagTop = 0;
  let tagLeft = 0;
  if (r) {
    const below = r.y + r.h + margin.b + 8;
    tagTop = below > window.innerHeight - 40 ? Math.max(8, r.y - margin.t - 28) : below;
    tagLeft = Math.min(Math.max(8, r.x), Math.max(8, window.innerWidth - 120));
  }

  const spacing = info ? [["margin", shorthand(info.margin.t, info.margin.r, info.margin.b, info.margin.l)], ["padding", shorthand(info.padding.t, info.padding.r, info.padding.b, info.padding.l)]] : [];

  // Portalled to <body>: the toggle sits inside the animated hero, and a transformed ancestor
  // would turn "fixed" into "fixed to the hero", drawing every box in the wrong place.
  return createPortal(
    <>
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[90]">
      {info && r && padBox && content && (
        <>
          <svg className="absolute inset-0 h-full w-full">
            <path d={box(grow(r, margin)) + box(r)} fill="rgba(246,178,107,0.4)" fillRule="evenodd" />
            <path d={box(padBox) + box(content)} fill="rgba(120,190,120,0.42)" fillRule="evenodd" />
            <path d={box(content)} fill="rgba(71,163,243,0.3)" />
            <rect x={r.x} y={r.y} width={r.w} height={r.h} fill="none" stroke="#47a3f3" strokeWidth={pinned ? 2 : 1.25} />
          </svg>
          <span
            className="absolute whitespace-nowrap rounded bg-neutral-900 px-1.5 py-1 font-mono text-[11px] font-medium leading-none text-white dark:bg-white dark:text-neutral-900"
            style={{ top: tagTop, left: tagLeft }}
          >
            {whole(r.w)} × {whole(r.h)}
          </span>
        </>
      )}

      {/* The spec, like the side panel in a design tool's dev mode. */}
      <div className="absolute bottom-3 left-3 right-3 rounded-lg bg-neutral-900/95 p-3 font-mono text-[11px] leading-[1.55] text-white shadow-lg sm:right-auto sm:w-[290px] dark:bg-white/95 dark:text-neutral-900">
        {info && r ? (
          <>
            <div className="flex justify-between gap-3">
              <span className="font-semibold">&lt;{info.label}&gt;</span>
              <span className="opacity-70">{pinned ? "pinned, press to release" : `${whole(r.w)} × ${whole(r.h)}`}</span>
            </div>
            {info.text && (
              <div>
                <span className="opacity-60">type </span>
                {info.text.family} {info.text.weight} · {info.text.size}
                {info.text.spacing ? ` · ${info.text.spacing}` : ""}
              </div>
            )}
            {(info.text?.color || info.fill) && (
              <div>
                <span className="opacity-60">colour </span>
                {info.text?.color && (
                  <>
                    <Swatch hex={info.text.color.split(" ")[0]} />
                    {info.text.color}
                    {info.fill ? "  " : ""}
                  </>
                )}
                {info.fill && (
                  <>
                    <span className="opacity-60">{info.text?.color ? "on " : "fill "}</span>
                    <Swatch hex={info.fill.split(" ")[0]} />
                    {info.fill}
                  </>
                )}
              </div>
            )}
            {spacing.map(([k, v]) => v && (
              <div key={k}>
                <span className="opacity-60">{k} </span>
                {v}
              </div>
            ))}
          </>
        ) : (
          <div>Point at anything, or press Tab. Esc to leave.</div>
        )}
      </div>
    </div>
    {/* What tabbing to something sounds like: the drawing above is for eyes only. */}
    <div className="sr-only" role="status">
      {say}
    </div>
    </>,
    document.body,
  );
}
