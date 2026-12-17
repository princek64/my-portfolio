// Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { prettyFamily, toHex, shorthand, emSpacing, weightName, pctSpacing, fmt } from "../app/lib/inspect.ts";

test("font names read the same under Next 14 and Next 16", () => {
  // Next 14 hashes the family name, Next 16 does not
  assert.equal(prettyFamily('__spaceGrotesk_e44081, __spaceGrotesk_Fallback_e44081'), "Space Grotesk");
  assert.equal(prettyFamily('spaceGrotesk, "spaceGrotesk Fallback"'), "Space Grotesk");
  assert.equal(prettyFamily("__pixelify_1a8418, monospace"), "Pixelify Sans");
  assert.equal(prettyFamily('pixelify, "pixelify Fallback", GeistMono, ui-monospace'), "Pixelify Sans");
  assert.equal(prettyFamily("__GeistMono_c1e5c9"), "Geist Mono");
  assert.equal(prettyFamily('GeistMono, ui-monospace, SFMono-Regular'), "Geist Mono");
});

test("other families are left alone or tidied", () => {
  assert.equal(prettyFamily("Arial, sans-serif"), "Arial");
  assert.equal(prettyFamily('"Helvetica Neue", sans-serif'), "Helvetica Neue");
  assert.equal(prettyFamily("ui-monospace, Menlo"), "ui-monospace");
  assert.equal(prettyFamily("fooBar"), "Foo Bar");
  assert.equal(prettyFamily(""), "default");
});

test("colours, spacing and weights read like a design tool", () => {
  assert.equal(toHex("rgb(23, 23, 23)"), "#171717");
  assert.equal(toHex("rgb(255, 255, 255)"), "#fff");
  assert.equal(toHex("rgba(0, 0, 0, 0)"), null);
  assert.equal(toHex("rgba(23, 23, 23, 0.5)"), "#171717 50%");
  assert.equal(shorthand(8, 16, 8, 16), "8 16");
  assert.equal(shorthand(0, 0, 0, 0), null);
  assert.equal(emSpacing("-1.68px", 48), "-0.035em");
  assert.equal(pctSpacing("-1.68px", 48), "-3.5%");
  assert.equal(weightName("600"), "SemiBold");
  assert.equal(fmt(221.484375), "221.48");
});
