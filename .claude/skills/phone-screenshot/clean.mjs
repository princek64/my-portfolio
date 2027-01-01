// node clean.mjs in.png out.png
// Takes the flat background off a phone screenshot, leaving the device. The steps are the ones in AGENTS.md.
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";

const fromNext = createRequire(createRequire(import.meta.url).resolve("next/package.json"));
const sharp = fromNext("sharp");
const [from, to] = process.argv.slice(2);
if (!from || !to) {
  console.error("Usage: node clean.mjs in.png out.png");
  process.exit(1);
}

const NEAR = 28; // how far from the corner colour still counts as background
const { data, info } = await sharp(from).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const { width: w, height: h } = info;
const corner = [data[0], data[1], data[2]];
if (data[3] === 0) {
  console.error("The corner is already see-through, so there's nothing to clean.");
  process.exit(1);
}
const off = (i) => Math.abs(data[i * 4] - corner[0]) + Math.abs(data[i * 4 + 1] - corner[1]) + Math.abs(data[i * 4 + 2] - corner[2]);

// Everything that's the background colour and joined to an edge.
const matte = new Uint8Array(w * h);
const queue = [];
const visit = (i) => {
  if (!matte[i] && off(i) <= NEAR) {
    matte[i] = 1;
    queue.push(i);
  }
};
for (let x = 0; x < w; x++) visit(x), visit((h - 1) * w + x);
for (let y = 0; y < h; y++) visit(y * w), visit(y * w + w - 1);
while (queue.length) {
  const i = queue.pop();
  const x = i % w;
  if (x > 0) visit(i - 1);
  if (x < w - 1) visit(i + 1);
  if (i >= w) visit(i - w);
  if (i < w * (h - 1)) visit(i + w);
}

// Clear it, and soften only the one pixel where the phone meets it.
let [left, top, right, bottom] = [w, h, -1, -1];
for (let i = 0; i < w * h; i++) {
  const [x, y] = [i % w, Math.floor(i / w)];
  if (matte[i]) {
    data[i * 4 + 3] = 0;
    continue;
  }
  const touching = [x > 0 && matte[i - 1], x < w - 1 && matte[i + 1], y > 0 && matte[i - w], y < h - 1 && matte[i + w]].filter(Boolean).length;
  if (touching) data[i * 4 + 3] = Math.round(data[i * 4 + 3] * (1 - touching * 0.2));
  left = Math.min(left, x);
  right = Math.max(right, x);
  top = Math.min(top, y);
  bottom = Math.max(bottom, y);
}
if (right < 0) {
  console.error("The whole picture is one colour.");
  process.exit(1);
}

const size = { left, top, width: right - left + 1, height: bottom - top + 1 };
const phone = await sharp(data, { raw: { width: w, height: h, channels: 4 } }).extract(size).png().toBuffer();
await sharp(phone).toFile(to);

const pad = 60;
const on = (background) =>
  sharp({ create: { width: size.width + pad * 2, height: size.height + pad * 2, channels: 4, background } }).composite([{ input: phone, left: pad, top: pad }]).png().toBuffer();
const check = join(tmpdir(), `${basename(to, ".png")}-check.png`);
await sharp({ create: { width: (size.width + pad * 2) * 2, height: size.height + pad * 2, channels: 4, background: "#fff" } })
  .composite([{ input: await on("#ffffff"), left: 0, top: 0 }, { input: await on("#121212"), left: size.width + pad * 2, top: 0 }])
  .png()
  .toFile(check);
console.log(`${to}: width={${size.width}} height={${size.height}}\nCheck picture: ${check}`);
