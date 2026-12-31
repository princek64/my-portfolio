"use client";

import { useEffect, useRef, useState } from "react";
import { FORMS, GLAZES, LIMITS, tokensOf } from "app/lib/clay";
import { STEPS } from "app/lib/clay-raw";
import { startWheel } from "app/lib/clay-wheel";
import type { Shown } from "app/lib/clay-wheel";

// In the Playground: a pot on a wheel, and the design tokens it makes. It starts as a block of clay and
// goes through the steps a real one does. When it's done, my cat moves in.
//
// Drag the clay, or one of the three handles, and the page follows. The height sets the page's title, the
// rim sets the gaps, the belly sets the corners and the glaze sets the colour.
// The shape and its tokens are in app/lib/clay.ts and the dragging in clay-wheel.ts. What it looks like
// is in clay-paint.ts (the pot), clay-raw.ts (the steps before it) and clay-cat.ts and clay-cat-gl.ts
// (the cat). How the cat moves is in clay-cat-life.ts.

const FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 dark:focus-visible:outline-white";

/** What it says before the clay turns up. */
const START: Shown = { tokens: tokensOf(FORMS[0].pot), form: 0, glaze: 0, ready: false, step: 0 };
const MAKING = [...STEPS.map(({ say }) => say), "Glaze it"];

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

export function ClayPlay() {
  const [shown, setShown] = useState<Shown>(START);
  const [say, setSay] = useState("");
  const stage = useRef<HTMLDivElement>(null);
  const wheel = useRef<ReturnType<typeof startWheel> | null>(null);

  useEffect(() => {
    if (!stage.current) return;
    const w = startWheel(stage.current, setShown);
    wheel.current = w;
    return () => w.stop();
  }, []);

  const { tokens, step } = shown;
  const making = step >= 0;
  return (
    <div>
      <div ref={stage} className="clay-stage" data-ready={shown.ready}>
        <canvas aria-hidden="true" />
        <canvas aria-hidden="true" className="clay-cat" />
        {/* The height is on the left. The rim and the belly are on the right, one above the other. */}
        <div data-line="type" data-inspect-skip className="clay-line border-l">
          <Measure value={tokens.type} word="title" className="right-2.5 top-1/2 -translate-y-1/2 text-right" />
          <i className="absolute -left-1 bottom-0 h-px w-[7px] bg-current" />
          <Handle kind="type" label="Height, sets the title" upright value={tokens.type} word="title" className="absolute -left-[5px] -top-1 cursor-ns-resize" />
        </div>
        <div data-line="gap" data-inspect-skip className="clay-line border-t">
          <Measure value={tokens.gap} word="gaps" className="-top-2 left-full pl-2" />
          <Handle kind="gap" label="Rim, sets the gaps" value={tokens.gap} word="gaps" className="absolute -left-1 -top-[5px] cursor-ew-resize" />
        </div>
        <div data-line="corner" data-inspect-skip className="clay-line border-t">
          <Measure value={tokens.corner} word="corners" className="-top-2 left-full pl-2" />
          <Handle kind="corner" label="Belly, sets the corners" value={tokens.corner} word="corners" className="absolute -left-1 -top-[5px] cursor-ew-resize" />
        </div>
      </div>

      {/* One line under the clay: the step it's at, then what you can do with it. */}
      <div className="mt-3 flex min-h-9 items-center justify-center gap-2 text-sm">
        <p aria-hidden="true" className="font-medium text-neutral-900 dark:text-white">
          {making ? (
            <>
              <span className="mr-1 font-normal tabular-nums text-neutral-600 dark:text-neutral-400">
                {step + 1}/{MAKING.length}
              </span>{" "}
              {MAKING[step]}
            </>
          ) : (
            "Pull the clay or a square"
          )}
        </p>
        <button
          type="button"
          onClick={() => (making ? wheel.current?.skip() : wheel.current?.again())}
          className={`relative rounded-lg px-2 py-1.5 text-neutral-600 underline decoration-neutral-400 underline-offset-4 transition-colors duration-200 before:absolute before:-inset-y-1.5 before:inset-x-0 before:content-[''] hover:text-neutral-900 motion-reduce:hidden dark:text-neutral-400 dark:decoration-neutral-600 dark:hover:text-white ${FOCUS}`}
        >
          {making ? "Skip" : "Throw it again"}
        </button>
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
                setSay(`${name}. ${t.corner} pixel corners, ${t.type} pixel type, ${t.gap} pixel gaps.`);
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
        <span role="status" className="sr-only">
          {say}
        </span>
      </div>
    </div>
  );
}
