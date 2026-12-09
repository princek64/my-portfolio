"use client";

import { useEffect, useRef, useState } from "react";
import type { ClipboardEvent, KeyboardEvent } from "react";
import { Icon } from "./case-tabs";

// The hero headline, as a small playground.
//
// Design view: the headline is a layer in a design tool. Click a line to edit the text,
// click the weight chip to change the weight.
// Code view: the real source of the headline. The text in the string is editable and the
// font class is a token you can click to cycle.
// Both views read the same state, so an edit in one shows up in the other. On landing the
// layer is drawn like in a design tool; switching to Code types the code out.
// With reduced motion everything shows at once.

const VIEWS = [
  { label: "Design", icon: "design" },
  { label: "Code", icon: "code" },
] as const;

const WEIGHTS = [
  { name: "Regular", cls: "font-normal", css: 400 },
  { name: "Medium", cls: "font-medium", css: 500 },
  { name: "Semibold", cls: "font-semibold", css: 600 },
  { name: "Bold", cls: "font-bold", css: 700 },
] as const;

const DEFAULTS = { l1: "I design it.", l2: "I build it.", weight: 2 };
const MAX_LEN = 20;

const FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 dark:focus-visible:outline-white";

type Part = { t: string; c?: "kw" | "ty" };
type Line = { indent?: number; parts: Part[] };

function buildCode(l1: string, l2: string, weightCls: string): Line[] {
  return [
    { parts: [{ t: "export const", c: "kw" }, { t: " Hero = () => (" }] },
    { indent: 1, parts: [{ t: '<h1 className="', c: "ty" }, { t: weightCls }, { t: '">', c: "ty" }] },
    { indent: 2, parts: [{ t: `${l1} ${l2}` }] },
    { indent: 1, parts: [{ t: "</h1>", c: "ty" }] },
    { parts: [{ t: ");" }] },
  ];
}

const countChars = (lines: Line[]) => lines.reduce((n, l) => n + l.parts.reduce((m, p) => m + p.t.length, 0), 0);
const lineEnds = (lines: Line[]) => {
  const ends = new Set<number>();
  let n = 0;
  for (const l of lines) {
    n += l.parts.reduce((m, p) => m + p.t.length, 0);
    ends.add(n);
  }
  return ends;
};

const PART_CLASS = {
  kw: "text-neutral-400 dark:text-neutral-500",
  ty: "text-neutral-500 dark:text-neutral-400",
} as const;

function Cursor({ blink }: { blink: boolean }) {
  // Zero width, so it never moves the text that comes after it.
  return (
    <span aria-hidden="true" className="relative inline-block h-[1em] w-0 align-baseline">
      <span
        className={`absolute left-[0.05em] top-[0.12em] block h-[1em] w-[0.5em] bg-neutral-900 dark:bg-white ${
          blink ? "motion-safe:animate-pulse" : ""
        }`}
      />
    </span>
  );
}

