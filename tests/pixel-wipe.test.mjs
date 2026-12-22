// Run with: npm test
//
// The theme switch: a pixel sun and moon, and a wipe that spreads the new theme in square pixels.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CELL, ICON_FRAMES, ICON_PATHS, MOON, STEPS, SUN, pixelWipe } from "../app/lib/pixel-wipe.ts";

/** The strips in a clip path, as { x, y, w }. Throws on anything that is not a whole-pixel strip. */
const strips = (path, cell = CELL) => {
  const found = [...path.matchAll(/M(-?\d+) (-?\d+)h(\d+)v(\d+)h-(\d+)z/g)].map((m) => m.slice(1).map(Number));
  assert.equal(found.map(([x, y, w, h, b]) => `M${x} ${y}h${w}v${h}h-${b}z`).join(""), path, "only whole-pixel strips");
  return found.map(([x, y, w, h, back]) => {
    assert.equal(h, cell);
    assert.equal(back, w);
    return { x, y, w };
  });
};
const cells = (path, cell = CELL) => {
  const set = new Set();
  for (const s of strips(path, cell)) for (let x = s.x; x < s.x + s.w; x += cell) set.add(`${x},${s.y}`);
  return set;
};
// The button on a laptop, on a phone's menu, and in a corner of an odd-sized window.
const SCREENS = [[944, 72, 1280, 720], [40, 560, 390, 844], [0, 0, 777, 333], [2559.5, 1439.25, 2560, 1440]];

test("every icon frame is 9 by 9, from a sun to a moon", () => {
  for (const f of ICON_FRAMES) {
    assert.equal(f.length, 9);
    for (const row of f) assert.match(row, /^[.#]{9}$/);
  }
  assert.equal(ICON_PATHS.length, ICON_FRAMES.length);
  assert.equal(ICON_FRAMES[SUN][0], "....#....");
  assert.equal(ICON_FRAMES[MOON][4][8], ".", "the moon is open on the right");
});

test("the last step covers the whole screen", () => {
  for (const [x, y, w, h] of SCREENS) {
    const last = cells(pixelWipe(x, y, w, h).at(-1));
    const xs = [...last].map((c) => +c.split(",")[0]);
    const ys = [...last].map((c) => +c.split(",")[1]);
    const [l, t, r, b] = [Math.min(...xs), Math.min(...ys), Math.max(...xs) + CELL, Math.max(...ys) + CELL];
    assert.ok(l <= 0 && t <= 0 && r >= w && b >= h, `${w}x${h}`);
    assert.equal(last.size, ((r - l) / CELL) * ((b - t) / CELL), `no holes at ${w}x${h}`);
  }
});

test("it only ever grows, and it starts at the button", () => {
  for (const [x, y, w, h] of SCREENS) {
    const steps = pixelWipe(x, y, w, h);
    assert.equal(steps.length, STEPS);
    let before = new Set();
    for (const s of steps) {
      const now = s === "M0 0h0v0z" ? new Set() : cells(s);
      for (const c of before) assert.ok(now.has(c), "a flipped square never flips back");
      before = now;
    }
    const first = cells(steps.find((s) => s !== "M0 0h0v0z"));
    for (const c of first) {
      const [cx, cy] = c.split(",").map((n) => +n + CELL / 2);
      assert.ok(Math.hypot(cx - x, cy - y) < Math.hypot(w, h) * 0.25, "the first squares are near the button");
    }
  }
});

test("the switch still changes theme at once for people who ask for less motion", () => {
  const src = readFileSync(new URL("../app/components/theme-switch.tsx", import.meta.url), "utf8");
  assert.match(src, /prefers-reduced-motion: reduce/);
  assert.match(src, /if \(!doc\.startViewTransition \|\| reduce\) \{\s*apply\(\);\s*return;/);
});
