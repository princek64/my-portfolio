// The theme switch's pixel art and its wipe. No React and no DOM in here, so tests/pixel-wipe.test.mjs
// can check it on its own.

/** The icon on a 9 by 9 grid, from sun to moon: the rays pull in, the disc fills, then a bite makes the moon. */
export const ICON_FRAMES = [
  ["....#....", ".#.....#.", "...###...", "..#####..", "#.#####.#", "..#####..", "...###...", ".#.....#.", "....#...."],
  [".........", "....#....", "...###...", "..#####..", ".#######.", "..#####..", "...###...", "....#....", "........."],
  [".........", "...###...", "..#####..", ".#######.", ".#######.", ".#######.", "..#####..", "...###...", "........."],
  ["...###...", ".######..", ".######..", "#########", "#########", "#########", ".#######.", ".#######.", "...###..."],
  ["...#.....", ".###.....", ".###.....", "#####....", "######...", "#########", ".#######.", ".#######.", "...###..."],
  ["...#.....", ".##......", ".##......", "###......", "###......", "####....#", ".#######.", ".#######.", "...###..."],
];
export const SUN = 0;
export const MOON = ICON_FRAMES.length - 1;

/** One SVG path per frame, a unit square for each filled cell. */
export const ICON_PATHS = ICON_FRAMES.map((rows) =>
  rows.map((row, y) => row.split("").map((cell, x) => (cell === "#" ? `M${x} ${y}h1v1h-1z` : "")).join("")).join(""),
);

/** The size of a wipe pixel (css px). */
export const CELL = 20;
/** How many steps the wipe takes. Few enough to look like frames of an old game. */
export const STEPS = 20;
/** How much of the wipe's radius is broken up into the dither pattern, from 0 (a hard edge) to 1. */
const EDGE = 0.3;

// The classic 8 by 8 ordered dither: 0 to 63, spread as evenly as possible.
const BAYER = [
  0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26,
  12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22,
  3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25,
  15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21,
];

/**
 * The wipe, as one clip path per step. Each square of the screen gets a moment to flip: later the
 * further it is from (x, y), nudged by the dither pattern so the edge breaks up. A step's path holds
 * every square that has flipped by then. Squares side by side are joined into one strip, which keeps
 * the paths short and leaves no hairlines between them.
 */
export function pixelWipe(x: number, y: number, width: number, height: number, cell = CELL, steps = STEPS): string[] {
  // Line the grid up with the starting point, on whole pixels, from just off the top left corner.
  const left = (Math.round(x - cell / 2) % cell) - cell;
  const top = (Math.round(y - cell / 2) % cell) - cell;
  const cols = Math.ceil((width - left) / cell);
  const rows = Math.ceil((height - top) / cell);
  const furthest = Math.hypot(Math.max(x, width - x) + cell, Math.max(y, height - y) + cell);

  const flipsAt = new Float32Array(cols * rows);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const distance = Math.hypot(left + (c + 0.5) * cell - x, top + (r + 0.5) * cell - y) / furthest;
      const dither = (BAYER[(r % 8) * 8 + (c % 8)] + 0.5) / 64;
      flipsAt[r * cols + c] = distance * (1 - EDGE) + dither * EDGE;
    }
  }

  const paths: string[] = [];
  for (let step = 1; step <= steps; step++) {
    const now = 1 - Math.pow(1 - step / steps, 1.5); // quick at first, then easing out
    let path = "";
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (flipsAt[r * cols + c] > now) continue;
        const from = c;
        while (c < cols && flipsAt[r * cols + c] <= now) c++;
        const w = (c - from) * cell;
        path += `M${left + from * cell} ${top + r * cell}h${w}v${cell}h${-w}z`;
      }
    }
    paths.push(path || "M0 0h0v0z");
  }
  return paths;
}
