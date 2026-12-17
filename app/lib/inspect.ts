/**
 * Small helpers for Inspect mode: they turn the browser's real computed CSS
 * into the short, readable spec shown for whatever you point at.
 */

const FAMILY_NAMES: Record<string, string> = {
  pixelify: "Pixelify Sans",
  spacegrotesk: "Space Grotesk",
  geistmono: "Geist Mono",
};

/**
 * next/font names a family differently per Next version, so both are read:
 * "__spaceGrotesk_e44081, __spaceGrotesk_Fallback_e44081" (Next 14) and
 * "spaceGrotesk, "spaceGrotesk Fallback"" (Next 16) both give "Space Grotesk".
 */
export function prettyFamily(css: string): string {
  const first = css.split(",")[0]?.trim().replace(/^["']|["']$/g, "") ?? "";
  const m = first.match(/^(?:__)?([A-Za-z][A-Za-z0-9]*?)(?:_[0-9a-f]{6})?$/);
  if (m) {
    const known = FAMILY_NAMES[m[1].toLowerCase()];
    if (known) return known;
    return m[1].replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^./, (c) => c.toUpperCase());
  }
  return first || "default";
}

const hex2 = (n: number) => Math.round(Math.min(255, Math.max(0, n))).toString(16).padStart(2, "0");

/**
 * "rgb(23, 23, 23)" -> "#171717". Semi-see-through colours keep their opacity
 * ("#171717 50%"). Fully see-through gives null.
 */
export function toHex(css: string): string | null {
  const m = css.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+%?))?\s*\)$/i);
  if (!m) return null;
  let a = 1;
  if (m[4] !== undefined) a = m[4].endsWith("%") ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
  if (a === 0) return null;
  const hex = `#${hex2(+m[1])}${hex2(+m[2])}${hex2(+m[3])}`;
  const short = /^#(.)\1(.)\2(.)\3$/.test(hex) ? `#${hex[1]}${hex[3]}${hex[5]}` : hex;
  return a < 1 ? `${short} ${Math.round(a * 100)}%` : short;
}

const num = (n: number) => String(Math.round(n * 100) / 100);

/** CSS-style shorthand for four sides: "0", "8", "4 8" or "1 2 3 4". Null if all zero. */
export function shorthand(t: number, r: number, b: number, l: number): string | null {
  if (!t && !r && !b && !l) return null;
  if (t === r && r === b && b === l) return num(t);
  if (t === b && r === l) return `${num(t)} ${num(r)}`;
  return `${num(t)} ${num(r)} ${num(b)} ${num(l)}`;
}

/** Letter spacing as em, like a design tool shows it. "-1.68px" at 48px -> "-0.035em". */
export function emSpacing(letterSpacing: string, fontSizePx: number): string | null {
  if (letterSpacing === "normal") return null;
  const px = parseFloat(letterSpacing);
  if (!Number.isFinite(px) || !fontSizePx || Math.abs(px) < 0.005) return null;
  // Three decimals, because designers set things like -0.035em.
  return `${Math.round((px / fontSizePx) * 1000) / 1000}em`;
}

/** "48.96px" -> 48.96, "normal" -> null */
export function px(v: string): number | null {
  const n = parseFloat(v);
  return v.endsWith("px") && Number.isFinite(n) ? n : null;
}

/** "48 / 49" style size and line height. */
export function sizeAndLeading(fontSize: string, lineHeight: string): string {
  const s = px(fontSize);
  const l = px(lineHeight);
  return s === null ? fontSize : l === null ? `${num(s)}` : `${num(s)} / ${num(Math.round(l * 10) / 10)}`;
}

// ---- Design lens helpers (names and numbers the way Figma shows them)

const WEIGHT_NAMES: Record<number, string> = {
  100: "Thin",
  200: "ExtraLight",
  300: "Light",
  400: "Regular",
  500: "Medium",
  600: "SemiBold",
  700: "Bold",
  800: "ExtraBold",
  900: "Black",
};

/** 600 -> "SemiBold" */
export function weightName(weight: string | number): string {
  const w = Math.round(Number(weight) / 100) * 100;
  return WEIGHT_NAMES[w] ?? String(weight);
}

/** A number with at most two decimals and no trailing zeros: 221.484375 -> "221.48", 49 -> "49". */
export function fmt(v: number): string {
  return String(Math.round(v * 100) / 100);
}

