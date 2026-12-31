import test from "node:test";
import assert from "node:assert/strict";
import { FOOT, FORMS, GLAZES, LIMITS, LUMP, MAX_H, MAX_R, MIN_H, MIN_R, RIM, ROWS, TALL, TOP, TUBE, along, bellyOf, clamp, copy, press, pull, settle, swell, swellAt, tokensOf } from "../app/lib/clay.ts";
import { SITTING, YAWS, armAt, bodyAt, headAt, mouthOf, onCat, roomFor } from "../app/lib/clay-cat.ts";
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

// ─── The cat ───────────────────────────────────────────────────────────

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

test("the cat stays out of sight until there's a pot, then has a look before it comes up", () => {
  for (let seed = 1; seed < 20; seed++) {
    const life = catLife(dice(seed));
    assert.equal(spend(life, 3000, { place: "in" }), 0);
    assert.ok(!life.out());
    let peeking = 0;
    spend(life, 2500, {}, ({ y, paws }) => {
      if (y > -24 && y < -15) peeking += 16;
      if (y < -8) assert.deepEqual(paws, [0, 0]); // no paws on the rim before its head's out
    });
    assert.ok(peeking > 500 && peeking < 900, `it looked round for ${peeking} ms`);
    assert.ok(Math.abs(life.pose.y) < 2 && life.pose.paws.every((p) => p === 1));
    assert.ok(life.out());
    spend(life, 1000, { place: "in" });
    assert.ok(!life.out());
  }
});

test("the cat nods off, wakes up, and shuts its eyes when it's stroked", () => {
  const life = catLife(dice(3));
  life.sit();
  spend(life, 8000, { bored: true });
  assert.ok(life.asleep() && life.pose.lids > 0.95);
  assert.deepEqual(life.pose.paws, [1, 1]); // it sleeps on its arms, so they stay where they are
  spend(life, 900, { lively: true });
  assert.ok(!life.asleep() && life.pose.lids < 0.3);
  spend(life, 900, { petted: true });
  assert.ok(!life.asleep() && life.pose.lids > 0.95);
});

test("its eyes never rest half open: a blink goes all the way and comes straight back", () => {
  for (const seed of [1, 4, 9]) {
    const life = catLife(dice(seed));
    life.sit();
    let [half, blinks, shut] = [0, 0, false];
    spend(life, 90000, {}, () => {
      const { lids } = life.pose;
      half = lids > 0.2 && lids < 0.8 ? half + 16 : 0;
      assert.ok(half < 450, `half open for ${half} ms`);
      if (lids > 0.9 !== shut && (shut = !shut)) blinks++;
    });
    assert.ok(blinks > 8 && blinks < 30, `${blinks} blinks in a minute and a half`);
  }
});

test("its head never stops halfway between two pictures, where you'd see both", () => {
  const life = catLife(() => 0.5);
  life.sit();
  for (let yaw = -0.8; yaw <= 0.8; yaw += 0.05) {
    for (const pitch of [-0.3, -0.16, -0.14, 0, 0.26, 0.3]) {
      for (const petted of [false, true]) {
        spend(life, 1400, { yaw, pitch, petted, lively: true }); // long enough to settle, even when it's slow and happy
        const { views } = headAt(life.pose);
        assert.equal(Math.max(...views.map(({ much }) => much)), 1, `looking ${yaw}, ${pitch}${petted ? ", stroked" : ""}`);
      }
    }
  }
});

test("whatever happens to it, the cat moves smoothly", () => {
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
    for (const v of [pose.yaw, pose.pitch, pose.roll, pose.lookX, pose.lookY, ...pose.ears, pose.back, pose.breath]) assert.ok(Number.isFinite(v));
    assert.ok(Math.abs(pose.yaw) < 1.3 && Math.abs(pose.pitch) < 0.7 && Math.abs(pose.roll) < 0.6, "its head is on right");
    assert.ok(pose.y > -72 && pose.y < 14 && Math.abs(pose.x) < 7 && Math.abs(pose.stretch) < 0.25, "it's in the pot");
    for (const v of [pose.lids, pose.pupil, ...pose.paws, ...pose.knead]) assert.ok(v >= 0 && v <= 1);
    assert.ok(Math.abs(pose.y - y) < 1 + ms * 0.75, `it jumped from ${y} to ${pose.y} in ${ms} ms`);
    y = pose.y;
  }
});

/** Where everything is when the cat's in some pot. */
function inPot(p, [w, h] = [322, 236]) {
  const spot = standing(w, h, 30, 30);
  return { room: roomFor(spot.reach), mouth: mouthOf(p, spot) };
}
const centre = ({ to }) => [0, 1].map((k) => to.filter((_, i) => i % 2 === k).reduce((n, v) => n + v, 0) / (to.length / 2));

