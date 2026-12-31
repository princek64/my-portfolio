"use client";

import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent, ReactNode } from "react";
import { Icon } from "./case-tabs";
import { FORMS, GLAZES, LIMITS, tokensOf } from "app/lib/clay";
import { STEPS } from "app/lib/clay-raw";
import { startWheel } from "app/lib/clay-wheel";
import type { Shown } from "app/lib/clay-wheel";
import { clearView, publishView } from "app/lib/view";

// The top of the home page: a pot on a wheel, and the design tokens it makes. It starts as a block of
// clay and goes through the steps a real one does. When it's done, my cat moves in.
//
// Design view: drag the clay, or one of the three handles, and the page follows. The belly sets the
// corners, the height sets the headline, the rim sets the gaps and the glaze sets the colour.
// Code view: the pot tips onto its side and its outline is the motion curve, next to the real CSS.
// The shape and its tokens are in app/lib/clay.ts and the dragging in clay-wheel.ts. What it looks like
// is in clay-paint.ts (the pot), clay-raw.ts (the steps before it), clay-side.ts (Code view) and
// clay-cat.ts and clay-cat-gl.ts (the cat). How the cat moves is in clay-cat-life.ts.

const VIEWS = [
  { label: "Design", icon: "design" },
  { label: "Code", icon: "code" },
] as const;

const FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 dark:focus-visible:outline-white";

/** What the page looks like before anyone touches the pot. */
const START: Shown = { tokens: tokensOf(FORMS[0].pot), form: 0, glaze: 0, ready: false, step: -1 };
const MAKING = [...STEPS.map(({ say }) => say), "Glaze it"];

const WHO = ["A vase", "A moon jar", "A cylinder", "A bowl"];
const motionOf = ({ form, tokens }: Shown) => `${form < 0 ? "Yours" : WHO[form]} ${tokens.feel === "linear" ? "is linear" : tokens.feel}.`;

type Part = { t: string; c?: string };
const NOTE = "text-neutral-500 dark:text-neutral-400";
const VALUE = "font-medium text-neutral-900 dark:text-white";

const codeFor = ({ tokens, glaze }: Shown): Part[][] => {
  const row = (name: string, value: string, note: string) => [{ t: `  --${name}: ` }, { t: value, c: VALUE }, { t: ";" }, { t: ` /* ${note} */`, c: NOTE }];
  return [
    [{ t: ":root {" }],
    row("corner", `${tokens.corner}px`, "the belly"),
    row("type", `${tokens.type}px`, "the height"),
    row("gap", `${tokens.gap}px`, "the rim"),
    row("glaze", GLAZES[glaze].accent, GLAZES[glaze].name.toLowerCase()),
    row("ease", tokens.ease, "the outline"),
    [{ t: "}" }],
  ];
};
const lengthOf = (code: Part[][]) => code.reduce((n, line) => n + line.reduce((m, p) => m + p.t.length, 0), 0);

/** The CSS, typed up to `count`. The rest is there but invisible, so nothing jumps. */
function Typed({ code, count }: { code: Part[][]; count: number }) {
  let before = 0;
  return code.map((line, i) => (
    <span key={i} className="block whitespace-pre-wrap pl-[4ch] -indent-[4ch]">
      {line.map((part, k) => {
        const typed = Math.max(0, Math.min(part.t.length, count - before));
        before += part.t.length;
        return (
          <span key={k} className={part.c}>
            {part.t.slice(0, typed)}
            {typed < part.t.length && <span className="invisible">{part.t.slice(typed)}</span>}
          </span>
        );
      })}
    </span>
  ));
}

/** One handle on the clay. The arrow keys move it too. */
function Handle({ kind, label, value, word, upright, className }: { kind: keyof typeof LIMITS; label: string; value: number; word: string; upright?: boolean; className: string }) {
  const [min, max] = LIMITS[kind];
  return (
    <span
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-orientation={upright ? "vertical" : "horizontal"}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-valuetext={`${value} pixel ${word}`}
      data-grip={kind}
      className={`clay-grip ${FOCUS} ${className}`}
    />
  );
}

function Measure({ value, word, className = "" }: { value: number; word: string; className?: string }) {
  return (
    <span aria-hidden="true" className={`absolute text-xs leading-4 text-neutral-600 dark:text-neutral-400 ${className}`}>
      <b className="block font-display text-sm font-semibold leading-4 tabular-nums text-neutral-900 dark:text-white">{value}px</b> {word}
    </span>
  );
}

