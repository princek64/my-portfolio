"use client";

import type { ReactNode } from "react";
import { fmt } from "app/lib/inspect";
import type { Reading, Sides } from "app/lib/inspect-read";
import { Swatch, atLeastZero, box, clamp, grow, shrink } from "./inspect-bits";

/**
 * The Code lens: how browser devtools read the page.
 * The classic margin / border / padding / content layers on the page, and a
 * panel with the element, its classes and the computed CSS, plus the box model.
 */

export function CodeCanvas({ info, pinned }: { info: Reading; pinned: boolean }) {
  const r = info.rect;
  const margin = atLeastZero(info.margin);
  const padBox = shrink(r, info.border);
  const content = shrink(padBox, info.padding);
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const below = r.y + r.h + margin.b + 8;
  const tagTop = below > vh - 40 ? Math.max(8, r.y - margin.t - 28) : below;
  const tagLeft = clamp(r.x, 8, vw - 150);
  const firstClass = info.classes.split(" ")[0];

  return (
    <>
      <svg className="absolute inset-0 h-full w-full">
        <path d={box(grow(r, margin)) + box(r)} fill="rgba(246,178,107,0.42)" fillRule="evenodd" />
        <path d={box(r) + box(padBox)} fill="rgba(255,229,153,0.6)" fillRule="evenodd" />
        <path d={box(padBox) + box(content)} fill="rgba(147,196,125,0.48)" fillRule="evenodd" />
        <path d={box(content)} fill="rgba(111,168,220,0.42)" />
        <rect x={r.x} y={r.y} width={r.w} height={r.h} fill="none" stroke="#6fa8dc" strokeWidth={pinned ? 2 : 1.25} />
      </svg>
      <span
        className="absolute max-w-[260px] truncate whitespace-nowrap rounded bg-neutral-900 px-1.5 py-1 font-mono text-[11px] font-medium leading-none text-white dark:bg-white dark:text-neutral-900"
        style={{ top: tagTop, left: tagLeft }}
      >
        <span>{info.tag}</span>
        {firstClass && <span className="opacity-70">.{firstClass}</span>}
        <span className="opacity-60">
          {"  "}
          {fmt(r.w)} × {fmt(r.h)}
        </span>
      </span>
    </>
  );
}

const dash = (v: number) => (v ? fmt(v) : "–");

function Side({ v }: { v: number }) {
  return <span className="w-5 shrink-0 text-center">{dash(v)}</span>;
}

/** The nested margin / border / padding / content diagram. */
function BoxModel({ info }: { info: Reading }) {
  const { margin: m, border: b, padding: p } = info;
  const content = shrink(shrink(info.rect, info.border), info.padding);
  const layer = (name: string, s: Sides, bg: string, children: ReactNode) => (
    <div className="px-0.5 py-0.5 text-center text-[10px] leading-[1.35] text-neutral-900" style={{ background: bg }}>
      <div className="text-left text-[9px] opacity-70">{name}</div>
      <div className="text-center">{dash(s.t)}</div>
      <div className="flex items-center justify-center gap-0.5">
        <Side v={s.l} />
        {children}
        <Side v={s.r} />
      </div>
      <div>{dash(s.b)}</div>
    </div>
  );
  return (
    <div className="max-sm:hidden">
      {layer(
        "margin",
        m,
        "#f6b26b",
        <div className="min-w-0 flex-1">
          {layer(
            "border",
            b,
            "#ffe599",
            <div className="min-w-0 flex-1">
              {layer(
                "padding",
                p,
                "#93c47d",
                <div className="min-w-0 flex-1 truncate bg-[#6fa8dc] px-1 py-1 text-neutral-900">
                  {fmt(content.w)} × {fmt(content.h)}
                </div>,
              )}
            </div>,
          )}
        </div>,
      )}
    </div>
  );
}

const isColour = (v: string) => /^#[0-9a-f]{3,8}\b/i.test(v);

export function CodePanel({ info, pinned, coarse }: { info: Reading | null; pinned: boolean; coarse: boolean }) {
  if (!info) {
    return (
      <div>
        <div className="font-semibold">Code inspect</div>
        <div className="opacity-70">{coarse ? "Tap an element. Esc to leave." : "Point at an element. Click to pin it. Esc to leave."}</div>
      </div>
    );
  }
  return (
    <>
      <div className="flex justify-between gap-3">
        <span className="min-w-0 truncate font-semibold">
          &lt;{info.tag}
          {info.id ? `#${info.id}` : ""}&gt;
        </span>
        <span className="shrink-0 opacity-70">{pinned ? "pinned, press to release" : `${fmt(info.rect.w)} × ${fmt(info.rect.h)}`}</span>
      </div>
      {info.classes && <div className="mt-0.5 line-clamp-2 break-all opacity-60">class="{info.classes}"</div>}
      <div className="mt-0.5 text-[10px] opacity-45">{info.path}</div>
      <div className="my-2 border-t border-white/15 dark:border-black/15" />
      <div>
        {info.css.map(([k, v]) => (
          <div key={k} className="truncate">
            <span className="opacity-60">{k}: </span>
            {isColour(v) && <Swatch color={v} />}
            {v};
          </div>
        ))}
      </div>
      <div className="mt-2">
        <BoxModel info={info} />
      </div>
    </>
  );
}
