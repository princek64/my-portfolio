"use client";

import type { ReactNode } from "react";
import { fmt, gaps, shorthand, type Rect } from "app/lib/inspect";
import type { Reading } from "app/lib/inspect-read";
import { Swatch, clamp } from "./inspect-bits";

/**
 * The Design lens: how a design tool's inspect panel reads the page.
 * A blue selection with handles and a size pill, red distance lines between
 * two things, and a side panel with position, layout, type, fill and effects.
 */

// Figma's blue and red for lines and outlines. Labels use slightly deeper tones so white text on them passes contrast.
const BLUE = "#0D99FF";
const RED = "#F24822";
const BLUE_LABEL = "#0A74CC";
const RED_LABEL = "#D93A17";

function Pill({ x, y, color, children }: { x: number; y: number; color: string; children: ReactNode }) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  return (
    <span
      className="absolute whitespace-nowrap rounded-[3px] px-1.5 py-[3px] font-sans text-[11px] font-medium leading-none text-white"
      style={{ left: clamp(x, 24, vw - 24), top: clamp(y, 10, vh - 10), background: color, transform: "translate(-50%, -50%)" }}
    >
      {children}
    </span>
  );
}

export function DesignCanvas({ info, pinned, other }: { info: Reading; pinned: boolean; other: Rect | null }) {
  const r = info.rect;
  const lines = other ? gaps(r, other) : [];
  const vh = window.innerHeight;
  const pillY = r.y + r.h + 14 > vh - 16 ? r.y - 14 : r.y + r.h + 14;
  const corners: [number, number][] = [
    [r.x, r.y],
    [r.x + r.w, r.y],
    [r.x, r.y + r.h],
    [r.x + r.w, r.y + r.h],
  ];
  const cap = 4;

  return (
    <>
      <svg className="absolute inset-0 h-full w-full overflow-visible">
        {other && <rect x={other.x} y={other.y} width={other.w} height={other.h} fill="none" stroke={BLUE} strokeWidth={1} />}
        <rect
          x={r.x}
          y={r.y}
          width={r.w}
          height={r.h}
          fill={pinned ? "rgba(13,153,255,0.06)" : "none"}
          stroke={BLUE}
          strokeWidth={pinned ? 1.5 : 1}
        />
        {pinned &&
          corners.map(([x, y]) => (
            <rect key={`${x}-${y}`} x={x - 3} y={y - 3} width={6} height={6} fill="#fff" stroke={BLUE} strokeWidth={1} />
          ))}
        {lines.map((g, i) => (
          <g key={i} stroke={RED} strokeWidth={1} fill="none">
            {g.guide && <line x1={g.guide.x1} y1={g.guide.y1} x2={g.guide.x2} y2={g.guide.y2} strokeDasharray="3 3" />}
            <line x1={g.x1} y1={g.y1} x2={g.x2} y2={g.y2} />
            {g.kind === "h" ? (
              <>
                <line x1={g.x1} y1={g.y1 - cap} x2={g.x1} y2={g.y1 + cap} />
                <line x1={g.x2} y1={g.y2 - cap} x2={g.x2} y2={g.y2 + cap} />
              </>
            ) : (
              <>
                <line x1={g.x1 - cap} y1={g.y1} x2={g.x1 + cap} y2={g.y1} />
                <line x1={g.x2 - cap} y1={g.y2} x2={g.x2 + cap} y2={g.y2} />
              </>
            )}
          </g>
        ))}
      </svg>
      {lines.length === 0 && (
        <Pill x={r.x + r.w / 2} y={pillY} color={BLUE_LABEL}>
          {fmt(r.w)} × {fmt(r.h)}
        </Pill>
      )}
      {lines.map((g, i) => (
        <Pill key={i} x={(g.x1 + g.x2) / 2} y={(g.y1 + g.y2) / 2} color={RED_LABEL}>
          {fmt(g.value)}
        </Pill>
      ))}
    </>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="border-t border-neutral-200 px-3 py-2 dark:border-white/10">
      <div className="mb-1 text-[10px] font-semibold uppercase tracking-[0.06em] text-neutral-500 dark:text-neutral-400">{title}</div>
      <div className="space-y-[3px]">{children}</div>
    </div>
  );
}

function Row({ k, children }: { k: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <span className="shrink-0 text-neutral-500 dark:text-neutral-400">{k}</span>
      <span className="min-w-0 truncate text-right font-medium">{children}</span>
    </div>
  );
}