export function ClayHero({ status, children }: { status: ReactNode; children: ReactNode }) {
  const [view, setView] = useState(0);
  const [plays, setPlays] = useState([0, 0]);
  const [shown, setShown] = useState<Shown>(START);
  const [count, setCount] = useState(Infinity);
  const [say, setSay] = useState("");
  const [thumb, setThumb] = useState<{ x: number; w: number } | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const wheel = useRef<ReturnType<typeof startWheel> | null>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const track = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!stage.current) return;
    const w = startWheel(stage.current, setShown);
    wheel.current = w;
    return () => w.stop();
  }, []);

  // The Code view tips the pot over. Inspect reads the page differently in each view, so tell it too.
  useEffect(() => {
    wheel.current?.side(view === 1);
    publishView(view === 1 ? "code" : "design");
    return () => clearView();
  }, [view]);

  // The thumb slides under the active tab. Measured, because the two tabs have different widths.
  useEffect(() => {
    const measure = () => {
      const el = tabs.current[view];
      if (el) setThumb({ x: el.offsetLeft, w: el.offsetWidth });
    };
    measure();
    if (!track.current) return;
    const ro = new ResizeObserver(measure);
    ro.observe(track.current);
    return () => ro.disconnect();
  }, [view]);

  // Type the CSS out each time the Code view opens.
  const code = codeFor(shown);
  const total = lengthOf(code);
  useEffect(() => {
    if (view !== 1 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setCount(Infinity);
      return;
    }
    let n = 0;
    setCount(0);
    const timer = setInterval(() => {
      n += 3;
      setCount(n >= total ? Infinity : n);
      if (n >= total) clearInterval(timer);
    }, 16);
    return () => clearInterval(timer);
  }, [view]); // eslint-disable-line react-hooks/exhaustive-deps

  function show(i: number) {
    if (i === view) return;
    setView(i);
    setPlays((p) => p.map((n, k) => (k === i ? n + 1 : n)));
  }

  function onKey(e: KeyboardEvent, i: number) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const next = (i + 1) % VIEWS.length;
    show(next);
    tabs.current[next]?.focus();
  }

  const { tokens } = shown;
  return (
    <div className="clay-hero">
      <div className="clay-words">
        <div className="mb-5 flex items-center gap-1.5 text-sm font-medium text-neutral-600 dark:text-neutral-400">{status}</div>

        <div className="mb-4">
          <div ref={track} role="tablist" data-inspect-live aria-label="Headline view" className="relative inline-flex shrink-0 gap-1 rounded-xl bg-neutral-100 p-1 dark:bg-neutral-800">
            <span
              aria-hidden="true"
              className="hd-thumb absolute bottom-1 left-0 top-1 rounded-lg border border-neutral-200 bg-white shadow-sm dark:border-neutral-500 dark:bg-neutral-600"
              style={{ width: thumb?.w ?? 0, transform: `translateX(${thumb?.x ?? 0}px)`, opacity: thumb ? 1 : 0 }}
            />
            {VIEWS.map(({ label, icon }, i) => (
              <button
                key={label}
                ref={(el) => {
                  tabs.current[i] = el;
                }}
                id={`clay-tab-${icon}`}
                type="button"
                role="tab"
                aria-selected={i === view}
                aria-controls={`clay-${icon}`}
                tabIndex={i === view ? 0 : -1}
                onClick={() => show(i)}
                onKeyDown={(e) => onKey(e, i)}
                className={`relative z-10 inline-flex items-center gap-2 rounded-lg px-4 py-2 font-display text-sm font-semibold transition-[color,transform] duration-200 active:scale-[0.96] ${FOCUS} ${
                  i === view ? "text-neutral-900 dark:text-white" : "text-neutral-600 hover:text-neutral-900 dark:text-neutral-300 dark:hover:text-white"
                }`}
              >
                <span key={i === view ? plays[i] : "idle"} className={`inline-flex ${i === view ? `hd-icon-${icon}` : ""}`}>
                  <Icon name={icon} />
                </span>
                {label}
              </button>
            ))}
          </div>
        </div>

        <h1 className="sr-only">I design it. I build it.</h1>
        {/* Both views share one grid cell, so the page never jumps when it flips. */}
        <div className="grid">
          <div id="clay-design" role="tabpanel" aria-labelledby="clay-tab-design" data-on={view === 0} className="hd-view col-start-1 row-start-1">
            <p aria-hidden="true" className="clay-headline font-display font-semibold tracking-[-0.045em] text-neutral-900 dark:text-white">
              <span className="block whitespace-nowrap">I design it.</span>
              <span className="block whitespace-nowrap">
                I build it.
                <span className="clay-square" />
              </span>
            </p>
            <p className="mt-4 text-base leading-[26px] text-neutral-800 [text-wrap:balance] md:max-w-[312px] dark:text-neutral-300">
              Seven years building for the web. The pot sets the look of this site, so give it a pull.
            </p>
          </div>
          <div id="clay-code" role="tabpanel" aria-labelledby="clay-tab-code" data-on={view === 1} className="hd-view col-start-1 row-start-1 self-end">
            <code className="block font-mono text-[13px] leading-[23px] text-neutral-700 dark:text-neutral-300">
              <Typed code={code} count={count} />
            </code>
          </div>
        </div>
      </div>

      <div className="clay-side">
        <div ref={stage} className="clay-stage" data-ready={shown.ready} data-side={view === 1}>
          <canvas aria-hidden="true" />
          <canvas aria-hidden="true" className="clay-cat" />
          <p aria-hidden="true" data-on={shown.step >= 0} className="clay-step font-display text-sm font-medium text-neutral-900 dark:text-white">
            <span className="font-normal tabular-nums text-neutral-600 dark:text-neutral-400">
              {(shown.step < 0 ? MAKING.length - 1 : shown.step) + 1}/{MAKING.length}
            </span>{" "}
            {MAKING[shown.step] ?? MAKING[MAKING.length - 1]}
          </p>
          {/* The height is on the left. The rim and the belly are on the right, one above the other. */}
          <div data-line="type" data-inspect-skip className="clay-line border-l">
            <Measure value={tokens.type} word="type" className="right-2.5 top-1/2 -translate-y-1/2 text-right" />
            <i className="absolute -left-1 bottom-0 h-px w-[7px] bg-current" />
            <Handle kind="type" label="Height, sets the type" upright value={tokens.type} word="type" className="absolute -left-[5px] -top-1 cursor-ns-resize" />
          </div>
          <div data-line="gap" data-inspect-skip className="clay-line border-t">
            <Measure value={tokens.gap} word="gaps" className="-top-2 left-full pl-2" />
            <Handle kind="gap" label="Rim, sets the gaps" value={tokens.gap} word="gaps" className="absolute -left-1 -top-[5px] cursor-ew-resize" />
          </div>
          <div data-line="corner" data-inspect-skip className="clay-line border-t">
            <Measure value={tokens.corner} word="corners" className="-top-2 left-full pl-2" />
            <Handle kind="corner" label="Belly, sets the corners" value={tokens.corner} word="corners" className="absolute -left-1 -top-[5px] cursor-ew-resize" />
          </div>
          <p aria-hidden={view !== 1} className="clay-motion font-display text-sm font-medium text-neutral-900 dark:text-white">
            {motionOf(shown)} <span className="font-normal text-neutral-600 dark:text-neutral-400">Wide is fast, narrow is slow.</span>
          </p>
        </div>

        <div className="clay-picks">
          <div role="group" aria-label="Shape" className="flex">
            {FORMS.map(({ name }, i) => (
              <button
                key={name}
                type="button"
                aria-pressed={shown.form === i}
                onClick={() => {
                  wheel.current?.form(i);
                  const t = tokensOf(FORMS[i].pot);
                  setSay(`${name}. ${t.corner} pixel corners, ${t.type} pixel type, ${t.gap} pixel gaps. ${WHO[i]} ${t.feel === "linear" ? "is linear" : t.feel}.`);
                }}
                className={`relative rounded-lg px-2.5 py-1.5 text-sm font-medium transition-colors duration-200 before:absolute before:-inset-y-1.5 before:inset-x-0 before:content-[''] sm:px-3 ${FOCUS} ${
                  shown.form === i ? "bg-neutral-100 text-neutral-900 dark:bg-neutral-800 dark:text-white" : "text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white"
                }`}
              >
                {name}
              </button>
            ))}
          </div>
          <div role="group" aria-label="Glaze" className="flex">
            {GLAZES.map(({ name, hex }, i) => (
              <button
                key={name}
                type="button"
                aria-label={`${name} glaze`}
                aria-pressed={shown.glaze === i}
                title={name}
                onClick={() => {
                  wheel.current?.glaze(i);
                  setSay(`${name} glaze.`);
                }}
                className={`group relative flex h-9 w-9 items-center justify-center rounded-lg before:absolute before:-inset-y-1 before:inset-x-0 before:content-[''] ${FOCUS}`}
              >
                <span
                  className={`block h-5 w-5 rounded-lg ring-offset-2 ring-offset-white transition-[transform,box-shadow] duration-300 group-hover:scale-110 dark:ring-offset-[#121212] ${shown.glaze === i ? "ring-2 ring-neutral-900 dark:ring-white" : ""}`}
                  style={{ background: `linear-gradient(135deg, ${hex[3]} 0 34%, ${hex[2]} 34% 67%, ${hex[1]} 67%)` }}
                />
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => (shown.step >= 0 ? wheel.current?.skip() : wheel.current?.again())}
            className={`relative grid rounded-lg px-2.5 py-1.5 text-sm font-medium text-neutral-600 transition-colors duration-200 before:absolute before:-inset-y-1.5 before:inset-x-0 before:content-[''] hover:text-neutral-900 motion-reduce:hidden sm:px-3 dark:text-neutral-400 dark:hover:text-white ${FOCUS} ${view === 1 ? "invisible" : ""}`}
          >
            {/* Both labels share one cell, so the row doesn't move when it changes. */}
            {["Throw it again", "Skip"].map((label, i) => (
              <span key={label} className={`col-start-1 row-start-1 ${(shown.step >= 0) === (i === 1) ? "" : "invisible"}`}>
                {label}
              </span>
            ))}
          </button>
          <span role="status" className="sr-only">
            {say}
          </span>
        </div>
      </div>

      <div className="clay-actions">{children}</div>
    </div>
  );
}