test("the pictures of the head line up, whichever way it's facing", () => {
  for (const yaw of [-0.7, -0.4, -0.1, 0, 0.2, 0.55]) {
    for (const pitch of [-0.25, 0, 0.3]) {
      const { views, eyes } = headAt({ ...SITTING, yaw, pitch, x: 2 });
      assert.ok(views.length > 0 && views.length < 5);
      assert.ok(Math.abs(views.reduce((n, { much }) => n + much, 0) - 1) < 1e-6);
      for (const { to } of views) assert.ok(to.every((v) => Number.isFinite(v) && Math.abs(v) < 70));
      for (const one of views) assert.ok(Math.hypot(...centre(one).map((v, k) => v - centre(views[0])[k])) < 3, `turned ${yaw}, ${pitch}`);
      assert.ok(eyes[0].at[0] < eyes[1].at[0], "its eyes are the right way round");
    }
  }
  // On its way to looking down, the picture with the top of its head on it is there in full, so that's never see-through.
  for (let pitch = -15; pitch <= 0; pitch += 0.5) {
    const { views } = headAt({ ...SITTING, yaw: 0.27, pitch: (pitch * Math.PI) / 180 });
    assert.ok(Math.abs(views.filter(({ view }) => view[1] === 0).reduce((n, { under }) => n + under, 0) - 1) < 1e-6, `looking down ${pitch}`);
  }
  // Turning right moves the face right, and looking up moves it up.
  const at = (change) => headAt({ ...SITTING, ...change }).eyes[1].at;
  assert.ok(at({ yaw: 0.4 })[0] > at({})[0] && at({ pitch: 0.3 })[1] > at({})[1]);
});

test("it leans on the rim of any pot, elbows and all", () => {
  const narrow = pot("Vase");
  const pots = [...FORMS, { name: "A narrow neck", pot: { ...narrow, r: narrow.r.map((r) => r * 0.5) } }];
  for (const { name, pot: p } of pots) {
    const { room, mouth } = inPot(p);
    const [r, h] = [mouth.rim / room.unit, mouth.hole / room.unit];
    const [left, right] = [armAt(SITTING, 0, mouth, room), armAt(SITTING, 1, mouth, room)];
    for (const [x, y] of [[8, -6], [13, 2], [24, 5]]) {
      const [[lx, ly], [rx, ry]] = [left(-x, y), right(x, y)];
      assert.ok(Math.abs(lx + rx) < 1e-9 && Math.abs(ly - ry) < 1e-9, `${name}: both arms do the same`);
      assert.ok(rx > 4 && rx < r + 2, `${name}: its arm is ${rx} out`);
    }
    const toes = right(8, -6)[1];
    assert.ok(toes > -9 && toes < -4, `${name}: its toes are ${toes} from the rim`);
    const [ex, ey] = right(22, 0);
    const clay = (h - Math.sqrt(Math.max(0, r * r - ex * ex))) * 0.2;
    assert.ok(Math.abs(ey - clay) < 2.5, `${name}: its elbow is ${ey - clay} off the clay`);
    assert.ok(bodyAt(SITTING, mouth, room)(20, 0)[0] < h + 1, `${name}: it fits`);
    // The shoulder goes where the chest goes, so there's never a gap between them.
    for (const pose of [SITTING, { ...SITTING, y: -9.5, x: 3 }, { ...SITTING, knead: [0, 1] }]) {
      const [a, b] = [armAt(pose, 1, mouth, room)(18, 15.4), bodyAt(pose, mouth, room)(18, 15.4)];
      assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.01, name);
    }
  }
});

test("you can't squeeze the pot so tight that the cat doesn't fit through", () => {
  for (const { name, pot: ready } of FORMS) {
    for (const row of [TOP, TOP - 4, TOP - 12]) {
      const p = copy(ready);
      for (let i = 0; i < 200; i++) pull(p, row, 0, 0.3);
      assert.ok(p.r[TOP] >= RIM - 1e-9, `${name}, squeezed at row ${row}: the rim is ${p.r[TOP]}`);
      const { room, mouth } = inPot(p);
      assert.ok(mouth.hole / room.unit > 20.5, `${name}: its head is wider than the hole`);
    }
  }
});

test("it never turns so far that part of its face is missing", () => {
  for (const seed of [2, 5]) {
    const life = catLife(dice(seed));
    life.sit();
    const far = (YAWS.at(-1) * Math.PI) / 180 + 0.06;
    for (const yaw of [1.5, -1.5, 0.7, -0.7, 1.5]) spend(life, 1500, { yaw, lively: true }, () => assert.ok(Math.abs(life.pose.yaw) < far, `turned ${life.pose.yaw}`));
    life.shakeOff();
    spend(life, 1500, { yaw: 1.5 }, () => assert.ok(Math.abs(life.pose.yaw) < far, `shook to ${life.pose.yaw}`));
  }
});

test("you can only stroke the cat where the cat is", () => {
  const { room, mouth } = inPot(pot("Vase"));
  const on = (dx, up) => onCat(room, SITTING, mouth, mouth.cx + dx * room.unit, mouth.front - up * room.unit);
  assert.ok(on(0, 34)); // between the eyes
  assert.ok(on(8, -4) && on(-8, -4) && on(20, 5)); // its paws and an elbow
  assert.ok(on(-20, 16)); // a shoulder
  assert.ok(!on(0, -40) && !on(60, 14) && !on(0, 90) && !on(-500, -900));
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
