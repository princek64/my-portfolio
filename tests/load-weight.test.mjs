// Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");

test("posthog-js is loaded after the page has finished, not bundled with it", () => {
  const src = read("app/components/posthog.tsx");
  assert.doesNotMatch(src, /^import\s+[^;]*from\s+["']posthog-js["']/m, "a top-level import puts posthog-js (about 78 kB gzipped) in every page's first load");
  assert.match(src, /import\(\s*["']posthog-js["']\s*\)/, "posthog-js should be loaded with a dynamic import()");
  assert.match(src, /requestIdleCallback/, "it should wait for the browser to be idle");
  assert.match(src, /readyState === "complete"|addEventListener\("load"/, "it should wait for the page to finish");
});

test("without a key, PostHog is never loaded", () => {
  const src = read("app/components/posthog.tsx");
  assert.match(src, /if \(!posthogKey\) return;/, "trackPageview must return before scheduling anything when there is no key");
});

test("a pageview that happens before PostHog is ready is kept with its own time", () => {
  const src = read("app/components/posthog.tsx");
  assert.match(src, /\{ timestamp: at \}/, "queued pageviews should carry the time they happened");
  assert.match(src, /waiting\.splice\(0\)/, "queued pageviews should be sent, in order, once PostHog is ready");
});
