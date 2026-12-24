// Run with: npm test
//
// The profile photo's hover: it breaks into pixels where the pointer came in and settles into a cat.
import { test } from "node:test";
import assert from "node:assert/strict";
import { BLOCK, PHOTO, PIXELS, lookAt, progressAt, squaresFrom } from "../app/lib/pixel-swap.ts";

const POINTS = [[0, 80], [160, 80], [80, 0], [23, 23], [80, 80]];

test("it starts on my photo and ends on the cat, both sharp, from any point", () => {
  for (const [x, y] of POINTS) {
    for (const s of squaresFrom(x, y)) {
      assert.deepEqual(lookAt(progressAt(0, s.far)), { photo: 0, pixel: 0 });
      assert.deepEqual(lookAt(progressAt(1, s.far)), { photo: 1, pixel: 0 });
    }
  }
});

test("pixels grow, the photo changes once at the biggest size, then pixels shrink", () => {
  const seen = [];
  for (let q = 0; q <= 1.0001; q += 0.005) {
    const { photo, pixel } = lookAt(q);
    const key = `${photo}:${pixel}`;
    if (seen.at(-1) !== key) seen.push(key);
  }
  assert.deepEqual(seen, ["0:0", "0:4", "0:8", "0:16", "1:16", "1:8", "1:4", "1:0"]);
});

test("squares cover the photo exactly, and every pixel size fits inside them", () => {
  assert.equal(PHOTO % BLOCK, 0);
  assert.equal(squaresFrom(0, 0).length, (PHOTO / BLOCK) ** 2);
  for (const p of PIXELS) assert.equal(BLOCK % p, 0);
});

test("squares near the pointer change first", () => {
  const squares = squaresFrom(0, 80).sort((a, b) => a.far - b.far);
  assert.ok(progressAt(0.3, squares[0].far) > progressAt(0.3, squares.at(-1).far));
});