// A single line of text you can type into. Uncontrolled, so the caret never jumps; it
// follows the shared value whenever it is not the one being typed in.
function Editable({
  value,
  onChange,
  label,
  className = "",
}: {
  value: string;
  onChange: (v: string) => void;
  label: string;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const initial = useRef(value).current;

  useEffect(() => {
    const el = ref.current;
    if (!el || document.activeElement === el) return;
    if (el.textContent !== value) el.textContent = value;
  }, [value]);

  function onInput() {
    const el = ref.current;
    if (!el) return;
    let text = (el.textContent ?? "").replace(/\s+/g, " ");
    if (text.length > MAX_LEN) {
      text = text.slice(0, MAX_LEN);
      el.textContent = text;
      const sel = window.getSelection();
      if (sel) {
        sel.selectAllChildren(el);
        sel.collapseToEnd();
      }
    }
    onChange(text);
  }

  function onKeyDown(e: KeyboardEvent<HTMLSpanElement>) {
    if (e.key === "Enter" || e.key === "Escape") {
      e.preventDefault();
      e.currentTarget.blur();
    }
  }

  function onPaste(e: ClipboardEvent<HTMLSpanElement>) {
    e.preventDefault();
    const text = e.clipboardData.getData("text/plain").replace(/\s+/g, " ");
    document.execCommand("insertText", false, text);
  }

  return (
    <span
      ref={ref}
      role="textbox"
      aria-label={label}
      contentEditable
      suppressContentEditableWarning
      spellCheck={false}
      onInput={onInput}
      onKeyDown={onKeyDown}
      onPaste={onPaste}
      className={`cursor-text whitespace-pre-wrap outline-none empty:before:content-['\\00a0'] ${className}`}
    >
      {initial}
    </span>
  );
}

function TypedCode({ lines, count }: { lines: Line[]; count: number }) {
  const total = countChars(lines);
  let offset = 0;
  let cursorDone = false;
  return (
    <>
      {lines.map((line, li) => (
        <span key={li} className="block" style={{ paddingLeft: line.indent ? `${line.indent * 2}ch` : undefined }}>
          {line.parts.map((part, pi) => {
            const typed = Math.max(0, Math.min(part.t.length, count - offset));
            const rest = part.t.slice(typed);
            const here = !cursorDone && count < offset + part.t.length;
            const atEnd = !cursorDone && count >= total && li === lines.length - 1 && pi === line.parts.length - 1;
            if (here || atEnd) cursorDone = true;
            offset += part.t.length;
            return (
              <span key={pi}>
                <span className={part.c ? PART_CLASS[part.c] : undefined}>{part.t.slice(0, typed)}</span>
                {(here || atEnd) && <Cursor blink={count >= total} />}
                {rest && <span className="invisible">{rest}</span>}
              </span>
            );
          })}
        </span>
      ))}
    </>
  );
}

// The finished code, with the live parts: the text is editable, the class cycles on click.
function LiveCode({
  l1,
  l2,
  weight,
  setL1,
  setL2,
  cycleWeight,
}: {
  l1: string;
  l2: string;
  weight: number;
  setL1: (v: string) => void;
  setL2: (v: string) => void;
  cycleWeight: () => void;
}) {
  const live = "rounded-[3px] bg-neutral-100 px-[0.15ch] -mx-[0.15ch] transition-colors hover:bg-neutral-200 focus:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 dark:focus:bg-neutral-700";
  return (
    <>
      <span className="block">
        <span className={PART_CLASS.kw}>export const</span> Hero = () =&gt; (
      </span>
      <span className="block" style={{ paddingLeft: "2ch" }}>
        <span className={PART_CLASS.ty}>&lt;h1 className=&quot;</span>
        <button
          type="button"
          onClick={cycleWeight}
          title="Click to change the weight"
          aria-label={`Font class ${WEIGHTS[weight].cls}. Click to change the weight.`}
          className={`cursor-pointer font-[inherit] ${live} underline decoration-neutral-400 decoration-dotted underline-offset-4 ${FOCUS}`}
        >
          {WEIGHTS[weight].cls}
        </button>
        <span className={PART_CLASS.ty}>&quot;&gt;</span>
      </span>
      <span className="block" style={{ paddingLeft: "4ch" }}>
        <Editable value={l1} onChange={setL1} label="Headline line 1" className={live} />{" "}
        <Editable value={l2} onChange={setL2} label="Headline line 2" className={live} />
      </span>
      <span className="block" style={{ paddingLeft: "2ch" }}>
        <span className={PART_CLASS.ty}>&lt;/h1&gt;</span>
      </span>
      <span className="block">
        );
        <Cursor blink />
      </span>
    </>
  );
}

export function HeroHeadline() {
  const [active, setActive] = useState(0);
  const [plays, setPlays] = useState([0, 0]);
  const [count, setCount] = useState(Number.MAX_SAFE_INTEGER);
  const [l1, setL1] = useState(DEFAULTS.l1);
  const [l2, setL2] = useState(DEFAULTS.l2);
  const [weight, setWeight] = useState(DEFAULTS.weight);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const trackRef = useRef<HTMLDivElement>(null);
  const [thumb, setThumb] = useState<{ x: number; w: number } | null>(null);

  const lines = buildCode(l1.trim() || " ", l2.trim() || " ", WEIGHTS[weight].cls);
  const total = countChars(lines);
  const ends = lineEnds(lines);
  const linesRef = useRef({ total, ends });
  linesRef.current = { total, ends };
  const typing = count < total;
  const dirty = l1 !== DEFAULTS.l1 || l2 !== DEFAULTS.l2 || weight !== DEFAULTS.weight;
  const cycleWeight = () => setWeight((w) => (w + 1) % WEIGHTS.length);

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
    if (i === 1) setCount(0);
  }

  function onKey(e: KeyboardEvent, i: number) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const next = (i + (e.key === "ArrowRight" ? 1 : -1) + VIEWS.length) % VIEWS.length;
    show(next);
    refs.current[next]?.focus();
  }

  // Type the code out each time the Code view is shown.
  useEffect(() => {
    if (active !== 1) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setCount(Number.MAX_SAFE_INTEGER);
      return;
    }
    let n = 0;
    let timer: ReturnType<typeof setTimeout>;
    setCount(0);
    const step = () => {
      n += 1;
      setCount(n);
      if (n >= linesRef.current.total) return;
      const pause = linesRef.current.ends.has(n) ? 140 : 0;
      timer = setTimeout(step, pause + 14 + Math.random() * 22);
    };
    timer = setTimeout(step, 320);
    return () => clearTimeout(timer);
  }, [active, plays[1]]); // eslint-disable-line react-hooks/exhaustive-deps

  function reset() {
    setL1(DEFAULTS.l1);
    setL2(DEFAULTS.l2);
    setWeight(DEFAULTS.weight);
  }

  return (
    <div className="mb-5">
      <div className="mb-4 flex flex-row-reverse items-center justify-between gap-3 sm:flex-row sm:justify-start">
        <div
          ref={trackRef}
          role="tablist"
          aria-label="Headline view"
          className="relative inline-flex shrink-0 gap-1 rounded-xl bg-neutral-100 p-1 dark:bg-neutral-800"
        >
          <span
            aria-hidden="true"
            className="hd-thumb absolute bottom-1 left-0 top-1 rounded-lg bg-neutral-900 dark:bg-white"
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
                  ? "text-white dark:text-neutral-900"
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

        {dirty ? (
          <button
            type="button"
            onClick={reset}
            className={`rounded px-1 text-xs font-medium text-neutral-500 underline underline-offset-4 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white ${FOCUS}`}
          >
            Reset
          </button>
        ) : (
          <span className="hd-hint text-xs text-neutral-400 dark:text-neutral-500">
            <span className="sm:hidden">Tap to edit</span>
            <span className="max-sm:hidden">{active === 0 ? "Click the text to edit it" : "Edit the text or the class"}</span>
          </span>
        )}
      </div>

      <h1 className="sr-only">
        {l1} {l2}
      </h1>

      <div className="grid text-neutral-900 dark:text-white">
        {/* Design view: the headline as a layer in a design tool. */}
        <div data-on={active === 0} className="hd-view col-start-1 row-start-1 pb-8 pt-1">
          <div
            key={plays[0]}
            style={{ fontWeight: WEIGHTS[weight].css }}
            className="hd-head relative -mx-[9px] block px-2 py-1 font-display leading-[1.02] tracking-[-0.035em] sm:inline-block"
          >
            <span className="hd-line hd-l1 block">
              <Editable
                value={l1}
                onChange={setL1}
                label="Headline line 1"
                className="rounded-[4px] transition-colors hover:bg-neutral-900/5 dark:hover:bg-white/10"
              />
            </span>
            <span className="hd-line hd-l2 block">
              <Editable
                value={l2}
                onChange={setL2}
                label="Headline line 2"
                className="rounded-[4px] transition-colors hover:bg-neutral-900/5 dark:hover:bg-white/10"
              />
              <span aria-hidden="true" className="hd-sq ml-[0.1em] inline-block h-[0.36em] w-[0.36em] bg-neutral-900 dark:bg-white" />
            </span>

            {/* The selection box. Its bottom right corner is where the cursor drags. */}
            <span aria-hidden="true" className="hd-box pointer-events-none absolute inset-0 border border-neutral-900 dark:border-white">
              {["-left-1 -top-1", "-right-1 -top-1", "-bottom-1 -left-1", "-bottom-1 -right-1"].map((pos) => (
                <span
                  key={pos}
                  className={`hd-handle absolute h-2 w-2 border border-neutral-900 bg-white dark:border-white dark:bg-neutral-900 ${pos}`}
                />
              ))}
              <span className="hd-tag absolute right-3 top-full mt-2 whitespace-nowrap rounded bg-neutral-900 px-1.5 py-1 font-mono text-[11px] font-medium leading-none tracking-normal text-white dark:bg-white dark:text-neutral-900">
                Hug × Hug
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
                <span className="mt-3 rounded-md bg-neutral-900 px-1.5 py-1 font-sans text-[11px] font-medium leading-none tracking-normal text-white max-sm:hidden dark:bg-white dark:text-neutral-900">
                  Prince
                </span>
              </span>
            </span>

            {/* Weight, like the type controls in a design tool. */}
            <button
              type="button"
              onClick={cycleWeight}
              aria-label={`Font weight ${WEIGHTS[weight].name}. Click to change.`}
              className={`hd-tag absolute left-0 top-full mt-2 flex items-center gap-1.5 whitespace-nowrap rounded border border-neutral-300 bg-white px-1.5 py-1 font-mono text-[11px] font-medium leading-none tracking-normal text-neutral-900 transition-colors hover:border-neutral-900 active:scale-95 dark:border-neutral-600 dark:bg-neutral-900 dark:text-white dark:hover:border-white ${FOCUS}`}
            >
              <span className="font-sans text-[12px] font-semibold">Aa</span>
              {WEIGHTS[weight].name}
            </button>
          </div>
        </div>

        {/* Code view: the real source of the headline, typed out, then live. */}
        <div
          data-on={active === 1}
          className="hd-view hd-code col-start-1 row-start-1 pt-1 font-mono font-medium leading-[1.45] tracking-[-0.03em]"
        >
          {typing ? (
            <div aria-hidden="true">
              <TypedCode lines={lines} count={count} />
            </div>
          ) : (
            <LiveCode l1={l1} l2={l2} weight={weight} setL1={setL1} setL2={setL2} cycleWeight={cycleWeight} />
          )}
        </div>
      </div>
    </div>
  );
}
