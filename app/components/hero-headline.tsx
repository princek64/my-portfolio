"use client";

import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { Icon } from "./case-tabs";

// The hero headline with a Design / Code switch, the same switch the case studies use.
// Both views sit in one grid cell, so the page never jumps when it flips.
//
// Design view: on load the headline is "drawn" like a layer in a design tool (a box is dragged
// out, handles appear, the text lands). Code view: the function is typed out.
// Both replay each time you switch to them. With reduced motion everything shows at once.

const VIEWS = [
  { label: "Design", icon: "design" },
  { label: "Code", icon: "code" },
] as const;

const FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 dark:focus-visible:outline-white";

type Part = { t: string; c?: "kw" | "ty" };
type Line = { indent?: boolean; parts: Part[] };

const CODE: Line[] = [
  {
    parts: [
      { t: "export const", c: "kw" },
      { t: " Hero = () => (" },
    ],
  },
  {
    indent: true,
    parts: [
      { t: "<h1>", c: "ty" },
      { t: "I design it. I build it." },
      { t: "</h1>", c: "ty" },
    ],
  },
  { parts: [{ t: ");" }] },
];

const TOTAL = CODE.reduce((n, l) => n + l.parts.reduce((m, p) => m + p.t.length, 0), 0);
const LINE_ENDS = (() => {
  const ends = new Set<number>();
  let n = 0;
  for (const l of CODE) {
    n += l.parts.reduce((m, p) => m + p.t.length, 0);
    ends.add(n);
  }
  return ends;
})();

const PART_CLASS = {
  kw: "text-neutral-400 dark:text-neutral-500",
  ty: "text-neutral-500 dark:text-neutral-400",
} as const;

function Cursor({ blink }: { blink: boolean }) {
  // Zero width, so it never moves the text that comes after it.
  return (
    <span className="relative inline-block h-[1em] w-0 align-baseline">
      <span
        className={`absolute left-[0.05em] top-[0.12em] block h-[1em] w-[0.5em] bg-neutral-900 dark:bg-white ${
          blink ? "motion-safe:animate-pulse" : ""
        }`}
      />
    </span>
  );
}

function TypedCode({ count }: { count: number }) {
  let offset = 0;
  let cursorDone = false;
  return (
    <>
      {CODE.map((line, li) => (
        <span key={li} className={`block ${line.indent ? "pl-[2ch]" : ""}`}>
          {line.parts.map((part, pi) => {
            const typed = Math.max(0, Math.min(part.t.length, count - offset));
            const rest = part.t.slice(typed);
            const here = !cursorDone && count < offset + part.t.length;
            const atEnd = !cursorDone && count >= TOTAL && li === CODE.length - 1 && pi === line.parts.length - 1;
            if (here || atEnd) cursorDone = true;
            offset += part.t.length;
            return (
              <span key={pi}>
                <span className={part.c ? PART_CLASS[part.c] : undefined}>{part.t.slice(0, typed)}</span>
                {(here || atEnd) && <Cursor blink={count >= TOTAL} />}
                {rest && <span className="invisible">{rest}</span>}
              </span>
            );
          })}
        </span>
      ))}
    </>
  );
}

