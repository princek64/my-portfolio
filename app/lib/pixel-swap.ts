// The profile photo's hover: one photo breaks into pixels and settles into another. No React and
// no DOM in here, so tests/pixel-swap.test.mjs can check it on its own.

/** The photo's width and height (css px). */
export const PHOTO = 160;
/** The photo changes in squares of this size (css px). It is also the biggest pixel. */
export const BLOCK = 16;
/** The pixel sizes on the way, smallest first. Each is twice the one before, so they fit inside each other. */
export const PIXELS = [4, 8, 16];
/** How much of the photo is changing at once, as a share of the distance the wave travels. */
const BAND = 0.6;

export type Look = { photo: 0 | 1; pixel: number }; // pixel 0 is the sharp photo

/** What a square looks like when it is q of the way (0 to 1) from photo 0 to photo 1. */
export function lookAt(q: number): Look {
  if (q <= 0) return { photo: 0, pixel: 0 };
  if (q >= 1) return { photo: 1, pixel: 0 };
  // Pixels double in size up to the middle, the photo changes there, then they halve again.
  const n = PIXELS.length;
  const step = Math.min(n * 2 - 1, Math.floor(q * n * 2));
  return step < n ? { photo: 0, pixel: PIXELS[step] } : { photo: 1, pixel: PIXELS[n * 2 - 1 - step] };
}

export type Square = { x: number; y: number; far: number };

/** Every square, with how far it is from (x, y): 0 at that point, 1 at the far side of the round photo. */
export function squaresFrom(x: number, y: number): Square[] {
  const middle = PHOTO / 2;
  const furthest = Math.hypot(x - middle, y - middle) + middle;
  const squares: Square[] = [];
  for (let top = 0; top < PHOTO; top += BLOCK) {
    for (let left = 0; left < PHOTO; left += BLOCK) {
      const away = Math.hypot(left + BLOCK / 2 - x, top + BLOCK / 2 - y);
      squares.push({ x: left, y: top, far: Math.min(1, away / furthest) });
    }
  }
  return squares;
}

/** How far a square has got when the whole change is p of the way (0 to 1). */
export function progressAt(p: number, far: number) {
  return Math.min(1, Math.max(0, (p * (1 + BAND) - far) / BAND));
}
