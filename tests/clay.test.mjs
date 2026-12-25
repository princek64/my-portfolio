import test from "node:test";
import assert from "node:assert/strict";
import { FOOT, FORMS, GLAZES, LIMITS, LUMP, MAX_H, MAX_R, MIN_H, MIN_R, ROWS, TALL, TOP, TUBE, along, bellyOf, clamp, copy, press, pull, settle, swell, swellAt, tokensOf } from "../app/lib/clay.ts";
import { SITTING, drawCat, mouthOf, onCat, putCat, roomFor } from "../app/lib/clay-cat.ts";
import { catLife } from "../app/lib/clay-cat-life.ts";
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

test("holding still doesn't keep moving the clay, even when it can't go as far as your hand", () => {
  const still = (what, hold) => {
    const p = copy(pot("Vase"));
    for (let i = 0; i < 90; i++) hold(p);
    const settled = copy(p);
    for (let i = 0; i < 600; i++) hold(p);
    p.r.forEach((r, i) => assert.ok(Math.abs(r - settled.r[i]) < 0.005, `${what}, row ${i}`));
  };
  for (const [row, r] of [[20, 0.85], [45, 0.2], [4, 0.9], [10, 0.15], [TOP, 0.9]]) still(`${r} at row ${row}`, (p) => pull(p, row, r, 0.15));
  const { r } = pot("Vase");
  const shape = bellyOf(pot("Vase"), 22);
  for (const to of [0.96, 0.14]) {
    still(`the belly at ${to}`, (p) => {
      const now = swellAt(p, 22);
      swell(p, shape, now + (clamp(to - (p.r[22] - now), 0, 0.52) - now) * 0.2);
      settle(p);
    });
  }
  assert.deepEqual(pot("Vase").r, r);
});

