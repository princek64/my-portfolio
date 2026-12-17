// Run with: npm test
//
// Photos look sharp only if the page asks for a big enough source and a good enough quality.
// These tests keep the three places that decide it in step.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { getPexelsPhotos } from "../app/lib/pexels.ts";

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");

test("the viewer's quality is one next.config.js allows (Next answers 400 for any other)", () => {
  const asked = Number(read("app/components/lightbox.tsx").match(/LIGHTBOX_QUALITY\s*=\s*(\d+)/)?.[1]);
  const allowed = (read("next.config.js").match(/qualities:\s*\[([^\]]*)\]/)?.[1] ?? "").split(",").map((n) => Number(n.trim()));
  assert.ok(asked > 75, "the viewer should ask for more than the default 75");
  assert.ok(allowed.includes(asked), `next.config.js images.qualities (${allowed}) must include ${asked}`);
  assert.ok(allowed.includes(75), "the grid tiles use the default 75");
});

test("Pexels photos use the full-size file, not Pexels' 940x650 'large' copy", async () => {
  const src = {
    original: "https://images.pexels.com/photos/1/pexels-photo-1.jpeg",
    large2x: "https://images.pexels.com/photos/1/pexels-photo-1.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
    large: "https://images.pexels.com/photos/1/pexels-photo-1.jpeg?auto=compress&cs=tinysrgb&h=650&w=940",
  };
  const photo = { id: 1, photographer: "Prince Kukreja", alt: "", width: 2268, height: 4032, url: "https://www.pexels.com/photo/1/", src };
  const realFetch = globalThis.fetch;
  const realKey = process.env.PEXELS_API_KEY;
  process.env.PEXELS_API_KEY = "test";
  globalThis.fetch = async () => ({ ok: true, json: async () => photo });
  try {
    const photos = await getPexelsPhotos();
    assert.ok(photos.length > 0);
    assert.equal(photos[0].url, src.original);
  } finally {
    globalThis.fetch = realFetch;
    if (realKey === undefined) delete process.env.PEXELS_API_KEY;
    else process.env.PEXELS_API_KEY = realKey;
  }
});
