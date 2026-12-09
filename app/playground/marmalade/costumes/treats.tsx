import { m } from "motion/react";
import { pour } from "../presets";
import { CUSTARD, around, star } from "./geometry";
import { fill, stroke, type Paint } from "./paint";
import { Disc, Part, Specks, Spokes, Sprig } from "./parts";

// Christmas food: the slice becomes a pudding or a mince pie.

type Props = { paint: Paint };

/** A Christmas pudding: dark and fruity, custard pouring over the top, holly on the crown. */
export function Pudding({ paint }: Props) {
  return (
    <g>
      <Disc edge="costume-pudding-edge" body={paint("pudding")} />
      <Spokes token="costume-currant" width={3} radius={108} opacity={0.35} />
      <Specks count={26} size={[3.5, 6.5]} within={108} seed={7} token="costume-currant" />
      <Specks
        count={18}
        size={[1.5, 2.5]}
        within={108}
        seed={3}
        token="costume-crumb"
        opacity={0.8}
      />
      <m.g style={{ transformBox: "fill-box", transformOrigin: "50% 0%" }} {...pour}>
        <path d={CUSTARD} fill={paint("custard")} />
        <path
          d="M28 46A110 110 0 0 1 120 2"
          fill="none"
          strokeWidth={6}
          strokeLinecap="round"
          opacity={0.7}
          style={stroke("white")}
        />
      </m.g>
      <Part delay={0.2}>
        <Sprig x={112} y={-2} paint={paint} />
      </Part>
    </g>
  );
}

/** A mince pie: a crimped crust with the slice's spokes cut in, a star of filling, a dusting of sugar. */
export function MincePie({ paint }: Props) {
  return (
    <g>
      <g style={fill("costume-pastry-dark")}>
        {around(24, 112).map(({ x, y, degrees }) => (
          <circle key={degrees} cx={x} cy={y} r={15} />
        ))}
      </g>
      <circle cx={120} cy={120} r={112} style={fill("costume-pastry")} />
      <circle cx={120} cy={120} r={102} fill={paint("pastry")} />
      <Spokes token="costume-pastry-cut" width={5} radius={100} opacity={0.7} />
      <Part>
        <path
          d={star(38, 16)}
          strokeWidth={3}
          strokeLinejoin="round"
          style={{ ...fill("costume-mince"), ...stroke("costume-pastry-cut") }}
        />
        <Specks count={8} size={[2.5, 4]} within={20} seed={11} token="costume-fruit" />
      </Part>
      <Specks count={70} size={[0.9, 1.8]} within={104} seed={5} token="white" opacity={0.85} />
    </g>
  );
}
