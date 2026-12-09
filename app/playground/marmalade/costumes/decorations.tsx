import { m } from "motion/react";
import { swing } from "../presets";
import { around, polar } from "./geometry";
import { fill, stroke, type Paint } from "./paint";
import { Berry, Disc, Part, Slice, Spokes } from "./parts";

// Things you hang: the slice becomes a glass bauble, or wears a wreath.

type Props = { paint: Paint };

/** A glossy red bauble with a gold cap, swinging on its thread as it lands. */
export function Bauble({ paint }: Props) {
  return (
    <m.g style={{ transformBox: "fill-box", transformOrigin: "50% 0%" }} {...swing}>
      <path
        d="M120-46V-84"
        strokeWidth={3}
        strokeLinecap="round"
        style={stroke("costume-thread")}
      />
      <circle cx={120} cy={-34} r={12} fill="none" strokeWidth={7} stroke={paint("gold")} />
      <Disc edge="costume-glass-dark" body={paint("glass")} />
      <Spokes token="costume-spark" width={3} radius={104} opacity={0.35} />
      <circle cx={120} cy={120} r={10} opacity={0.5} style={fill("costume-spark")} />
      <g style={fill("white")}>
        <ellipse cx={78} cy={66} rx={34} ry={18} transform="rotate(-35 78 66)" opacity={0.55} />
        <circle cx={112} cy={44} r={6} opacity={0.7} />
        <ellipse cx={164} cy={196} rx={30} ry={9} transform="rotate(-35 164 196)" opacity={0.12} />
      </g>
      <Part>
        <path d="M94-22H146Q154-22 154-14V4Q120-4 86 4V-14Q86-22 94-22Z" fill={paint("gold")} />
        <path
          d="M103-16V0M120-16V-2M137-16V0"
          strokeWidth={3}
          strokeLinecap="round"
          opacity={0.6}
          style={stroke("costume-gold-line")}
        />
      </Part>
    </m.g>
  );
}

const LEAF_TOKENS = ["festive-green", "costume-leaf", "costume-leaf-dark"];

/** The slice inside a ring of holly leaves and berries, with a gingham bow. */
export function Wreath({ paint }: Props) {
  return (
    <g>
      <Slice paint={paint} radius={118} />
      {around(40, 116).map(({ degrees }, i) => {
        const [x, y] = polar(degrees, 116 + (i % 2 ? 6 : -4));
        const turn = degrees + 90 + (i % 2 ? 25 : -25);
        return (
          <ellipse
            key={degrees}
            cx={x}
            cy={y}
            rx={21}
            ry={9}
            transform={`rotate(${turn} ${x} ${y})`}
            style={fill(LEAF_TOKENS[i % 3] ?? "festive-green")}
          />
        );
      })}
      {[30, 150, 210, 330].map((degrees) => {
        const [x, y] = polar(degrees, 117);
        return (
          <g key={degrees}>
            <Berry x={x} y={y} r={6.5} paint={paint} />
            <Berry x={x + 9} y={y - 6} r={6.5} paint={paint} />
            <Berry x={x + 8} y={y + 7} r={6.5} paint={paint} />
          </g>
        );
      })}
      <Part from="top">
        <path
          d="M120 236C96 210 66 214 72 240C76 260 100 256 120 236ZM120 236C144 210 174 214 168 240C164 260 140 256 120 236Z"
          fill={paint("scarf")}
        />
        <path
          d="M113 240L96 282L110 276L118 290L122 244ZM127 240L144 282L130 276L122 290L118 244Z"
          fill={paint("scarf")}
        />
        <circle cx={120} cy={237} r={12} style={fill("festive-red")} />
      </Part>
    </g>
  );
}
