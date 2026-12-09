"use client";

import { useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { Icon } from "./case-tabs";

// The hero headline with a Design / Code switch, the same switch the case studies use.
// Both views sit in one grid cell, so the page never jumps when it flips.

const VIEWS = [
  { label: "Design", icon: "design" },
  { label: "Code", icon: "code" },
] as const;

const FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 dark:focus-visible:outline-white";

export function HeroHeadline() {
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  function onKey(e: KeyboardEvent, i: number) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const next = (i + (e.key === "ArrowRight" ? 1 : -1) + VIEWS.length) % VIEWS.length;
    setActive(next);
    refs.current[next]?.focus();
  }

  return (
    <div className="mb-6">
      <div
        role="tablist"
        aria-label="Headline view"
        className="mb-4 inline-flex gap-1 rounded-lg bg-neutral-100 p-1 dark:bg-neutral-800"
      >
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
            onClick={() => setActive(i)}
            onKeyDown={(e) => onKey(e, i)}
            className={`inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${FOCUS} ${
              i === active
                ? "bg-white text-neutral-900 shadow-sm dark:bg-neutral-600 dark:text-white"
                : "text-neutral-600 hover:text-neutral-900 dark:text-neutral-300 dark:hover:text-white"
            }`}
          >
            <Icon name={view.icon} />
            {view.label}
          </button>
        ))}
      </div>

      <h1 className="grid text-neutral-900 dark:text-white">
        <span className="sr-only">I design it. I build it.</span>

        {/* Design view: the headline as a selected layer in a design tool. */}
        <span
          aria-hidden="true"
          className={`col-start-1 row-start-1 pb-10 pt-1 transition-opacity duration-200 ${
            active === 0 ? "opacity-100" : "invisible opacity-0"
          }`}
        >
          <span className="relative -mx-[9px] inline-block border border-neutral-900 px-2 py-1 font-display text-4xl font-semibold leading-[1.02] tracking-[-0.035em] dark:border-white sm:text-5xl">
            I design it.
            <br />
            I build it.
            <span className="ml-[0.1em] inline-block h-[0.36em] w-[0.36em] bg-neutral-900 dark:bg-white" />
            {["-left-1 -top-1", "-right-1 -top-1", "-bottom-1 -left-1", "-bottom-1 -right-1"].map((pos) => (
              <span
                key={pos}
                className={`absolute h-2 w-2 border border-neutral-900 bg-white dark:border-white dark:bg-neutral-900 ${pos}`}
              />
            ))}
            <span className="absolute left-1/2 top-full mt-2 -translate-x-1/2 whitespace-nowrap rounded bg-neutral-900 px-1.5 py-1 font-mono text-[11px] font-medium leading-none tracking-normal text-white dark:bg-white dark:text-neutral-900">
              Hug × Hug
            </span>
            <span className="absolute -bottom-8 -right-3 flex items-start gap-0.5 text-neutral-900 dark:text-white">
              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                <path d="M2 1.5l11 5-4.8 1.7L6.4 13.5z" fill="currentColor" className="stroke-white dark:stroke-neutral-900" strokeWidth="1.2" strokeLinejoin="round" />
              </svg>
              <span className="mt-3 rounded-md bg-neutral-900 px-1.5 py-1 font-sans text-[11px] font-medium leading-none tracking-normal text-white dark:bg-white dark:text-neutral-900">
                Prince
              </span>
            </span>
          </span>
        </span>

        {/* Code view: the same two lines as a TypeScript function. */}
        <span
          aria-hidden="true"
          className={`col-start-1 row-start-1 pb-10 pt-1 font-mono text-[18px] font-medium leading-[1.5] tracking-[-0.02em] transition-opacity duration-200 sm:text-[24px] ${
            active === 1 ? "opacity-100" : "invisible opacity-0"
          }`}
        >
          <span className="block">
            <span className="text-neutral-400 dark:text-neutral-500">function</span> i(it
            <span className="text-neutral-400 dark:text-neutral-500">:</span>{" "}
            <span className="text-neutral-500 dark:text-neutral-400">Idea</span>) {"{"}
          </span>
          <span className="block pl-[2ch]">design(it);</span>
          <span className="block pl-[2ch]">build(it);</span>
          <span className="block">
            {"}"}
            <span className="ml-[0.15em] inline-block h-[0.95em] w-[0.5em] translate-y-[0.12em] bg-neutral-900 motion-safe:animate-pulse dark:bg-white" />
          </span>
        </span>
      </h1>
    </div>
  );
}
