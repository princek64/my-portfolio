// Run with: npm test
//
// Next reads `export const revalidate = <number>` as a plain number at build time, so it can't be
// shared through an import. These tests read the files and check the numbers stay in step.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");

/** The number in `export const revalidate = 123;` or null if the file has none. */
function pageRevalidate(file) {
  const m = read(file).match(/^export const revalidate\s*=\s*([0-9_]+)\s*;/m);
  return m ? Number(m[1].replaceAll("_", "")) : null;
}

/** The seconds in `next: { revalidate: 60 * 60 * 24 }`. Only digits and * are allowed, so nothing can run. */
function fetchRevalidate(file) {
  const m = read(file).match(/next:\s*\{\s*revalidate:\s*([0-9*\s]+?)\s*\}/);
  if (!m) return null;
  assert.match(m[1], /^[0-9*\s]+$/);
  return m[1].split("*").reduce((total, n) => total * Number(n.trim()), 1);
}

function* sourceFiles(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) yield* sourceFiles(path);
    else if (/\.(ts|tsx)$/.test(name)) yield path;
  }
}

test("/photos is saved for as long as the Pexels data is cached", () => {
  const page = pageRevalidate("app/photos/page.tsx");
  const data = fetchRevalidate("app/lib/pexels.ts");
  assert.equal(typeof page, "number", "app/photos/page.tsx needs `export const revalidate = <seconds>;`");
  assert.equal(typeof data, "number", "app/lib/pexels.ts needs `next: { revalidate: <seconds> }` on its fetch");
  assert.equal(page, data, `page says ${page}s but the data is cached for ${data}s`);
});

const ICON_FILES = ["app/icon.tsx", "app/apple-icon.tsx", "app/favicon.ico/route.tsx"];

test("the three icon files use the same revalidate number", () => {
  const numbers = ICON_FILES.map(pageRevalidate);
  numbers.forEach((n, i) => assert.equal(typeof n, "number", `${ICON_FILES[i]} needs \`export const revalidate = <seconds>;\``));
  assert.equal(new Set(numbers).size, 1, `the icon files disagree: ${JSON.stringify(Object.fromEntries(ICON_FILES.map((f, i) => [f, numbers[i]])))}`);
});

test("the icon is redrawn at least once an hour, so the December hat goes on 1 January", () => {
  const [seconds] = ICON_FILES.map(pageRevalidate);
  assert.ok(seconds > 0 && seconds <= 3600, `revalidate is ${seconds}s; more than an hour would leave the hat up after 1 January`);
});

test("the hat is on for December and off for every other month", () => {
  const src = read("app/icon-art.tsx");
  const m = src.match(/export function santaSeason\(now = new Date\(\)\) \{([\s\S]*?)\n\}/);
  assert.ok(m, "santaSeason() not found in app/icon-art.tsx");
  const santaSeason = new Function("now", m[1].replace(/^\s*return\s/m, "return "));
  const on = (iso) => santaSeason(new Date(iso));
  assert.equal(on("2026-11-30T23:59:59Z"), false);
  assert.equal(on("2026-12-01T00:00:00Z"), true);
  assert.equal(on("2026-12-31T23:59:59Z"), true);
  assert.equal(on("2027-01-01T00:00:00Z"), false);
});

test("nothing in app/ is forced to be built on every visit", () => {
  const offenders = [];
  for (const file of sourceFiles(new URL("../app", import.meta.url).pathname)) {
    if (/force-dynamic|revalidate\s*=\s*0\b/.test(readFileSync(file, "utf8"))) offenders.push(file.split("/app/")[1]);
  }
  assert.deepEqual(offenders, [], "these are built on every visit; save them with `revalidate` instead");
});
