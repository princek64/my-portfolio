// Run with: npm test
//
// The Photos page shows the Pexels photos listed by hand in PHOTO_IDS (app/lib/pexels.ts).
// A repeated ID would put the same photo on the page twice and break the grid's keys.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../app/lib/pexels.ts", import.meta.url), "utf8");
const block = src.match(/const PHOTO_IDS = \[([\s\S]*?)\];/)?.[1] ?? "";
const ids = [...block.matchAll(/\d+/g)].map((m) => Number(m[0]));

test("PHOTO_IDS has photo numbers in it", () => {
  assert.ok(ids.length > 0, "could not read PHOTO_IDS");
  assert.ok(ids.every((n) => Number.isInteger(n) && n > 0));
});

test("no Pexels photo is listed twice", () => {
  const seen = new Set();
  const repeats = ids.filter((n) => (seen.has(n) ? true : (seen.add(n), false)));
  assert.deepEqual(repeats, []);
});
