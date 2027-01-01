// Run with: pnpm test:site (after pnpm build)
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { pagesOf, startSite } from "./server.mjs";

let site, pages;
const html = new Map();
before(async () => {
  site = await startSite();
  pages = await pagesOf(site.url);
  for (const page of pages) {
    const res = await fetch(site.url + page);
    assert.equal(res.status, 200, page);
    html.set(page, await res.text());
  }
});
after(() => site?.stop());

const get = (path) => fetch(site.url + path, { redirect: "manual" });

test("links between pages all work", async () => {
  const links = new Map();
  for (const [page, text] of html) for (const [, to] of text.matchAll(/<a\b[^>]*\bhref="(\/[^"#?]*)/g)) links.set(to, page);
  assert.ok(links.size > 10);
  const broken = [];
  for (const [to, from] of links) if ((await get(to)).status >= 400) broken.push(`${to} (on ${from})`);
  assert.deepEqual(broken, []);
});

test("old addresses still lead somewhere, and made-up ones are a 404", async () => {
  for (const [from, to] of [["/projects", "/work"], ["/design/ichie", "/work/ichie"], ["/lanyard", "/lanyard-archive"]]) {
    const res = await get(from);
    assert.equal(res.status, 308, from);
    assert.equal(new URL(res.headers.get("location"), site.url).pathname, to);
  }
  for (const path of ["/blog/wp-login", "/work/nope", "/nope"]) assert.equal((await get(path)).status, 404, path);
});

test("the feeds work", async () => {
  for (const feed of ["/rss.xml", "/atom.xml", "/feed.json"]) assert.match(await (await get(feed)).text(), /git-rebase/, feed);
});

test("every page sends the security headers", async () => {
  for (const path of ["/", "/work/ichie", "/lanyard-archive", "/nope", "/og"]) {
    const { headers } = await get(path);
    assert.match(headers.get("content-security-policy") ?? "", /frame-ancestors 'self'/, path);
    assert.equal(headers.get("x-content-type-options"), "nosniff", path);
    assert.equal(headers.get("referrer-policy"), "strict-origin-when-cross-origin", path);
    assert.equal(headers.get("x-powered-by"), null, path);
  }
});

test("/og draws the site's own titles and nobody else's", async () => {
  for (const text of html.values()) {
    for (const [, path] of text.matchAll(/<meta property="og:image" content="https?:\/\/[^/"]+(\/og[^"]*)"/g)) {
      const res = await get(path.replaceAll("&amp;", "&"));
      assert.equal(res.status, 200, `${path} is used on the site, so it needs to be in TITLES (app/og/route.tsx)`);
      assert.match(res.headers.get("content-type"), /image\/png/);
      await res.arrayBuffer();
    }
  }
  for (const query of ["title=Prince%20was%20here", "v=99", "x=1", "theme=dark&theme=dark", "constructor=1"]) {
    const res = await get(`/og?${query}`);
    assert.equal(res.status, 307, query);
    assert.equal(new URL(res.headers.get("location")).pathname, "/og");
    assert.equal(new URL(res.headers.get("location")).search, "");
  }
});

// What a first visit downloads in scripts, zipped. Each limit is a little above what it was when this was
// written. If one fails, look for a library that got into a page that doesn't need it before raising it.
const LIMITS = { "/": 215, "/about": 200, "/work": 205, "/blog/git-rebase": 210, "/work/ichie": 212, "/wrapped": 212, "/playground": 285 };
test("no page has got much heavier", () => {
  for (const [page, limit] of Object.entries(LIMITS)) {
    const scripts = new Set([...html.get(page).matchAll(/\/_next\/(static\/chunks\/[^"\\]+\.js)/g)].map((m) => m[1]));
    let size = 0;
    for (const file of scripts) size += gzipSync(readFileSync(new URL(`../../.next/${file}`, import.meta.url))).length / 1024;
    console.log(`${page}: ${Math.round(size)} kB of scripts (limit ${limit})`);
    assert.ok(size > 50, `${page}: couldn't find its scripts`);
    assert.ok(size <= limit, `${page} has ${Math.round(size)} kB of scripts, the limit is ${limit}`);
  }
});
