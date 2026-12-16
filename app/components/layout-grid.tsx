"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useView } from "app/lib/view";

/**
 * The phone version of the marker: a layout grid over the page, the way a design
 * tool shows one. Four columns with a 16px gutter, inside the page's own side
 * margin, so text and images sit right on it. It is only a picture: taps and
 * scrolling go straight through to the page, and the columns slide under the
 * content as you scroll.
 *
 * It follows the Design / Code switch in the hero. Design says it in design
 * words (columns, margin, gutter), Code says it in the classes behind it.
 */

const COLUMNS = 4;
const GUTTER = 16; // gap-4

export function LayoutGrid({ onExit }: { onExit: () => void }) {
  const view = useView();
  // The side margin is read from the page's own content box, never typed in.
  const [edge, setEdge] = useState({ left: 24, right: 24 });

  useEffect(() => {
    const main = document.getElementById("main-content");
    const measure = () => {
      if (!main) return;
      const r = main.getBoundingClientRect();
      const cs = getComputedStyle(main);
      const left = r.left + parseFloat(cs.paddingLeft);
      const right = document.documentElement.clientWidth - (r.right - parseFloat(cs.paddingRight));
      setEdge((e) => (e.left === left && e.right === right ? e : { left, right }));
    };
    measure();
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    if (ro && main) ro.observe(main);
    window.addEventListener("resize", measure);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onExit();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", measure);
      document.removeEventListener("keydown", onKey);
    };
  }, [onExit]);

  const margin = Math.round(edge.left * 100) / 100;
  const px = margin % 4 === 0 ? `px-${margin / 4}` : `px-[${margin}px]`;

  return createPortal(
    <>
      <div
        aria-hidden="true"
        data-layout-grid
        className="lg-in pointer-events-none fixed inset-y-0 z-30 grid gap-x-4"
        style={{ left: edge.left, right: edge.right, gridTemplateColumns: `repeat(${COLUMNS}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: COLUMNS }, (_, i) => (
          <i key={i} data-layout-col className="border-x border-[#F24822]/25 bg-[#F24822]/10 dark:bg-[#F24822]/[0.16]" />
        ))}
      </div>
      <div
        aria-hidden="true"
        data-layout-grid-label
        className="lg-in pointer-events-none fixed left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full bg-neutral-900 px-4 py-2 text-xs font-medium text-white shadow-lg dark:bg-white dark:text-neutral-900"
        style={{ bottom: "max(20px, env(safe-area-inset-bottom))" }}
      >
        <span className="h-2 w-2 shrink-0 rounded-[2px] bg-[#F24822]" />
        {view === "design" ? (
          <span>
            Layout grid · {COLUMNS} columns · {fmtPx(margin)} margin · {GUTTER} gutter
          </span>
        ) : (
          <span className="font-mono">
            {px} · grid-cols-{COLUMNS} · gap-{GUTTER / 4}
          </span>
        )}
      </div>
    </>,
    document.body,
  );
}

const fmtPx = (v: number) => String(v);
