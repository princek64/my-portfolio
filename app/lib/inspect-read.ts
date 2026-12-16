import {
  emSpacing,
  fmt,
  pctLeading,
  pctSpacing,
  prettyFamily,
  px,
  shorthand,
  toHex,
  weightName,
  type Rect,
} from "./inspect";

/**
 * Reads one element's real, computed CSS into the facts both Inspect lenses show.
 * Nothing here is typed in by hand: change the page's CSS and the numbers change.
 */

export type Sides = { t: number; r: number; b: number; l: number };

export type Reading = {
  rect: Rect;
  margin: Sides;
  border: Sides;
  padding: Sides;
  tag: string;
  id: string;
  classes: string;
  /** "main › div › p" */
  path: string;
  /** tag#id, the short label */
  label: string;
  /** What a design tool would call the layer: the words for text, otherwise what it is. */
  name: string;
  kind: "Text" | "Frame" | "Image" | "Icon" | "Button" | "Link";
  /** Position inside its parent, like X / Y in a design tool. */
  pos: { x: number; y: number };
  layout: null | { mode: "Horizontal" | "Vertical" | "Grid"; gap: string | null };
  text: null | {
    family: string;
    weight: string;
    weightName: string;
    size: number;
    lineHeight: number | null;
    leadingPct: number | null;
    spacingEm: string | null;
    spacingPct: string;
    spacingPx: string | null;
    color: string | null;
    align: string | null;
    transform: string | null;
    decoration: string | null;
    italic: boolean;
  };
  /** The background this sits on, whoever paints it. */
  fill: string | null;
  /** The background this element paints itself. */
  ownFill: string | null;
  stroke: null | { color: string; width: string };
  radius: string | null;
  shadow: string | null;
  opacity: number;
  /** The computed declarations worth showing in the Code lens. */
  css: [string, string][];
};

const n = (v: string) => parseFloat(v) || 0;
const sides = (cs: CSSStyleDeclaration, p: "margin" | "padding"): Sides => ({
  t: n(cs[`${p}Top`]),
  r: n(cs[`${p}Right`]),
  b: n(cs[`${p}Bottom`]),
  l: n(cs[`${p}Left`]),
});

const trim = (s: string, max: number) => (s.length > max ? `${s.slice(0, max - 1).trimEnd()}…` : s);

function kindOf(el: Element, ownText: boolean): Reading["kind"] {
  const t = el.tagName.toLowerCase();
  if (t === "img" || t === "picture" || t === "video" || t === "canvas") return "Image";
  if (t === "svg" || el instanceof SVGElement) return "Icon";
  if (t === "button") return "Button";
  if (t === "a") return "Link";
  return ownText ? "Text" : "Frame";
}

function nameOf(el: Element, kind: Reading["kind"], ownText: boolean): string {
  if (ownText) {
    const words = Array.from(el.childNodes)
      .filter((c) => c.nodeType === 3)
      .map((c) => c.textContent ?? "")
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();
    if (words) return trim(words, 26);
  }
  if (el instanceof HTMLImageElement && el.alt) return trim(el.alt, 26);
  const aria = el.getAttribute("aria-label");
  if (aria) return trim(aria, 26);
  const t = el.tagName.toLowerCase();
  if (/^h[1-6]$/.test(t)) return "Heading";
  if (t === "nav") return "Navigation";
  if (t === "header") return "Header";
  if (t === "footer") return "Footer";
  if (t === "main") return "Page";
  if (t === "section") return "Section";
  if (t === "ul" || t === "ol") return "List";
  if (t === "li") return "List item";
  return kind;
}

function pathOf(el: Element): string {
  const parts: string[] = [];
  for (let e: Element | null = el; e && e.tagName !== "BODY" && parts.length < 4; e = e.parentElement) {
    const first = (e.getAttribute("class") ?? "").trim().split(/\s+/)[0];
    parts.unshift(e.tagName.toLowerCase() + (first && first.length <= 18 && !/[\[\]:]/.test(first) ? `.${first}` : ""));
    if (e.tagName === "MAIN") break;
  }
  return parts.join(" › ");
}

