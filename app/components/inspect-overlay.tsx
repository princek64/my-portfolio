"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Rect } from "app/lib/inspect";
import { read, sentence, type Reading } from "app/lib/inspect-read";
import { useView } from "app/lib/view";
import { CodeCanvas, CodePanel } from "./inspect-code";
import { DesignCanvas, DesignPanel } from "./inspect-design";

/**
 * Inspect mode: point at anything and see its real size, spacing, type and
 * colours, read live from the page's own CSS.
 *
 * It follows the Design / Code switch in the hero. In Design it reads like a
 * design tool's inspect panel (selection, size pill, red distance lines, a
 * layout / type / fill panel). In Code it reads like browser devtools (the box
 * model layers, the element, its classes and computed CSS). The switch stays
 * live while Inspect is on, so you can flip between the two.
 *
 * Everything else on the page is frozen: clicks, drags and links do nothing, so
 * nothing fires by accident. Mouse and touch point at things (a click or tap
 * selects one), and Tab walks the page for keyboard users. Escape leaves.
 */

const rectOf = (el: Element): Rect => {
  const r = el.getBoundingClientRect();
  return { x: r.left, y: r.top, w: r.width, h: r.height };
};

const isUi = (t: EventTarget | null) => t instanceof Element && !!t.closest("[data-inspect-ui]");
/** Controls that keep working while Inspect is on (the Design / Code switch). */
const isLive = (t: EventTarget | null) => t instanceof Element && !!t.closest("[data-inspect-live]");

export function InspectOverlay({ onExit }: { onExit: () => void }) {
  const view = useView();
  const [info, setInfo] = useState<Reading | null>(null);
  const [other, setOther] = useState<Rect | null>(null);
  const [pinned, setPinned] = useState(false);
  const [say, setSay] = useState("");
  const [coarse, setCoarse] = useState(false);

  const sel = useRef<Element | null>(null); // what the panel describes: hovered, or pinned
  const against = useRef<Element | null>(null); // what we measure to while something is pinned (Design)
  const pin = useRef(false);
  const frame = useRef(0);
  const lens = useRef(view);
  lens.current = view;

  useEffect(() => {
    setCoarse(window.matchMedia("(pointer: coarse)").matches);
  }, []);

  useEffect(() => {
    const refresh = () => {
      cancelAnimationFrame(frame.current);
      frame.current = requestAnimationFrame(() => {
        const el = sel.current;
        const o = against.current;
        setInfo(el && el.isConnected ? read(el) : null);
        setOther(o && o.isConnected && el && el.isConnected ? rectOf(o) : null);
      });
    };
    const aim = (el: Element | null) => {
      sel.current = el;
      against.current = null;
      refresh();
    };

    // What's under the pointer, looking through decorations marked data-inspect-skip and
    // everything inside them (the headline's selection box and handles cover the text, and
    // the text is what you want).
    const pick = (x: number, y: number) =>
      document.elementsFromPoint(x, y).find((el) => !isUi(el) && !el.closest("[data-inspect-skip]")) ?? null;

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const el = pick(e.clientX, e.clientY);
      if (!el) return;
      if (pin.current) {
        // Pinned: the panel stays on the pinned thing. In Design, pointing at another
        // thing draws the distance lines to it.
        against.current = lens.current === "design" && el !== sel.current ? el : null;
        refresh();
      } else aim(el);
    };

    // A press selects what's under it. Stopping it here keeps the page's own handlers
    // (the draggable handle, links) from seeing it. The Design / Code switch is let through.
    const onDown = (e: PointerEvent) => {
      if (isUi(e.target) || isLive(e.target)) return;
      e.stopPropagation();
      const el = pick(e.clientX, e.clientY);
      if (!el) return;
      if (pin.current && el === sel.current) {
        pin.current = false;
        against.current = null;
        setPinned(false);
        refresh();
      } else if (pin.current && e.pointerType === "touch" && lens.current === "design") {
        // No hover on a phone, so a second tap measures to it.
        against.current = el;
        refresh();
      } else {
        aim(el);
        pin.current = true;
        setPinned(true);
      }
    };
    const onClick = (e: MouseEvent) => {
      if (isUi(e.target) || isLive(e.target)) return;
      e.preventDefault();
      e.stopPropagation();
    };
    const onFocus = (e: FocusEvent) => {
      if (isUi(e.target) || pin.current) return;
      if (e.target instanceof Element) {
        aim(e.target);
        setSay(sentence(read(e.target), lens.current));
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

  // Flipping the Design / Code switch changes the page underneath (and the lens), so start clean.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    sel.current = null;
    against.current = null;
    pin.current = false;
    setPinned(false);
    setInfo(null);
    setOther(null);
    setSay(view === "design" ? "Design inspect. Reads the page like a design tool: layout, type, fill and the distance between things." : "Code inspect. Reads the page like browser devtools: the element, its classes, computed CSS and the box model.");
  }, [view]);

  const r = info?.rect;
  const small = window.innerWidth < 640;
  // The panel sits on the side away from what you're pointing at.
  const awayRight = !!r && r.x + r.w / 2 < window.innerWidth / 2;
  const top = small && !!r && r.y + r.h / 2 > window.innerHeight * 0.55;
  const place = small
    ? `left-3 right-3 ${top ? "top-3" : "bottom-3"}`
    : `bottom-3 ${awayRight ? "right-3" : "left-3"}`;

  const design = view === "design";

  return createPortal(
    <>
      <div aria-hidden="true" data-inspect-lens={view} className="pointer-events-none fixed inset-0 z-[90]">
        {info && r && (design ? <DesignCanvas info={info} pinned={pinned} other={other} /> : <CodeCanvas info={info} pinned={pinned} />)}

        {/* The spec: a design tool's side panel, or a devtools pane. */}
        <div className={`absolute ${place}`}>
          {design ? (
            <div
              data-inspect-panel
              className="w-full overflow-hidden rounded-xl border border-neutral-200 bg-white font-sans text-[11px] leading-[1.45] text-neutral-900 shadow-xl sm:w-[250px] dark:border-white/10 dark:bg-[#2c2c2c] dark:text-white"
            >
              <DesignPanel info={info} pinned={pinned} measuring={!!other} coarse={coarse} />
            </div>
          ) : (
            <div
              data-inspect-panel
              className="w-full rounded-lg bg-neutral-900 p-3 font-mono text-[11px] leading-[1.55] text-white shadow-lg sm:w-[320px] dark:bg-white dark:text-neutral-900"
            >
              <CodePanel info={info} pinned={pinned} coarse={coarse} />
            </div>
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
