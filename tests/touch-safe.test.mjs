// Run with: npm test
//
// On an iPhone a tap leaves the element stuck in its hover look until you tap somewhere else.
// The cure is to apply hover styles only on devices that can really hover. These tests keep that true.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");

test("Tailwind applies hover: styles only on devices that can hover", () => {
  assert.match(read("tailwind.config.js"), /hoverOnlyWhenSupported:\s*true/);
});

/** True when the character at `index` sits inside an `@media (hover: hover) { ... }` block. */
function insideHoverMedia(css, index) {
  const stack = [];
  let header = "";
  for (let i = 0; i < index; i++) {
    const ch = css[i];
    if (ch === "{") {
      stack.push(header.trim());
      header = "";
    } else if (ch === "}") {
      stack.pop();
      header = "";
    } else if (ch === ";") {
      header = "";
    } else {
      header += ch;
    }
  }
  return stack.some((h) => /^@media\s*\(\s*hover\s*:\s*hover\s*\)/.test(h));
}

// These two show the "#" link beside a blog heading. Tapping a heading to reveal it is wanted.
const KEEP_ON_TAP = [".anchor:hover", ".prose *:hover > .anchor"];

test("hand-written :hover rules in global.css sit inside @media (hover: hover)", () => {
  // Blank out comments so braces inside them can't confuse the block count. Indexes stay the same.
  const css = read("app/global.css").replace(/\/\*[\s\S]*?\*\//g, (c) => " ".repeat(c.length));
  const loose = [];
  for (const m of css.matchAll(/:hover/g)) {
    const lineStart = css.lastIndexOf("\n", m.index) + 1;
    const lineEnd = css.indexOf("\n", m.index);
    const line = css.slice(lineStart, lineEnd).trim();
    if (KEEP_ON_TAP.some((k) => line.startsWith(k))) continue;
    if (!insideHoverMedia(css, m.index)) loose.push(line);
  }
  assert.deepEqual(loose, [], "wrap these in @media (hover: hover) { ... }");
});

test("the playground text box is 16px on touch screens, so iOS Safari does not zoom in on focus", () => {
  const src = read("app/playground/adaptive-demo.tsx");
  const input = src.match(/<input[\s\S]*?\/>/)?.[0] ?? "";
  assert.match(input, /\[@media\(pointer:coarse\)\]:text-base/);
});
