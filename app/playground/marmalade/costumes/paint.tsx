import type { CSSProperties } from "react";

// The costumes' paints: soft gradients that give each material its volume
// (glass, fur, snow, pastry) and the gingham check of the slice and its
// scarf and bow. Colours are the --costume-* tokens in globals.css; SVG
// attributes can't read CSS variables, so stops and fills set them as style.

/** A token as a fill (or any other paint property). */
export const fill = (token: string): CSSProperties => ({ fill: `var(--${token})` });
export const stroke = (token: string): CSSProperties => ({ stroke: `var(--${token})` });

type Stop = [offset: number, token: string];

const RADIAL = {
  glass: {
    at: [34, 30, 80],
    stops: [
      [0, "costume-glass-light"],
      [0.45, "festive-red"],
      [1, "costume-glass-dark"],
    ],
  },
  pudding: {
    at: [40, 45, 70],
    stops: [
      [0, "costume-pudding-light"],
      [1, "costume-pudding-dark"],
    ],
  },
  berry: {
    at: [35, 30, 70],
    stops: [
      [0, "costume-berry-light"],
      [1, "costume-berry-dark"],
    ],
  },
  fur: {
    at: [45, 40, 70],
    stops: [
      [0, "costume-fur-light"],
      [1, "costume-fur-dark"],
    ],
  },
  snow: {
    at: [40, 35, 75],
    stops: [
      [0, "white"],
      [0.7, "costume-snow-mid"],
      [1, "costume-snow-edge"],
    ],
  },
  pastry: {
    at: [45, 40, 70],
    stops: [
      [0, "costume-pastry-light"],
      [1, "costume-pastry-dark"],
    ],
  },
  santa: {
    at: [40, 30, 80],
    stops: [
      [0, "costume-santa-light"],
      [1, "costume-santa-dark"],
    ],
  },
} satisfies Record<string, { at: [number, number, number]; stops: Stop[] }>;

const LINEAR = {
  gold: {
    across: true,
    stops: [
      [0, "costume-gold-dark"],
      [0.35, "costume-gold-light"],
      [0.6, "costume-gold"],
      [1, "costume-gold-dark"],
    ],
  },
  custard: {
    across: false,
    stops: [
      [0, "costume-custard-light"],
      [1, "costume-custard"],
    ],
  },
  leaf: {
    across: true,
    stops: [
      [0, "costume-leaf-light"],
      [1, "costume-leaf-dark"],
    ],
  },
  carrot: {
    across: true,
    stops: [
      [0, "costume-carrot-light"],
      [1, "costume-carrot"],
    ],
  },
  beard: {
    across: false,
    stops: [
      [0, "white"],
      [1, "costume-beard-shade"],
    ],
  },
} satisfies Record<string, { across: boolean; stops: Stop[] }>;

const CHECKS = { gingham: ["costume-slice", 18, 0.72], scarf: ["festive-red", 16, 0.8] } as const;

export type PaintName = keyof typeof RADIAL | keyof typeof LINEAR | keyof typeof CHECKS;

/** Each costume drawing gets its own ids, so two logos on a page never share a gradient. */
export const paintUrl = (id: string) => (name: PaintName) => `url(#${id}-${name})`;
export type Paint = ReturnType<typeof paintUrl>;

const stops = (list: Stop[]) =>
  list.map(([offset, token]) => (
    <stop key={offset} offset={offset} style={{ stopColor: `var(--${token})` }} />
  ));

export function PaintDefs({ id }: { id: string }) {
  return (
    <defs>
      {Object.entries(RADIAL).map(([name, { at, stops: list }]) => (
        <radialGradient
          key={name}
          id={`${id}-${name}`}
          cx={`${at[0]}%`}
          cy={`${at[1]}%`}
          r={`${at[2]}%`}
        >
          {stops(list)}
        </radialGradient>
      ))}
      {Object.entries(LINEAR).map(([name, { across, stops: list }]) => (
        <linearGradient key={name} id={`${id}-${name}`} x2={across ? 1 : 0} y2={across ? 0 : 1}>
          {stops(list)}
        </linearGradient>
      ))}
      {Object.entries(CHECKS).map(([name, [token, size, opacity]]) => (
        <pattern
          key={name}
          id={`${id}-${name}`}
          width={size}
          height={size}
          patternUnits="userSpaceOnUse"
        >
          <rect width={size} height={size} style={fill("white")} />
          <rect width={size / 2} height={size} opacity={opacity} style={fill(token)} />
          <rect width={size} height={size / 2} opacity={opacity} style={fill(token)} />
        </pattern>
      ))}
    </defs>
  );
}
