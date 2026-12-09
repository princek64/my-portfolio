import type { ReactNode } from "react";
import { m } from "motion/react";
import { costumePart } from "../presets";
import { COVER, LEAF, specks, spokeEnds } from "./geometry";
import { fill, stroke, type Paint } from "./paint";

// Parts shared by the costumes. Every costume keeps the slice's eight spokes
// somewhere (cut into pastry, glinting in glass), so it's still our slice.

/** The slice's eight spokes, drawn in a costume's own material. */
export function Spokes({
  token,
  width,
  radius = 106,
  opacity = 1,
}: {
  token: string;
  width: number;
  radius?: number;
  opacity?: number;
}) {
  return (
    <g opacity={opacity} style={stroke(token)} strokeWidth={width} strokeLinecap="round">
      {spokeEnds(radius).map(([x, y]) => (
        <line key={`${x}${y}`} x1={120} y1={120} x2={x} y2={y} />
      ))}
    </g>
  );
}

/**
 * The slice's gingham, spokes and centre, running right to the costume's
 * edge: no white rim, so nothing of the logo's white shows round a costume
 * (Prince, 09/11).
 */
export function Slice({ paint, radius = COVER }: { paint: Paint; radius?: number }) {
  return (
    <g>
      <circle cx={120} cy={120} r={radius} fill={paint("gingham")} />
      <Spokes token="white" width={8} radius={radius - 6} />
      <circle cx={120} cy={120} r={13} style={fill("costume-slice")} />
    </g>
  );
}

/** A costume's base: a disc of its material over the logo's slice and rim. */
export function Disc({ edge, body }: { edge: string; body: string }) {
  return (
    <>
      <circle cx={120} cy={120} r={COVER} style={fill(edge)} />
      <circle cx={120} cy={120} r={COVER - 6} fill={body} />
    </>
  );
}

/** Two round eyes with a glint, for the faces. */
export function Eyes({ y }: { y: number }) {
  return (
    <g>
      {[96, 144].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy={y} rx={9} ry={11} style={fill("costume-coal")} />
          <circle cx={x + 3} cy={y - 4} r={3.2} style={fill("white")} />
        </g>
      ))}
    </g>
  );
}

/** A berry with a glint. */
export function Berry({ x, y, r = 8, paint }: { x: number; y: number; r?: number; paint: Paint }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={paint("berry")} />
      <circle cx={x - r * 0.3} cy={y - r * 0.38} r={r * 0.28} opacity={0.8} style={fill("white")} />
    </g>
  );
}

/** A sprig of holly: two leaves and three berries. */
export function Sprig({ x, y, paint }: { x: number; y: number; paint: Paint }) {
  return (
    <g>
      {[-160, -20].map((angle) => (
        <path
          key={angle}
          d={LEAF}
          transform={`translate(${x} ${y}) rotate(${angle}) scale(1.15)`}
          fill={paint("leaf")}
        />
      ))}
      {[
        [0, -2],
        [11, -9],
        [10, 5],
      ].map(([dx = 0, dy = 0]) => (
        <Berry key={`${dx}${dy}`} x={x + dx} y={y + dy} paint={paint} />
      ))}
    </g>
  );
}

/** Specks scattered over the slice: currants, crumbs, icing sugar. */
export function Specks({
  count,
  size,
  within,
  seed,
  token,
  opacity = 1,
}: {
  count: number;
  size: [number, number];
  within: number;
  seed: number;
  token: string;
  opacity?: number;
}) {
  return (
    <g opacity={opacity} style={fill(token)}>
      {specks(count, size, within, seed).map(({ x, y, r }) => (
        <circle key={`${x}${y}`} cx={x} cy={y} r={r} />
      ))}
    </g>
  );
}

/**
 * A part that grows out of the slice as the flip lands: a hat or antlers grow
 * up from their base, a beard, scarf or bow down from where it hangs.
 */
export function Part({
  children,
  delay = 0,
  from = "base",
}: {
  children: ReactNode;
  delay?: number;
  from?: "base" | "top";
}) {
  const transformOrigin = from === "base" ? "50% 100%" : "50% 0%";
  return (
    <m.g style={{ transformBox: "fill-box", transformOrigin }} {...costumePart(delay)}>
      {children}
    </m.g>
  );
}
