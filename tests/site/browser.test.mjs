// Run with: pnpm test:site (after pnpm build)
// Opens the site in Chrome. Set CHROME to use a browser in another place.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { chromium } from "playwright-core";
import { pagesOf, startSite } from "./server.mjs";

const SIZES = { laptop: { width: 1440, height: 900 }, phone: { width: 390, height: 844 } };
const CHROME = process.env.CHROME ?? ["/opt/pw-browsers/chromium"].find(existsSync);

let site, browser;
before(async () => {
  site = await startSite();
  browser = await chromium.launch({
    ...(CHROME ? { executablePath: CHROME } : { channel: "chrome" }),
    args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  });
});
after(async () => {
  await browser?.close();
  site?.stop();
});

/** A page that only talks to our own site, and remembers anything that went wrong. */
async function open(options) {
  const context = await browser.newContext({ reducedMotion: "reduce", ...options });
  await context.route((url) => url.origin !== site.url, (route) => route.abort());
  const page = await context.newPage();
  const problems = [];
  page.on("pageerror", (error) => problems.push(error.message.slice(0, 200)));
  page.on("console", (m) => {
    // Things this site can't load on a test machine: other sites, and Vercel's own scripts.
    if (m.type() === "error" && !/Failed to load resource|_vercel/.test(m.text())) problems.push(m.text().slice(0, 200));
  });
  return { page, problems, close: () => context.close() };
}

for (const [name, viewport] of Object.entries(SIZES)) {
  test(`on a ${name}, no page has errors or scrolls sideways`, async () => {
    const { page, problems, close } = await open({ viewport });
    for (const path of await pagesOf(site.url)) {
      await page.goto(site.url + path, { waitUntil: "load" });
      // A page can settle a moment after loading (the wrap sizes its slide to the window), so give it up to 5 seconds.
      const fits = () => document.documentElement.scrollWidth <= document.documentElement.clientWidth;
      await page.waitForFunction(fits, null, { timeout: 5000 }).catch(() => problems.push("scrolls sideways"));
      await page.waitForTimeout(150);
      assert.deepEqual(problems, [], path);
    }
    await close();
  });
}

test("the pot changes the Playground, and nothing is left behind on other pages", async () => {
  const { page, problems, close } = await open({ viewport: SIZES.laptop });
  const size = () => page.evaluate(() => document.documentElement.style.getPropertyValue("--type"));
  await page.goto(`${site.url}/playground`);
  await page.getByRole("button", { name: "Bowl" }).click();
  await page.waitForFunction(() => document.documentElement.style.getPropertyValue("--type") === "44px");
  const height = page.getByRole("slider", { name: /height/i });
  await height.focus();
  await page.keyboard.press("ArrowUp");
  await page.waitForFunction(() => document.documentElement.style.getPropertyValue("--type") !== "44px");
  await page.getByRole("link", { name: "About", exact: true }).first().click();
  await page.waitForURL("**/about");
  assert.equal(await size(), "");
  assert.deepEqual(problems, []);
  await close();
});

test("the case study tabs switch, and the demos that load on their own turn up", async () => {
  const { page, problems, close } = await open({ viewport: SIZES.laptop });
  await page.goto(`${site.url}/work/community-christmas-map`);
  await page.getByRole("button", { name: /Marmalade Trust logo/ }).waitFor();
  await page.getByRole("tab", { name: "Code" }).click();
  await page.getByRole("heading", { name: "How it's set up" }).waitFor();
  await page.goto(`${site.url}/work/flight-search-three-ways`);
  await page.getByText("keyword matcher stands in").waitFor();
  assert.deepEqual(problems, []);
  await close();
});

test("the wrap still downloads as a PDF with every slide", async () => {
  const { page, problems, close } = await open({ viewport: SIZES.laptop, acceptDownloads: true });
  await page.goto(`${site.url}/wrapped`);
  const [download] = await Promise.all([page.waitForEvent("download", { timeout: 60_000 }), page.getByRole("button", { name: "Download PDF" }).click()]);
  const chunks = [];
  for await (const chunk of await download.createReadStream()) chunks.push(chunk);
  const pdf = Buffer.concat(chunks).toString("latin1");
  assert.match(pdf, /^%PDF/);
  assert.equal(pdf.match(/\/Type \/Page\b/g).length, 10);
  assert.ok(pdf.length > 500_000, "the slides look empty");
  assert.deepEqual(problems, []);
  await close();
});
