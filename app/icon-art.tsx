import { ImageResponse } from "next/og";

// The tab icon: a pixel P on a dark tile, drawn on a 16 by 16 grid.
// In December the P wears a Santa hat. On 1 January it goes back to the crown by itself,
// because the icon is drawn when it is asked for, not saved as a file.

type Cell = [x: number, y: number, w: number, h: number];

const row = (y: number, from: number, to: number): Cell => [from, y, to - from + 1, 1];

// The rest of the year the P wears the same crown as the i in the navbar.
const CROWNED_P: Cell[] = [
  row(5, 3, 11),
  row(6, 3, 12),
  row(7, 3, 4), row(7, 11, 12),
  row(8, 3, 4), row(8, 11, 12),
  row(9, 3, 12),
  row(10, 3, 11),
  ...[11, 12, 13, 14].map((y) => row(y, 3, 4)),
];

const CROWN: Cell[] = [
  row(1, 3, 3), row(1, 7, 8), row(1, 12, 12),
  row(2, 3, 4), row(2, 6, 9), row(2, 11, 12),
  row(3, 3, 12),
];

// The December version is drawn on single pixels so the hat has room above the P.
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

const BLUE = "#47a3f3";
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
  const p = hat ? WITH_HAT_P : CROWNED_P;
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
        {!hat && CROWN.map((c, i) => square(c, BLUE, `c${i}`))}
        {hat && square(BLUE_PIXEL, BLUE, "b")}
      </div>
    ),
    { width: px, height: px },
  );
}