const radiusOf = (cs: CSSStyleDeclaration): string | null => {
  const v = [cs.borderTopLeftRadius, cs.borderTopRightRadius, cs.borderBottomRightRadius, cs.borderBottomLeftRadius].map((s) =>
    s.endsWith("%") ? s : fmt(n(s)),
  );
  if (v.every((s) => s === "0")) return null;
  const same = v.every((s) => s === v[0]);
  return same ? v[0] : v.join(" ");
};

function shadowOf(cs: CSSStyleDeclaration): string | null {
  const s = cs.boxShadow;
  if (!s || s === "none") return null;
  // "rgba(0, 0, 0, 0.1) 0px 1px 2px 0px" -> "0 1 2 · #000 10%"
  const m = s.match(/^(rgba?\([^)]*\))\s+(-?[\d.]+)px\s+(-?[\d.]+)px\s+(-?[\d.]+)px(?:\s+(-?[\d.]+)px)?/);
  if (!m) return null;
  const color = toHex(m[1]);
  return `${fmt(+m[2])} ${fmt(+m[3])} ${fmt(+m[4])}${color ? ` · ${color}` : ""}`;
}

export function read(el: Element): Reading {
  const r = el.getBoundingClientRect();
  const cs = getComputedStyle(el);
  const ownText = Array.from(el.childNodes).some((c) => c.nodeType === 3 && (c.textContent ?? "").trim() !== "");
  const kind = kindOf(el, ownText);

  let fill: string | null = null;
  for (let e: Element | null = el; e && !fill; e = e.parentElement) fill = toHex(getComputedStyle(e).backgroundColor);
  const ownFill = toHex(cs.backgroundColor);

  const parent = el.parentElement;
  const pr = parent ? parent.getBoundingClientRect() : r;

  const border: Sides = { t: n(cs.borderTopWidth), r: n(cs.borderRightWidth), b: n(cs.borderBottomWidth), l: n(cs.borderLeftWidth) };
  const margin = sides(cs, "margin");
  const padding = sides(cs, "padding");

  const fontSize = n(cs.fontSize);
  const lh = px(cs.lineHeight);
  const text: Reading["text"] = ownText
    ? {
        family: prettyFamily(cs.fontFamily),
        weight: cs.fontWeight,
        weightName: weightName(cs.fontWeight),
        size: fontSize,
        lineHeight: lh === null ? null : Math.round(lh * 100) / 100,
        leadingPct: pctLeading(cs.lineHeight, fontSize),
        spacingEm: emSpacing(cs.letterSpacing, fontSize),
        spacingPct: pctSpacing(cs.letterSpacing, fontSize),
        spacingPx: cs.letterSpacing === "normal" || Math.abs(parseFloat(cs.letterSpacing)) < 0.005 ? null : `${fmt(parseFloat(cs.letterSpacing))}px`,
        color: toHex(cs.color),
        align: cs.textAlign === "start" || cs.textAlign === "left" ? null : cs.textAlign,
        transform: cs.textTransform === "none" ? null : cs.textTransform,
        decoration: cs.textDecorationLine === "none" ? null : cs.textDecorationLine,
        italic: cs.fontStyle === "italic",
      }
    : null;

  const flex = cs.display === "flex" || cs.display === "inline-flex";
  const grid = cs.display === "grid" || cs.display === "inline-grid";
  const gapRaw = flex || grid ? (cs.rowGap === cs.columnGap ? cs.columnGap : `${cs.rowGap} ${cs.columnGap}`) : null;
  const gap = gapRaw && gapRaw !== "normal" && parseFloat(gapRaw) ? gapRaw.split(" ").map((g) => fmt(n(g))).join(" ") : null;
  const layout: Reading["layout"] = flex
    ? { mode: cs.flexDirection.startsWith("column") ? "Vertical" : "Horizontal", gap }
    : grid
      ? { mode: "Grid", gap }
      : null;

  const bw = Math.max(border.t, border.r, border.b, border.l);
  const stroke = bw > 0 && cs.borderTopStyle !== "none" ? { color: toHex(cs.borderTopColor) ?? "transparent", width: fmt(bw) } : null;
  const opacity = parseFloat(cs.opacity);

  // The declarations a developer would look for, only the ones that aren't the browser's default.
  const css: [string, string][] = [];
  css.push(["display", cs.display]);
  if (text) {
    css.push(["font", `${cs.fontWeight} ${fmt(fontSize)}px/${lh === null ? "normal" : `${fmt(lh)}px`} "${text.family}"`]);
    if (text.spacingPx) css.push(["letter-spacing", text.spacingPx]);
    if (text.color) css.push(["color", text.color]);
    if (text.align) css.push(["text-align", text.align]);
    if (text.transform) css.push(["text-transform", text.transform]);
    if (text.decoration) css.push(["text-decoration", text.decoration]);
  }
  if (ownFill) css.push(["background", ownFill]);
  const m = shorthand(margin.t, margin.r, margin.b, margin.l);
  const p = shorthand(padding.t, padding.r, padding.b, padding.l);
  if (m) css.push(["margin", m.split(" ").map((v) => `${v}px`).join(" ")]);
  if (p) css.push(["padding", p.split(" ").map((v) => `${v}px`).join(" ")]);
  if (stroke) css.push(["border", `${stroke.width}px solid ${stroke.color}`]);
  const radius = radiusOf(cs);
  if (radius) css.push(["border-radius", radius.split(" ").map((v) => (v.endsWith("%") ? v : `${v}px`)).join(" ")]);
  if (flex) css.push(["flex-direction", cs.flexDirection]);
  if (layout?.gap) css.push(["gap", layout.gap.split(" ").map((v) => `${v}px`).join(" ")]);
  const shadow = shadowOf(cs);
  if (shadow) css.push(["box-shadow", shadow]);
  if (opacity < 1) css.push(["opacity", fmt(opacity)]);
  css.push(["width", `${fmt(r.width)}px`], ["height", `${fmt(r.height)}px`]);

  return {
    rect: { x: r.left, y: r.top, w: r.width, h: r.height },
    margin,
    border,
    padding,
    tag: el.tagName.toLowerCase(),
    id: el.id,
    classes: (el.getAttribute("class") ?? "").replace(/\s+/g, " ").trim(),
    path: pathOf(el),
    label: el.tagName.toLowerCase() + (el.id ? `#${el.id}` : ""),
    name: nameOf(el, kind, ownText),
    kind,
    pos: { x: r.left - pr.left, y: r.top - pr.top },
    layout,
    text,
    fill,
    ownFill,
    stroke,
    radius,
    shadow,
    opacity,
    css,
  };
}