test("wet clay won't stick out like a shelf, stand on a thin stem or lie flat on the wheel", () => {
  for (const { name, pot: ready } of [...FORMS, { name: "The lump", pot: LUMP }, { name: "The tube", pot: TUBE }]) {
    const p = copy(ready);
    settle(p);
    p.r.forEach((v, i) => assert.ok(Math.abs(v - ready.r[i]) < 0.001, `${name}, row ${i}`));
  }
  const p = copy(pot("Vase"));
  for (let i = 0; i < 400; i++) {
    p.h = MIN_H + ((i * 7) % 11) / 20;
    for (let k = 0; k < 20; k++) pull(p, (i * 23) % ROWS, ((i * 17) % 12) / 11, 0.2);
    const step = (p.h * TALL) / TOP;
    assert.ok(p.r[0] >= FOOT[0] - 1e-9 && p.r[0] <= FOOT[1] + 1e-9, `the foot is ${p.r[0]}`);
    p.r.forEach((v, row) => {
      assert.ok(v >= 0.28 * Math.max(...p.r.slice(row)), `row ${row} is too thin for what's on it`);
      if (row) assert.ok(Math.abs(v - p.r[row - 1]) < step * 1.6, `row ${row} is a shelf`);
    });
  }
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

// ─── The kitten ───────────────────────────────────────────────────────────

/** The same dice every time. */
const dice = (seed) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
const QUIET = { place: "up", yaw: 0, pitch: 0, lively: false, petted: false, bored: false, dark: false, rim: 180, above: 60 };
const spend = (life, ms, sees, look = () => {}) => {
  let news = 0;
  for (let t = 0; t < ms; t += 16) {
    if (life.live(16, { ...QUIET, ...sees })) news++;
    look(life.pose, t);
  }
  return news;
};

test("the kitten stays out of sight until there's a pot, then has a look before it comes up", () => {
  for (let seed = 1; seed < 20; seed++) {
    const life = catLife(dice(seed));
    assert.equal(spend(life, 3000, { place: "in" }), 0);
    assert.ok(!life.out());
    let peeking = 0;
    spend(life, 2500, {}, ({ y, paws }) => {
      if (y > -13 && y < -5) peeking += 16;
      if (y < -8) assert.deepEqual(paws, [0, 0]); // no paws on the rim before its head's out
    });
    assert.ok(peeking > 500 && peeking < 900, `it looked round for ${peeking} ms`);
    assert.ok(Math.abs(life.pose.y) < 2 && life.pose.paws.every((p) => p === 1));
    assert.ok(life.out());
    spend(life, 1000, { place: "in" });
    assert.ok(!life.out());
  }
});

test("the kitten nods off, wakes up, and shuts its eyes when it's stroked", () => {
  const life = catLife(dice(3));
  life.sit();
  spend(life, 8000, { bored: true });
  assert.ok(life.asleep() && life.pose.lids > 0.95 && !life.pose.happy);
  spend(life, 900, { lively: true });
  assert.ok(!life.asleep() && life.pose.lids < 0.3);
  spend(life, 900, { petted: true });
  assert.ok(!life.asleep() && life.pose.lids > 0.95 && life.pose.happy);
});

test("whatever happens to it, the kitten moves smoothly", () => {
  const random = dice(11);
  const life = catLife(random);
  let sees = QUIET;
  let y = life.pose.y;
  for (let i = 0; i < 9000; i++) {
    if (random() < 0.04) {
      const place = ["in", "peek", "up", "up", "up"][Math.floor(random() * 5)];
      sees = { place, yaw: random() * 3 - 1.5, pitch: random() * 2 - 1, lively: random() < 0.5, petted: random() < 0.2, bored: random() < 0.2, dark: random() < 0.5, rim: 180, above: random() * 60 };
      [life.boop, life.notice, life.shakeOff, () => {}][Math.floor(random() * 4)]();
    }
    const ms = 1 + random() * 49;
    life.live(ms, sees);
    const { pose } = life;
    for (const v of [pose.yaw, pose.pitch, pose.roll, pose.lookX, pose.lookY, ...pose.ears, pose.back, ...pose.drag, ...pose.tail]) assert.ok(Number.isFinite(v));
    assert.ok(Math.abs(pose.yaw) < 1.3 && Math.abs(pose.pitch) < 0.7 && Math.abs(pose.roll) < 0.6, "its head is on right");
    assert.ok(pose.y > -60 && pose.y < 14 && Math.abs(pose.x) < 7 && Math.abs(pose.stretch) < 0.25, "it's in the pot");
    for (const v of [pose.lids, pose.pupil, ...pose.paws]) assert.ok(v >= 0 && v <= 1);
    assert.ok(Math.abs(pose.y - y) < 1 + ms * 0.75, `it jumped from ${y} to ${pose.y} in ${ms} ms`);
    y = pose.y;
  }
});

/** A pot with the kitten in it, and the same without. */
function withKitten(w, h, p, pose, glaze = 0) {
  const spot = standing(w, h, 30, 30);
  const [room, mouth] = [roomFor(spot.reach), mouthOf(p, spot)];
  const pic = new Uint32Array(room.w * room.h);
  const before = new Uint32Array(w * h);
  drawPot(before, w, h, { pot: p, spin: 1, glaze: GLAZES[glaze], under: null, pour: 1, rubbed: 0, wet: 0, rings: 1, open: 1, off: 0, gone: 0, dark: false, spot });
  const after = before.slice();
  drawCat(pic, room, pose, glaze, mouth.hole / room.unit);
  putCat(after, w, h, pic, room, pose, mouth, false);
  return { before, after, room, mouth, pic };
}

test("the pot hides the kitten, all but its paws", () => {
  for (const { name, pot: p } of FORMS) {
    for (const pose of [SITTING, { ...SITTING, y: -8, paws: [0, 0] }]) {
      const { before, after, room, mouth } = withKitten(322, 236, p, pose);
      let seen = 0;
      after.forEach((c, i) => {
        if (c === before[i]) return;
        const [x, y] = [i % 322, Math.floor(i / 322)];
        if (y < mouth.front) return seen++;
        const paw = pose.paws[0] && Math.abs(Math.abs(x + 0.5 - mouth.cx) - Math.min(mouth.hole * 0.8, 11.5 * room.unit)) < 8 * room.unit && y < mouth.front + 9 * room.unit;
        assert.ok(paw, `${name}: there's kitten on the front of the pot at ${x}, ${y}`);
      });
      assert.ok(seen > 300, `${name}: ${seen} pixels of kitten`);
    }
  }
});

test("you can only stroke the kitten where the kitten is", () => {
  const { room, mouth, pic } = withKitten(322, 236, pot("Vase"), SITTING);
  const on = (dx, dy) => onCat(pic, room, SITTING, mouth, mouth.cx + dx, mouth.front + dy);
  assert.ok(on(0, -14 * room.unit)); // between the eyes
  assert.ok(on(11 * room.unit, 2)); // a paw
  assert.ok(!on(0, 40) && !on(60, -14) && !on(0, -80) && !on(-500, 900));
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
    for (const [i, { name, pot: p }] of FORMS.entries()) {
      const [room, mouth] = [roomFor(spot.reach), mouthOf(p, spot)];
      const pic = new Uint32Array(room.w * room.h);
      for (const change of [{}, { lids: 1, happy: true, yaw: -0.6, roll: 0.2 }, { yaw: 0.6, pitch: -0.3, lids: 0.5 }, { y: 9, stretch: 0.14, back: 0.6, paws: [0.4, 0.7] }]) {
        const pose = { ...SITTING, ...change };
        drawn(`the kitten in the ${name}`, (px) => {
          drawPot(px, w, h, { ...scene, pot: p, glaze: GLAZES[i] });
          drawCat(pic, room, pose, i, mouth.hole / room.unit);
          putCat(px, w, h, pic, room, pose, mouth, true, 0);
          putCat(px, w, h, pic, room, pose, mouth, false, 0.5);
        });
      }
    }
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
