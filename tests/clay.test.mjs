import test from "node:test";
import assert from "node:assert/strict";
import { FORMS, GLAZES, LIMITS, LUMP, MAX_H, MAX_R, MIN_H, MIN_R, ROWS, TOP, along, bellyOf, copy, drawPot, drawSide, press, swell, tokensOf } from "../app/lib/clay.ts";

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

test("drawing works at any size", () => {
  for (const [w, h] of [[170, 160], [186, 173], [40, 40]]) {
    for (const { pot: p } of FORMS) {
      const px = new Uint32Array(w * h);
      const scene = { pot: p, spin: 1, glaze: GLAZES[0], under: null, pour: 1, dark: false, top: 8 };
      drawPot(px, w, h, scene);
      assert.ok(px.some(Boolean));
      px.fill(0);
      drawSide(px, w, h, scene, tokensOf(p).curve, 1, 0.5);
      assert.ok(px.some(Boolean));
      assert.equal(px.length, w * h);
    }
  }
});
