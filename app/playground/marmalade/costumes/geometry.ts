// Shapes for the slice's costumes, in the slice's 240 × 240 box: the same box
// as Marmalade_slice.png, centre 120,120, radius 120. A costume covers the
// logo's slice and its rim (radius 127); hats, antlers and threads reach
// outside the box, so the SVG is overflow-visible.

/** The radius that covers the logo's slice and its grey rim. */
export const COVER = 127;

/** A point at `degrees` (0 = right, 90 = down) and `radius` from the centre. */
export function polar(degrees: number, radius: number): [number, number] {
  const a = (degrees * Math.PI) / 180;
  return [120 + radius * Math.cos(a), 120 + radius * Math.sin(a)];
}

/** The ends of the slice's eight spokes, at `radius`. */
export const spokeEnds = (radius: number) =>
  Array.from({ length: 8 }, (_, i) => polar(i * 45 + 22.5, radius));

/**
 * Specks scattered over the slice (currants, sugar): seeded, so they land in
 * the same places on the server and in the browser, and on every visit.
 */
export function specks(count: number, size: [number, number], within: number, seed: number) {
  let s = seed;
  const next = () => (s = (s * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: count }, () => {
    const [x, y] = polar(next() * 360, Math.sqrt(next()) * within);
    return { x, y, r: size[0] + next() * (size[1] - size[0]) };
  });
}

/** Points round a circle, for scalloped pastry and wreath leaves. */
export const around = (count: number, radius: number) =>
  Array.from({ length: count }, (_, i) => {
    const degrees = (i * 360) / count;
    const [x, y] = polar(degrees, radius);
    return { x, y, degrees };
  });

/** A five-pointed star, as a path. */
export function star(outer: number, inner: number) {
  const points = Array.from({ length: 10 }, (_, i) => {
    const [x, y] = polar(-90 + i * 36, i % 2 ? inner : outer);
    return `${x.toFixed(1)} ${y.toFixed(1)}`;
  });
  return `M${points.join("L")}Z`;
}

/** Holly leaf, base at 0,0, pointing along +x, 48 long. */
export const LEAF =
  "M0 0C5-7 10-12 15-8C17-15 24-17 26-10C30-15 37-14 38-8C43-8 47-4 48 0C47 4 43 8 38 8C37 14 30 15 26 10C24 17 17 15 15 8C10 12 5 7 0 0Z";

/** Custard poured over the top of the pudding, drips and all. */
export const CUSTARD =
  "M8 72A122 122 0 0 1 232 72C234 86 222 94 214 84C206 74 198 80 197 94C196 112 178 112 177 94C176 80 166 76 158 86C150 96 140 92 138 82C135 70 124 70 120 84C116 100 98 102 97 84C96 72 86 68 78 80C70 92 58 90 56 78C54 66 44 66 38 78C32 92 14 92 8 72Z";

/** Antler as one round-capped line: the left one; the right is its mirror. */
export const ANTLER = "M82 38C74 14 62-6 44-22M64 4C68-14 76-26 90-34M52-10C38-14 24-10 12 0";

/** Mirrors a drawing left to right, for the second antler, ear or eye. */
export const MIRROR = "translate(240 0) scale(-1 1)";
