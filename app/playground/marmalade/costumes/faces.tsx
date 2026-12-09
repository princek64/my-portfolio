import { m } from "motion/react";
import { noseGlow } from "../presets";
import { ANTLER, MIRROR, polar } from "./geometry";
import { fill, stroke, type Paint } from "./paint";
import { Berry, Disc, Eyes, Part, Slice, Spokes } from "./parts";

// The costumes with a face: the slice becomes Santa, Rudolph or a snowman.

type Props = { paint: Paint };

/** The slice as Santa's face: a fluffy beard below, a red hat with a white trim above. */
export function Santa({ paint }: Props) {
  return (
    <g>
      <Slice paint={paint} />
      <Eyes y={102} />
      {[74, 166].map((x) => (
        <circle key={x} cx={x} cy={126} r={13} opacity={0.45} style={fill("costume-cheek")} />
      ))}
      <Part from="top">
        <path
          d="M2 128C6 214 66 268 120 270C174 268 234 214 238 128C214 150 178 158 120 158C62 158 26 150 2 128Z"
          fill={paint("beard")}
        />
        <g style={fill("white")}>
          {Array.from({ length: 11 }, (_, i) => {
            const [x, y] = polar(160 - i * 14, 132);
            return <circle key={i} cx={x} cy={y + 8} r={17} />;
          })}
          <path d="M120 146C104 134 82 136 76 150C92 148 104 152 120 156C136 152 148 148 164 150C158 136 136 134 120 146Z" />
        </g>
        <circle cx={120} cy={138} r={10} style={fill("costume-santa-nose")} />
      </Part>
      <Part delay={0.08}>
        <path
          d="M12 64C12-10 70-68 142-66C198-64 238-26 252 26C238 20 226 30 228 64Z"
          fill={paint("santa")}
        />
        <g style={fill("white")}>
          <rect x={2} y={50} width={236} height={28} rx={14} />
          {Array.from({ length: 9 }, (_, i) => (
            <circle key={i} cx={14 + i * 26.5} cy={64} r={15} />
          ))}
          <circle cx={252} cy={30} r={21} />
        </g>
      </Part>
    </g>
  );
}

/** The slice as Rudolph: fur, ears, antlers and the glowing red nose at its centre. */
export function Rudolph({ paint }: Props) {
  const ear = (
    <g>
      <path d="M22 70C-8 52-18 26-10 18C8 22 30 40 40 58Z" style={fill("costume-fur-dark")} />
      <path d="M20 62C2 50-4 36 0 30C10 34 24 44 30 56Z" style={fill("costume-ear-inner")} />
    </g>
  );
  const antler = (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={ANTLER} strokeWidth={19} style={stroke("costume-antler-dark")} />
      <path d={ANTLER} strokeWidth={12} style={stroke("costume-antler")} />
    </g>
  );
  return (
    <g>
      <Part>
        {antler}
        <g transform={MIRROR}>{antler}</g>
      </Part>
      {ear}
      <g transform={MIRROR}>{ear}</g>
      <Disc edge="costume-fur-edge" body={paint("fur")} />
      <Spokes token="costume-fur-dark" width={3} radius={108} opacity={0.3} />
      <ellipse cx={120} cy={160} rx={62} ry={46} style={fill("costume-muzzle")} />
      <Eyes y={98} />
      <m.circle
        cx={120}
        cy={140}
        r={28}
        style={{
          ...fill("costume-nose-glow"),
          transformBox: "fill-box",
          transformOrigin: "50% 50%",
        }}
        {...noseGlow}
      />
      <Berry x={120} y={140} r={27} paint={paint} />
    </g>
  );
}

/** The slice as a snowman: snow, coal eyes, a carrot nose, a scarf and a top hat. */
export function Snowman({ paint }: Props) {
  return (
    <g>
      <Disc edge="costume-snow-edge" body={paint("snow")} />
      <Spokes token="costume-snow-line" width={3} radius={108} opacity={0.55} />
      <Eyes y={92} />
      <path d="M118 112L184 124L118 136Z" fill={paint("carrot")} />
      <path
        d="M140 118l4 6M156 120l3 6"
        strokeWidth={2.5}
        strokeLinecap="round"
        style={stroke("costume-carrot-line")}
      />
      <g style={fill("costume-coal")}>
        {[0, 1, 2, 3, 4].map((i) => (
          <circle key={i} cx={90 + i * 15} cy={166 - Math.abs(i - 2) * 4} r={4.5} />
        ))}
      </g>
      <Part from="top">
        <path d="M16 176Q120 222 224 176L228 204Q120 252 12 204Z" fill={paint("scarf")} />
        <path d="M168 200L198 196L206 262L180 266Z" fill={paint("scarf")} />
      </Part>
      <Part delay={0.08}>
        <g transform="rotate(-12 132 10)">
          <ellipse cx={132} cy={10} rx={64} ry={11} style={fill("costume-top-hat-brim")} />
          <path d="M98 8V-58Q98-66 106-66H158Q166-66 166-58V8Z" style={fill("costume-top-hat")} />
          <rect x={98} y={-12} width={68} height={11} style={fill("festive-red")} />
        </g>
      </Part>
    </g>
  );
}