function Cell({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-baseline gap-1.5 rounded-md bg-neutral-100 px-2 py-1 dark:bg-white/10">
      <span className="text-neutral-500 dark:text-neutral-400">{k}</span>
      <span className="font-medium">{v}</span>
    </div>
  );
}

const KIND_GLYPH: Record<Reading["kind"], string> = { Text: "T", Frame: "#", Image: "▣", Icon: "◇", Button: "▭", Link: "↗" };

export function DesignPanel({ info, pinned, measuring, coarse }: { info: Reading | null; pinned: boolean; measuring: boolean; coarse: boolean }) {
  if (!info) {
    return (
      <div className="px-3 py-2.5">
        <div className="font-semibold">Design inspect</div>
        <div className="mt-0.5 text-neutral-500 dark:text-neutral-400">
          {coarse ? "Tap a layer. Tap another to measure. Esc to leave." : "Point at a layer. Click to select, then point at another to measure. Esc to leave."}
        </div>
      </div>
    );
  }

  const t = info.text;
  const padding = shorthand(info.padding.t, info.padding.r, info.padding.b, info.padding.l);
  const hasEffects = !!(info.radius || info.shadow || info.opacity < 1);
  const hasFill = !!(t?.color || info.ownFill);

  return (
    <>
      <div className="flex items-center gap-2 px-3 py-2">
        <span
          aria-hidden="true"
          className="grid h-5 w-5 shrink-0 place-items-center rounded text-[11px] font-semibold"
          style={{ background: "rgba(13,153,255,0.14)", color: "#0969C0" }}
        >
          {KIND_GLYPH[info.kind]}
        </span>
        <span className="min-w-0 flex-1 truncate font-semibold">{info.name}</span>
        <span className="shrink-0 text-neutral-500 dark:text-neutral-400">{info.kind}</span>
      </div>

      <Section title="Layout">
        <div className="grid grid-cols-2 gap-1">
          <Cell k="X" v={fmt(info.pos.x)} />
          <Cell k="Y" v={fmt(info.pos.y)} />
          <Cell k="W" v={fmt(info.rect.w)} />
          <Cell k="H" v={fmt(info.rect.h)} />
        </div>
        {info.layout && (
          <Row k="Auto layout">
            {info.layout.mode}
            {info.layout.gap ? ` · gap ${info.layout.gap}` : ""}
          </Row>
        )}
        {padding && <Row k="Padding">{padding}</Row>}
      </Section>

      {t && (
        <Section title="Typography">
          <Row k="Font">{t.family}</Row>
          <Row k="Style">
            {t.weightName}
            {t.italic ? " Italic" : ""}
          </Row>
          <Row k="Size">{fmt(t.size)}</Row>
          <Row k="Line height">{t.lineHeight === null ? "Auto" : `${fmt(t.lineHeight)}${t.leadingPct ? ` · ${t.leadingPct}%` : ""}`}</Row>
          <Row k="Letter spacing">{t.spacingPct}</Row>
          {t.align && <Row k="Align">{t.align}</Row>}
          {t.transform && <Row k="Case">{t.transform}</Row>}
          {t.decoration && <Row k="Decoration">{t.decoration}</Row>}
        </Section>
      )}

      {hasFill && (
        <Section title="Fill">
          {t?.color && (
            <Row k="Text">
              <Swatch color={t.color} />
              {t.color}
            </Row>
          )}
          {info.ownFill && (
            <Row k="Background">
              <Swatch color={info.ownFill} />
              {info.ownFill}
            </Row>
          )}
        </Section>
      )}

      {info.stroke && (
        <Section title="Stroke">
          <Row k="Border">
            <Swatch color={info.stroke.color} />
            {info.stroke.color} · {info.stroke.width}
          </Row>
        </Section>
      )}

      {hasEffects && (
        <Section title="Effects">
          {info.radius && <Row k="Corner radius">{info.radius}</Row>}
          {info.shadow && <Row k="Drop shadow">{info.shadow}</Row>}
          {info.opacity < 1 && <Row k="Opacity">{fmt(info.opacity * 100)}%</Row>}
        </Section>
      )}

      <div className="border-t border-neutral-200 px-3 py-1.5 text-[10px] text-neutral-500 dark:border-white/10 dark:text-neutral-400">
        {pinned
          ? measuring
            ? "Red lines show the distance between the two."
            : coarse
              ? "Selected. Tap another to measure. Tap this again to let go."
              : "Selected. Point at another to measure. Click this again to let go."
          : coarse
            ? "Tap to select."
            : "Click to select."}
      </div>
    </>
  );
}
