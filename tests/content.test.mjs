// Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { createRequire } from "node:module";

const root = new URL("../", import.meta.url);
const read = (file) => readFileSync(new URL(file, root), "utf8");
const inFolder = (dir) => readdirSync(new URL(dir, root)).filter((f) => f.endsWith(".mdx")).map((f) => `${dir}/${f}`);
const sources = (dir) =>
  readdirSync(new URL(dir, root)).flatMap((name) => {
    const file = `${dir}/${name}`;
    return statSync(new URL(file, root)).isDirectory() ? sources(file) : /\.(tsx?|mdx)$/.test(name) ? [file] : [];
  });

test("every post has a title, a real date and a summary", () => {
  for (const file of inFolder("content")) {
    const top = read(file).split("---")[1];
    for (const key of ["title", "publishedAt", "summary"]) assert.match(top, new RegExp(`^${key}: .+`, "m"), `${file} needs ${key}`);
    const date = top.match(/^publishedAt: "?([^"\n]+)/m)[1];
    assert.match(date, /^\d{4}-\d{2}-\d{2}$/, file);
    assert.ok(!Number.isNaN(Date.parse(date)), `${file}: ${date} isn't a date`);
  }
});

test("every picture the site points at is in public/", () => {
  const missing = [];
  for (const file of [...sources("app"), ...sources("content")]) {
    for (const [, path] of read(file).matchAll(/["'(](\/(?:work|photos|blog|playground|cats)\/[\w./-]+\.(?:png|jpe?g|webp|svg|avif))["')]/g)) {
      if (!existsSync(new URL(`public${path}`, root))) missing.push(`${file}: ${path}`);
    }
  }
  assert.deepEqual(missing, []);
});

test("phone screenshots have see-through corners, so there's no box around the phone", async () => {
  // sharp comes with Next, so ask from where Next is.
  const sharp = createRequire(createRequire(import.meta.url).resolve("next/package.json"))("sharp");
  const shots = inFolder("content/work").flatMap((file) =>
    [...read(file).matchAll(/<PhoneFrame src="([^"]+)"|src="([^"]+\/mobile-[^"]+)"/g)].map((m) => m[1] ?? m[2])
  );
  assert.ok(shots.length > 5);
  for (const shot of shots) {
    const { data, info } = await sharp(new URL(`public${shot}`, root).pathname).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    for (const [x, y] of [[0, 0], [info.width - 1, 0], [0, info.height - 1], [info.width - 1, info.height - 1]]) {
      assert.equal(data[(y * info.width + x) * 4 + 3], 0, `${shot} has a solid corner (see .claude/skills/phone-screenshot)`);
    }
  }
});

test("no file holds something that looks like a key", () => {
  const key = /sk-[A-Za-z0-9_-]{24,}|gh[pousr]_[A-Za-z0-9]{30,}|AKIA[0-9A-Z]{16}|AIza[\w-]{35}|ph[cx]_[A-Za-z0-9]{30,}|-----BEGIN [A-Z ]*PRIVATE KEY/;
  assert.deepEqual([...sources("app"), ...sources("content"), "next.config.js", ".env.example"].filter((f) => key.test(read(f))), []);
});