export function HeroHeadline() {
  const [active, setActive] = useState(0);
  const [plays, setPlays] = useState([0, 0]);
  const [count, setCount] = useState(TOTAL);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const trackRef = useRef<HTMLDivElement>(null);
  const [thumb, setThumb] = useState<{ x: number; w: number } | null>(null);

  // The thumb slides under the active tab. Measured, because the two tabs have different widths.
  useEffect(() => {
    const measure = () => {
      const el = refs.current[active];
      if (el) setThumb({ x: el.offsetLeft, w: el.offsetWidth });
    };
    measure();
    const track = trackRef.current;
    if (!track || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(track);
    return () => ro.disconnect();
  }, [active]);

  function show(i: number) {
    if (i === active) return;
    setActive(i);
    setPlays((p) => p.map((n, k) => (k === i ? n + 1 : n)));
  }

  function onKey(e: KeyboardEvent, i: number) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const next = (i + (e.key === "ArrowRight" ? 1 : -1) + VIEWS.length) % VIEWS.length;
    show(next);
    refs.current[next]?.focus();
  }

  // Type the function out each time the Code view is shown.
  useEffect(() => {
    if (active !== 1) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setCount(TOTAL);
      return;
    }
    let n = 0;
    let timer: ReturnType<typeof setTimeout>;
    setCount(0);
    const step = () => {
      n += 1;
      setCount(n);
      if (n >= TOTAL) return;
      const pause = LINE_ENDS.has(n) ? 140 : 0;
      timer = setTimeout(step, pause + 14 + Math.random() * 22);
    };
    timer = setTimeout(step, 320);
    return () => clearTimeout(timer);
  }, [active, plays[1]]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="mb-5">
      <div className="mb-4 flex justify-end sm:justify-start">
      <div
        ref={trackRef}
        role="tablist"
        aria-label="Headline view"
        className="relative inline-flex shrink-0 gap-1 rounded-xl bg-neutral-100 p-1 dark:bg-neutral-800"
      >
        <span
          aria-hidden="true"
          className="hd-thumb absolute bottom-1 left-0 top-1 rounded-lg border border-neutral-200 bg-white shadow-sm dark:border-neutral-500 dark:bg-neutral-600"
          style={{
            width: thumb?.w ?? 0,
            transform: `translateX(${thumb?.x ?? 0}px)`,
            opacity: thumb ? 1 : 0,
          }}
        />
        {VIEWS.map((view, i) => (
          <button
            key={view.label}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="tab"
            aria-selected={i === active}
            tabIndex={i === active ? 0 : -1}
            onClick={() => show(i)}
            onKeyDown={(e) => onKey(e, i)}
            className={`hd-tab relative z-10 inline-flex items-center gap-2 rounded-lg px-4 py-2 font-display text-sm font-semibold transition-[color,transform] duration-200 active:scale-[0.96] ${FOCUS} ${
              i === active
                ? "text-neutral-900 dark:text-white"
                : "text-neutral-600 hover:text-neutral-900 dark:text-neutral-300 dark:hover:text-white"
            }`}
          >
            <span key={i === active ? plays[i] : "idle"} className={`hd-icon inline-flex ${i === active ? `hd-icon-${view.icon}` : ""}`}>
              <Icon name={view.icon} />
            </span>
            {view.label}
          </button>
        ))}
      </div>
      </div>

      <h1 className="grid text-neutral-900 dark:text-white">
        <span className="sr-only">I design it. I build it.</span>

        {/* Design view: the headline as a layer being drawn in a design tool. */}
        <span
          aria-hidden="true"
          data-on={active === 0}
          className="hd-view col-start-1 row-start-1 pb-7 pt-1"
        >
          <span
            key={plays[0]}
            className="hd-head relative -mx-[9px] block px-2 py-1 font-display font-semibold leading-[1.02] tracking-[-0.035em] sm:inline-block"
          >
            <span className="hd-line hd-l1 block">I design it.</span>
            <span className="hd-line hd-l2 block">
              I build it.
              <span className="hd-sq ml-[0.1em] inline-block h-[0.36em] w-[0.36em] bg-neutral-900 dark:bg-white" />
            </span>

            {/* The selection box. Its bottom right corner is where the cursor drags. */}
            <span className="hd-box absolute inset-0 border border-neutral-900 dark:border-white">
              {["-left-1 -top-1", "-right-1 -top-1", "-bottom-1 -left-1", "-bottom-1 -right-1"].map((pos) => (
                <span
                  key={pos}
                  className={`hd-handle absolute h-2 w-2 border border-neutral-900 bg-white dark:border-white dark:bg-neutral-900 ${pos}`}
                />
              ))}
              <span className="hd-tag absolute left-1/2 top-full mt-2 -translate-x-1/2 whitespace-nowrap rounded bg-neutral-900 px-1.5 py-1 font-mono text-[11px] font-medium leading-none tracking-normal text-white dark:bg-white dark:text-neutral-900">
                <span className="sm:hidden">Fill</span>
                <span className="max-sm:hidden">Hug</span> × Hug
              </span>
              <span className="hd-cursor absolute left-full top-full -ml-1 -mt-1 flex items-start gap-0.5 text-neutral-900 dark:text-white">
                <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                  <path
                    d="M2 1.5l11 5-4.8 1.7L6.4 13.5z"
                    fill="currentColor"
                    className="stroke-white dark:stroke-neutral-900"
                    strokeWidth="1.2"
                    strokeLinejoin="round"
                  />
                </svg>
                <span className="mt-3 rounded-md bg-neutral-900 max-sm:hidden px-1.5 py-1 font-sans text-[11px] font-medium leading-none tracking-normal text-white dark:bg-white dark:text-neutral-900">
                  Prince
                </span>
              </span>
            </span>
          </span>
        </span>

        {/* Code view: the same two lines as a TypeScript function, typed out. */}
        <span
          aria-hidden="true"
          data-on={active === 1}
          className="hd-view hd-code col-start-1 row-start-1 pt-1 font-mono font-medium leading-[1.55] tracking-[-0.03em]"
        >
          <TypedCode count={count} />
        </span>
      </h1>
    </div>
  );
}
