// Run with: npm test
//
// The numbers behind the photo lightbox: where a photo sits when it is open, how it squeezes back
// into its grid tile, and when a drag counts as "close" or "next photo".
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  CLOSE_DISTANCE,
  dragLook,
  fitPhoto,
  shouldClose,
  shouldTurn,
  sideDrag,
  tilePose,
} from "../app/lib/lightbox-math.ts";

const phone = { width: 390, height: 844, top: 56, bottom: 76, sideGap: 0 };
const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 0.001, `${msg}: ${a} vs ${b}`);

test("a tall photo fills the width of a phone and sits in the middle of the free area", () => {
  const f = fitPhoto({ w: 825, h: 1100 }, phone);
  near(f.width, 390, "width");
  near(f.height, 520, "height");
  near(f.left, 0, "left");
  near(f.top, 56 + (844 - 56 - 76 - 520) / 2, "top");
});

test("a wide photo is limited by the width, a very tall one by the height", () => {
  const wide = fitPhoto({ w: 1600, h: 900 }, phone);
  near(wide.width, 390, "wide width");
  near(wide.height, 390 * (900 / 1600), "wide height");
  const tall = fitPhoto({ w: 500, h: 2000 }, phone);
  near(tall.height, 844 - 56 - 76, "tall height");
  near(tall.width, (844 - 56 - 76) / 4, "tall width");
});

test("the side gap on a computer keeps the photo away from the arrow buttons", () => {
  const f = fitPhoto({ w: 1600, h: 900 }, { width: 1280, height: 800, top: 56, bottom: 76, sideGap: 80 });
  assert.ok(f.left >= 80 - 0.001 && f.left + f.width <= 1280 - 80 + 0.001);
});

test("the tile pose is the same middle square the grid tile shows", () => {
  const open = { left: 0, top: 152, width: 390, height: 520 };
  const tile = { left: 200, top: 350, width: 175, height: 175 };
  const t = tilePose(tile, open, 8);
  near(t.scale, 175 / 390, "scale"); // the short side of the photo becomes the tile's width
  near(t.insetX, 0, "no crop sideways");
  near(t.insetY, (520 - 390) / 2, "crop top and bottom");
  near(t.dx, 200 + 87.5 - 195, "moves its centre to the tile's centre (x)");
  near(t.dy, 350 + 87.5 - (152 + 260), "moves its centre to the tile's centre (y)");
  near(t.radius * t.scale, 8, "corner radius still looks like 8px once scaled");
});

test("a landscape photo is cropped sideways, not top and bottom", () => {
  const t = tilePose({ left: 0, top: 0, width: 100, height: 100 }, { left: 0, top: 0, width: 390, height: 220 }, 8);
  near(t.insetX, (390 - 220) / 2, "crop sideways");
  near(t.insetY, 0, "no crop vertically");
  near(t.scale, 100 / 220, "scale");
});

test("up or down closes after 110px, or on a fast flick", () => {
  assert.equal(shouldClose(CLOSE_DISTANCE + 1, 0), true);
  assert.equal(shouldClose(-(CLOSE_DISTANCE + 1), 0), true);
  assert.equal(shouldClose(40, 0.2), false);
  assert.equal(shouldClose(-30, -0.8), true);
});

test("sideways turns after a fifth of the screen, or on a fast flick in the same direction", () => {
  assert.equal(shouldTurn(-80, 0, 390), true);
  assert.equal(shouldTurn(-60, 0, 390), false);
  assert.equal(shouldTurn(-30, -0.6, 390), true);
  assert.equal(shouldTurn(-30, 0.6, 390), false); // flicking back the other way does not count
});

test("the first and last photo push back, a third of the way", () => {
  assert.equal(sideDrag(100, false), 100);
  near(sideDrag(100, true), 30, "edge");
});

test("dragging fades the background, then the controls, and shrinks the photo a little", () => {
  const none = dragLook(0);
  assert.deepEqual(none, { backdrop: 1, chrome: 1, scale: 1 });
  const far = dragLook(-600);
  assert.equal(far.backdrop, 0);
  assert.equal(far.chrome, 0);
  near(far.scale, 0.8, "never shrinks past 80%");
  assert.ok(dragLook(60).chrome < dragLook(60).backdrop, "controls fade before the background does");
});
