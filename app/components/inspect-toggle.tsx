"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";

// Only loaded when someone turns Inspect on.
const InspectOverlay = dynamic(() => import("./inspect-overlay").then((m) => m.InspectOverlay), { ssr: false });

const HINT_KEY = "inspect-hint-seen";

/**
 * The switch in front of the status line. It's a small selection box, the same
 * kind that frames the headline. Press it and the page becomes a spec sheet
 * (see inspect-overlay.tsx).
 */
export function InspectToggle() {
  const [on, setOn] = useState(false);
  const [wasOn, setWasOn] = useState(false);
  const [hint, setHint] = useState(false);

  const leave = useCallback(() => setOn(false), []);

  useEffect(() => {
    const root = document.documentElement;
    if (on) {
      root.dataset.inspect = "on";
      setWasOn(true);
    } else delete root.dataset.inspect;
    return () => {
      delete root.dataset.inspect;
    };
  }, [on]);

  // Phones get the layout grid instead (see grid-toggle.tsx). If the window shrinks to a phone, let go.
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 639px)");
    const check = () => {
      if (mq.matches) setOn(false);
    };
    mq.addEventListener("change", check);
    return () => mq.removeEventListener("change", check);
  }, []);

  // Once a session, the box gives two soft pulses so people notice it. Not at all with reduced motion.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (window.matchMedia("(max-width: 639px)").matches) return;
    try {
      if (sessionStorage.getItem(HINT_KEY)) return;
    } catch {}
    const start = setTimeout(() => setHint(true), 3200);
    const stop = setTimeout(() => {
      setHint(false);
      try {
        sessionStorage.setItem(HINT_KEY, "1");
      } catch {}
    }, 3200 + 3400);
    return () => {
      clearTimeout(start);
      clearTimeout(stop);
    };
  }, []);

  return (
    <>
      <button
        type="button"
        data-inspect-ui
        data-inspect-toggle
        aria-pressed={on}
        aria-label="Inspect this page"
        onClick={() => {
          setHint(false);
          setOn((v) => !v);
        }}
        className={`group relative -my-1 -ml-1 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md outline-none max-sm:hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#47a3f3] ${hint ? "insp-hint" : ""} ${on ? "text-[#47a3f3]" : "text-neutral-900 dark:text-white"}`}
      >
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true" className="transition-transform duration-200 group-hover:scale-110 motion-reduce:transition-none">
          <rect x="4.5" y="4.5" width="11" height="11" stroke="currentColor" strokeWidth="1.4" fill={on ? "rgba(71,163,243,0.16)" : "none"} />
          {[[4.5, 4.5], [15.5, 4.5], [4.5, 15.5], [15.5, 15.5]].map(([x, y]) => (
            <rect key={`${x}-${y}`} x={x - 2} y={y - 2} width="4" height="4" stroke="currentColor" strokeWidth="1.2" className="fill-white dark:fill-neutral-900" />
          ))}
        </svg>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-full z-10 mt-1 whitespace-nowrap rounded bg-neutral-900 px-1.5 py-1 font-mono text-[11px] font-medium leading-none text-white opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100 dark:bg-white dark:text-neutral-900"
        >
          {on ? "Esc to leave" : hint ? "Try inspecting" : "Inspect this page"}
        </span>
      </button>
      <span className="sr-only" role="status">
        {on
          ? "Inspect mode on. The page is paused. The Design and Code switch changes how things are read: like a design tool, or like browser devtools. Press Tab to move through the page: each thing you reach is read out with its size, spacing, type and colour. Press Escape to leave."
          : wasOn
            ? "Inspect mode off."
            : ""}
      </span>
      {on && <InspectOverlay onExit={leave} />}
    </>
  );
}