/** Letter spacing as a percent of the font size, like Figma. "-1.68px" at 48px -> "-3.5%". */
export function pctSpacing(letterSpacing: string, fontSizePx: number): string {
  if (letterSpacing === "normal") return "0%";
  const p = parseFloat(letterSpacing);
  if (!Number.isFinite(p) || !fontSizePx) return "0%";
  const v = Math.round((p / fontSizePx) * 10000) / 100;
  return `${v === 0 ? 0 : v}%`;
}

/** Line height as a percent of the font size. 49px at 48px -> 102. Null for "normal". */
export function pctLeading(lineHeight: string, fontSizePx: number): number | null {
  const l = px(lineHeight);
  return l === null || !fontSizePx ? null : Math.round((l / fontSizePx) * 100);
}

// ---- Redlines: the distance lines between two boxes

export type Rect = { x: number; y: number; w: number; h: number };
export type Gap = {
  kind: "h" | "v";
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  value: number;
  /** A dashed line that ties the measured line back to the box it is measuring to. */
  guide?: { x1: number; y1: number; x2: number; y2: number };
};

const EPS = 0.5;
const holds = (o: Rect, i: Rect) =>
  i.x >= o.x - EPS && i.y >= o.y - EPS && i.x + i.w <= o.x + o.w + EPS && i.y + i.h <= o.y + o.h + EPS;

/**
 * The distances a design tool draws between two boxes.
 * One inside the other: how far each of its four sides is from the outer edge.
 * Side by side or stacked: the gap. Corner to corner: both gaps, tied together with dashed guides.
 * Boxes that overlap without one containing the other have no clean distance, so none is drawn.
 */
export function gaps(a: Rect, b: Rect): Gap[] {
  const out: Gap[] = [];
  const outer = holds(a, b) ? a : holds(b, a) ? b : null;
  const inner = outer === a ? b : outer === b ? a : null;

  if (outer && inner) {
    const cx = inner.x + inner.w / 2;
    const cy = inner.y + inner.h / 2;
    const left = inner.x - outer.x;
    const right = outer.x + outer.w - (inner.x + inner.w);
    const top = inner.y - outer.y;
    const bottom = outer.y + outer.h - (inner.y + inner.h);
    if (left > EPS) out.push({ kind: "h", x1: outer.x, y1: cy, x2: inner.x, y2: cy, value: left });
    if (right > EPS) out.push({ kind: "h", x1: inner.x + inner.w, y1: cy, x2: outer.x + outer.w, y2: cy, value: right });
    if (top > EPS) out.push({ kind: "v", x1: cx, y1: outer.y, x2: cx, y2: inner.y, value: top });
    if (bottom > EPS) out.push({ kind: "v", x1: cx, y1: inner.y + inner.h, x2: cx, y2: outer.y + outer.h, value: bottom });
    return out;
  }

  const ax2 = a.x + a.w;
  const ay2 = a.y + a.h;
  const bx2 = b.x + b.w;
  const by2 = b.y + b.h;
  const xOver = Math.min(ax2, bx2) - Math.max(a.x, b.x);
  const yOver = Math.min(ay2, by2) - Math.max(a.y, b.y);

  const aLeft = ax2 <= b.x + EPS && a.x < b.x;
  const aRight = bx2 <= a.x + EPS && b.x < a.x;
  const aAbove = ay2 <= b.y + EPS && a.y < b.y;
  const aBelow = by2 <= a.y + EPS && b.y < a.y;

  if (aLeft || aRight) {
    const x1 = aLeft ? ax2 : a.x;
    const x2 = aLeft ? b.x : bx2;
    const value = Math.abs(x2 - x1);
    if (value > EPS) {
      if (yOver > 0) {
        const y = Math.max(a.y, b.y) + yOver / 2;
        out.push({ kind: "h", x1, y1: y, x2, y2: y, value });
      } else {
        const y = a.y + a.h / 2;
        const edge = aBelow ? by2 : b.y;
        out.push({ kind: "h", x1, y1: y, x2, y2: y, value, guide: { x1: x2, y1: y, x2, y2: edge } });
      }
    }
  }
  if (aAbove || aBelow) {
    const y1 = aAbove ? ay2 : a.y;
    const y2 = aAbove ? b.y : by2;
    const value = Math.abs(y2 - y1);
    if (value > EPS) {
      if (xOver > 0) {
        const x = Math.max(a.x, b.x) + xOver / 2;
        out.push({ kind: "v", x1: x, y1, x2: x, y2, value });
      } else {
        const x = a.x + a.w / 2;
        const edge = aRight ? bx2 : b.x;
        out.push({ kind: "v", x1: x, y1, x2: x, y2, value, guide: { x1: x, y1: y2, x2: edge, y2 } });
      }
    }
  }
  return out;
}
