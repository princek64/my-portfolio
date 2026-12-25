import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { FORMS, GLAZES, LIMITS, LUMP, MAX_H, MAX_R, MIN_H, MIN_R, ROWS, TOP, along, bellyOf, copy, press, swell, tokensOf } from "../app/lib/clay.ts";
import { PICTURE, catLife, drawCat, noseAt, onCat, readCat, sizeFor } from "../app/lib/clay-cat.ts";
import { drawPot, drawWheel, standing } from "../app/lib/clay-paint.ts";
import { LANDS, MADE, STARTS, STEPS, drawBoard, drawLump, drawSplash, drawWire, making, shadeOf } from "../app/lib/clay-raw.ts";
import { drawSide, lying } from "../app/lib/clay-side.ts";

const pot = (name) => FORMS.find((f) => f.name === name).pot;

test("the vase it starts with leaves the site as it was", () => {
  const { corner, type, gap } = tokensOf(pot("Vase"));
  assert.deepEqual({ corner, type, gap }, { corner: 20, type: 64, gap: 80 });
});

test("each shape moves the way its outline says", () => {
  const feel = Object.fromEntries(FORMS.map((f) => [f.name, tokensOf(f.pot).feel]));
  assert.deepEqual(feel, { Vase: "eases out", "Moon jar": "eases in and out", Cylinder: "linear", Bowl: "eases in" });
});

test("easing always starts at 0, ends at 1 and never goes back", () => {
  const odd = copy(LUMP);
  for (let i = 0; i < 400; i++) press(odd, (i * 37) % ROWS, ((i * 13) % 20) / 10 - 0.5, 0.8);
  for (const p of [...FORMS.map((f) => f.pot), LUMP, odd]) {
    const { curve, ease } = tokensOf(p);
    assert.equal(curve[0], 0);
    assert.equal(curve.at(-1), 1);
    curve.forEach((v, i) => i && assert.ok(v >= curve[i - 1], ease));
    assert.match(ease, /^linear\(0, .+, 1\)$/);
    assert.equal(along(curve, 0), 0);
    assert.equal(along(curve, 1), 1);
  }
});

test("clay stays on the wheel however hard you pull", () => {
  const p = copy(pot("Vase"));
  for (let i = 0; i < 300; i++) press(p, i % ROWS, i % 2 ? 40 : -40, 1);
  assert.ok(p.r.every((r) => r >= MIN_R && r <= MAX_R));
  for (const h of [MIN_H, MAX_H]) {
    const t = tokensOf({ ...p, h });
    for (const key of ["corner", "type", "gap"]) assert.ok(t[key] >= LIMITS[key][0] && t[key] <= LIMITS[key][1], key);
  }
});

test("holding still doesn't keep moving the clay", () => {
  const p = copy(pot("Vase"));
  for (let i = 0; i < 60; i++) press(p, 20, 0.85, 0.2);
  const settled = copy(p);
  for (let i = 0; i < 600; i++) press(p, 20, 0.85, 0.2);
  p.r.forEach((r, i) => assert.ok(Math.abs(r - settled.r[i]) < 0.005, `row ${i}`));
});

test("letting the belly out rounds the corners, and taking it in squares them", () => {
  const p = copy(pot("Vase"));
  const { belly } = tokensOf(p);
  const shape = bellyOf(p, belly);
  const corners = [0, 0.1, 0.2, 0.3, 0.4, 0.52].map((full) => {
    swell(p, shape, full);
    return tokensOf(p).corner;
  });
  assert.equal(corners[0], 0);
  assert.equal(corners.at(-1), 36);
  corners.forEach((c, i) => i && assert.ok(c > corners[i - 1], corners.join(" ")));
  assert.equal(tokensOf(pot("Cylinder")).corner, 0);
});

test("a wider rim opens the gaps and a taller pot makes the headline bigger", () => {
  const p = copy(pot("Vase"));
  press(p, TOP, 0.6, 1, 8);
  assert.ok(tokensOf(p).gap > 80);
  assert.equal(tokensOf({ ...p, h: MAX_H }).type, 72);
  assert.equal(tokensOf({ ...p, h: MIN_H }).type, 44);
});

test("every glaze can be read as an accent, in light and in dark", () => {
  const lum = (hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contrast = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
  for (const { name, accent, lit } of GLAZES) {
    assert.ok(contrast(accent, "#ffffff") >= 4.5, `${name} on white`);
    assert.ok(contrast(lit, "#121212") >= 4.5, `${name} on dark`);
    assert.ok(contrast(lit, "#171717") >= 4.5, `${name} under dark text`);
  }
});

// ─── Making it ────────────────────────────────────────────────────────────

test("it goes from a block to a ball to a pot, one step after another", () => {
  STEPS.forEach((_, i) => assert.equal(making(STARTS[i] + 1).step, i));
  for (let ms = 0; ms < LANDS; ms += 20) assert.ok(making(ms).lumps.length > 0, `clay at ${ms} ms`);
  for (let ms = LANDS; ms <= MADE; ms += 20) assert.equal(making(ms).lumps.length, 0, `on the wheel at ${ms} ms`);
  for (const { name, pot: to } of FORMS) assert.deepEqual(making(MADE, to).pot, to, name);
});

test("the clay never jumps while it's being made", () => {
  const far = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));
  let was = making(0);
  for (let ms = 8; ms <= MADE; ms += 8) {
    const now = making(ms);
    if (ms >= LANDS + 8) assert.ok(far([...now.pot.r, now.pot.h], [...was.pot.r, was.pot.h]) < 0.09, `the pot at ${ms} ms`);
    // Pieces come and go when it's cut. The one that gets used is always the first.
    else if (now.lumps.length && was.lumps.length === now.lumps.length) {
      const [a, b] = [was.lumps[0], now.lumps[0]];
      assert.ok(far([...a.core, ...a.at, a.round, a.tall], [...b.core, ...b.at, b.round, b.tall]) < 0.12, `the clay at ${ms} ms`);
    }
    was = now;
  }
});

