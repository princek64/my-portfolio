"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";

// Only loaded when someone turns the grid on.
const LayoutGrid = dynamic(() => import("./layout-grid").then((m) => m.LayoutGrid), { ssr: false });

const HINT_KEY = "grid-hint-seen";

/**
 * The phone's marker in front of the status line. Phones don't get Inspect (it
 * needs a pointer to hover and a big screen for its panel), so the same spot
 * shows the page's layout grid instead. See layout-grid.tsx. From the sm
 * breakpoint up this is hidden and the Inspect switch takes over.
 */
export function GridToggle() {
  const [on, setOn] = useState(false);
  const [wasOn, setWasOn] = useState(false);
  const [hint, setHint] = useState(false);

  const leave = useCallback(() => setOn(false), []);

  useEffect(() => {
    if (on) setWasOn(true);
  }, [on]);

  // If the window grows past a phone while the grid is on, let go of it.
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 640px)");
    const check = () => {
      if (mq.matches) setOn(false);
    };
    mq.addEventListener("change", check);
    return () => mq.removeEventListener("change", check);
  }, []);

  // Once a session, the marker gives two soft pulses so people notice it. Not at all with reduced motion.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (window.matchMedia("(min-width: 640px)").matches) return;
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
        data-grid-toggle
        aria-pressed={on}
        aria-label="Show the layout grid"
        onClick={() => {
          setHint(false);
          setOn((v) => !v);
        }}
        // The after: box makes the tap target about 44px without changing the layout.
        className={`relative -my-1 -ml-1 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md outline-none after:absolute after:-inset-2 after:content-[''] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#F24822] sm:hidden ${hint ? "grid-hint" : ""} ${on ? "text-[#F24822]" : "text-neutral-900 dark:text-white"}`}
      >
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <rect x="3.5" y="3.5" width="13" height="13" rx="2" stroke="currentColor" strokeWidth="1.4" fill={on ? "rgba(242,72,34,0.14)" : "none"} />
          <path d="M6.75 3.5v13M10 3.5v13M13.25 3.5v13" stroke="currentColor" strokeWidth="1" />
        </svg>
      </button>
      <span className="sr-only" role="status">
        {on
          ? "Layout grid on. Four columns with a sixteen pixel gutter, inside the page margin. The Design and Code switch changes how it is labelled."
          : wasOn
            ? "Layout grid off."
            : ""}
      </span>
      {on && <LayoutGrid onExit={leave} />}
    </>
  );
}
