/**
 * Small helpers for Inspect mode: they turn the browser's real computed CSS
 * into the short, readable spec shown for whatever you point at.
 */

const FAMILY_NAMES: Record<string, string> = {
  pixelify: "Pixelify Sans",
  spacegrotesk: "Space Grotesk",
  geistmono: "Geist Mono",
};

/** "__spaceGrotesk_e44081, __spaceGrotesk_Fallback_e44081" -> "Space Grotesk" */
export function prettyFamily(css: string): string {
  const first = css.split(",")[0]?.trim().replace(/^["']|["']$/g, "") ?? "";
  const m = first.match(/^__(.+?)_[0-9a-f]{6}$/i);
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