/** The same spec as a sentence, read out when someone tabs to something. */
export function sentence(rd: Reading, lens: "design" | "code"): string {
  const w = fmt(rd.rect.w);
  const h = fmt(rd.rect.h);
  const parts: string[] = [];
  if (lens === "design") {
    parts.push(`${rd.kind} layer, ${rd.name}. ${w} by ${h} pixels.`);
    if (rd.text) {
      parts.push(
        `${rd.text.family} ${rd.text.weightName}, size ${fmt(rd.text.size)}${rd.text.lineHeight ? `, line height ${fmt(rd.text.lineHeight)}` : ""}, letter spacing ${rd.text.spacingPct}.`,
      );
      if (rd.text.color) parts.push(`Text fill ${rd.text.color}.`);
    }
    if (rd.ownFill) parts.push(`Fill ${rd.ownFill}.`);
    if (rd.layout) parts.push(`Auto layout, ${rd.layout.mode.toLowerCase()}${rd.layout.gap ? `, gap ${rd.layout.gap}` : ""}.`);
  } else {
    parts.push(`${rd.label} element, ${w} by ${h} pixels.`);
    if (rd.text) {
      parts.push(`font ${rd.text.weight} ${fmt(rd.text.size)} pixels, ${rd.text.family}${rd.text.spacingPx ? `, letter spacing ${rd.text.spacingPx}` : ""}.`);
      if (rd.text.color) parts.push(`color ${rd.text.color}.`);
    }
    if (rd.ownFill) parts.push(`background ${rd.ownFill}.`);
  }
  const m = shorthand(rd.margin.t, rd.margin.r, rd.margin.b, rd.margin.l);
  const pd = shorthand(rd.padding.t, rd.padding.r, rd.padding.b, rd.padding.l);
  if (m) parts.push(`Margin ${m}.`);
  if (pd) parts.push(`Padding ${pd}.`);
  return parts.join(" ");
}