// ─── The cat ──────────────────────────────────────────────────────────────

/** A stand-in for the photo: a plain gray oval, clear in the corners like the real one. */
const standIn = (size) => {
  const [w, h] = [Math.round(PICTURE.width * size), Math.round(PICTURE.height * size)];
  const rgba = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const inside = (((i % w) / w - 0.5) * 2) ** 2 + ((Math.floor(i / w) / h - 0.5) * 2) ** 2 < 0.9;
    rgba.set([120, 120, 120, inside ? 255 : 0], i * 4);
  }
  return readCat(rgba, w, h, size);
};

test("the cat's picture is the size the code thinks it is, and quick to load", () => {
  const file = readFileSync(new URL("../public/cats/shelf.webp", import.meta.url));
  assert.equal(file.toString("latin1", 12, 16), "VP8X"); // the kind of WebP that can be see-through
  assert.deepEqual([file.readUIntLE(24, 3) + 1, file.readUIntLE(27, 3) + 1], [PICTURE.width, PICTURE.height]);
  assert.ok(file.length < 25_000, `${file.length} bytes`);
});

test("no cat when the browser hands back noise instead of the picture", () => {
  assert.equal(readCat(new Uint8ClampedArray(64).fill(200), 4, 4, 1), null);
});

test("the cat sleeps, wakes up at the thud, and nods off again", () => {
  const { mood, asleep, startle, live } = catLife(() => 0.5);
  const pass = (ms, sees) => {
    for (let t = 0; t < ms; t += 16) {
      live(16, { x: 0, y: 0, petted: false, bored: false, ...sees });
      for (const v of [mood.x, mood.y, mood.tail, mood.paw]) assert.ok(Math.abs(v) <= 1.001);
      for (const v of [mood.breath, mood.lids, mood.flick]) assert.ok(v >= -0.001 && v <= 1.001);
    }
  };
  pass(3000, { bored: true });
  assert.ok(asleep() && mood.lids > 0.95);
  startle();
  pass(400, {});
  assert.ok(!asleep() && mood.lids < 0.1);
  pass(3000, { petted: true });
  assert.ok(!asleep() && mood.lids > 0.95); // its eyes shut when it's stroked
  pass(3000, { bored: true });
  assert.ok(asleep());
});

test("you can only stroke the cat where the cat is", () => {
  const spot = standing(322, 236, 6, 32);
  const cat = standIn(sizeFor(spot.reach));
  const nose = noseAt(spot, cat.size);
  assert.ok(onCat(cat, spot, nose.x, nose.y));
  assert.ok(!onCat(cat, spot, 2, 2));
  assert.ok(!onCat(cat, spot, -50, 1000));
});

// ─── Drawing ──────────────────────────────────────────────────────────────

test("everything can be drawn, in any size", () => {
  for (const [w, h] of [[322, 236], [234, 167], [40, 40], [9, 12]]) {
    const spot = standing(w, h, 6, Math.round(w / 10));
    const drawn = (what, draw) => {
      const px = new Uint32Array(w * h);
      draw(px);
      assert.ok(px.some(Boolean), `${what} at ${w} by ${h}`);
      assert.ok(px.every((p) => !p || p >>> 24 === 255), `${what} has see-through pixels`);
    };
    const scene = { pot: LUMP, spin: 1, glaze: GLAZES[0], under: null, pour: 1, rubbed: 0, wet: 0, rings: 1, open: 1, off: 0, gone: 0, dark: false, spot };
    for (const [i, { name, pot: p }] of FORMS.entries()) {
      drawn(name, (px) => drawPot(px, w, h, { ...scene, pot: p, glaze: GLAZES[i] }));
      drawn(`${name} on its side`, (px) => drawSide(px, w, h, p, GLAZES[i], true, spot, lying(w, h, spot, 10), tokensOf(p).curve, 1, 0.5));
    }
    drawn("the cat", (px) => drawCat(px, w, h, standIn(sizeFor(spot.reach)), catLife().mood, true, spot, null));
    for (let ms = 200; ms < MADE; ms += 240) {
      const now = making(ms);
      drawn(STEPS[now.step].say, (px) => {
        drawBoard(px, w, h, spot, now.lumps, now.wheel, false);
        drawWheel(px, w, h, { ...scene, pot: now.pot, open: now.open, off: now.off, gone: 1 - now.wheel }, now.lumps[0] && shadeOf(now.lumps[0]));
        if (now.wire) drawWire(px, w, h, spot, now.wire, true, false);
        for (const lump of now.lumps) drawLump(px, w, h, spot, lump);
        if (!now.lumps.length) drawPot(px, w, h, { ...scene, pot: now.pot, pour: 0, wet: now.wet, rings: now.rings, open: now.open, off: now.off });
        drawSplash(px, w, h, spot, now.landed);
      });
    }
  }
});
