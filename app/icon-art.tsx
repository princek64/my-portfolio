import { ImageResponse } from "next/og";

// The tab icon: a pixel P on a dark tile, drawn on a 16 by 16 grid.
// In December the P wears a Santa hat. On 1 January it goes back to the plain P by itself,
// because the icon is drawn when it is asked for, not saved as a file.

type Cell = [x: number, y: number, w: number, h: number];

const bar = (x: number, y: number): Cell => [x, y, 2, 2];

const PLAIN: Cell[] = [
  ...[3, 5, 7, 9].map((x) => bar(x, 1)),
  bar(3, 3), bar(11, 3),
  bar(3, 5), bar(11, 5),
  ...[3, 5, 7, 9].map((x) => bar(x, 7)),
  bar(3, 9), bar(3, 11), bar(3, 13),
];

// The December version is drawn on single pixels so the hat has room above the P.
const row = (y: number, from: number, to: number): Cell => [from, y, to - from + 1, 1];

const WITH_HAT_P: Cell[] = [
  row(4, 3, 11),
  row(5, 3, 12),
  row(6, 3, 4), row(6, 11, 12),
  row(7, 3, 4), row(7, 11, 12),
  row(8, 3, 12),
  row(9, 3, 11),
  ...[10, 11, 12, 13, 14].map((y) => row(y, 3, 4)),
];

const HAT_RED: Cell[] = [row(0, 5, 7), row(1, 4, 9), row(2, 3, 9)];
const HAT_WHITE: Cell[] = [[10, 1, 2, 2], row(3, 2, 11)];

const BLUE_PIXEL: Cell = [11, 13, 2, 2];

export function santaSeason(now = new Date()) {
  return now.getUTCMonth() === 11; // December, back to normal on 1 January
}

export function iconResponse(px: number, { pad = 0, round = 0, tile = false } = {}) {
  const hat = santaSeason();
  const art = px - pad * 2;
  const u = art / 16;
  const square = (c: Cell, color: string, key: string) => (
    <div
      key={key}
      style={{
        position: "absolute",
        left: pad + c[0] * u,
        top: pad + c[1] * u,
        width: c[2] * u,
        height: c[3] * u,
        background: color,
      }}
    />
  );
  const p = hat ? WITH_HAT_P : PLAIN;
  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          position: "relative",
          width: px,
          height: px,
          background: "#121212",
          borderRadius: tile ? 0 : round * (px / 16),
        }}
      >
        {p.map((c, i) => square(c, "#ffffff", `p${i}`))}
        {hat && HAT_RED.map((c, i) => square(c, "#d8322f", `r${i}`))}
        {hat && HAT_WHITE.map((c, i) => square(c, "#ffffff", `w${i}`))}
        {square(BLUE_PIXEL, "#47a3f3", "b")}
      </div>
    ),
    { width: px, height: px },
  );
}
