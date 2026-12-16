import type { Rect } from "app/lib/inspect";
import type { Sides } from "app/lib/inspect-read";

/** Small shared pieces for the two Inspect lenses. */

export const zero: Sides = { t: 0, r: 0, b: 0, l: 0 };
export const atLeastZero = (s: Sides): Sides => ({
  t: Math.max(0, s.t),
  r: Math.max(0, s.r),
  b: Math.max(0, s.b),
  l: Math.max(0, s.l),
});
export const grow = (r: Rect, s: Sides): Rect => ({ x: r.x - s.l, y: r.y - s.t, w: r.w + s.l + s.r, h: r.h + s.t + s.b });
export const shrink = (r: Rect, s: Sides): Rect => ({
  x: r.x + s.l,
  y: r.y + s.t,
  w: Math.max(0, r.w - s.l - s.r),
  h: Math.max(0, r.h - s.t - s.b),
});
export const box = (r: Rect) => `M${r.x} ${r.y}h${r.w}v${r.h}h${-r.w}z`;
export const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), Math.max(lo, hi));

/** A small colour chip. Takes "#171717" or "#171717 50%". */
export function Swatch({ color }: { color: string }) {
  return (
    <i
      aria-hidden="true"
      className="mr-1.5 inline-block h-2.5 w-2.5 shrink-0 rounded-[2px] border border-black/20 align-[-1px] dark:border-white/30"
      style={{ background: color.split(" ")[0] }}
    />
  );
}
