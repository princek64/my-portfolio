// Starts the built site for the tests in this folder. Needs `pnpm build` first.
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { createRequire } from "node:module";

const freePort = () =>
  new Promise((done) => {
    const probe = createServer().listen(0, () => {
      const { port } = probe.address();
      probe.close(() => done(port));
    });
  });

export async function startSite() {
  const port = await freePort();
  const next = createRequire(import.meta.url).resolve("next/dist/bin/next");
  const child = spawn(process.execPath, [next, "start", "-p", String(port)], { stdio: "ignore" });
  const url = `http://localhost:${port}`;
  for (let tries = 0; tries < 100; tries++) {
    if (child.exitCode !== null) throw new Error("The site didn't start. Run `pnpm build` first.");
    if (await fetch(`${url}/robots.txt`).then((r) => r.ok, () => false)) return { url, stop: () => child.kill() };
    await new Promise((r) => setTimeout(r, 100));
  }
  child.kill();
  throw new Error("The site took too long to start");
}

/** Every page in the sitemap, plus the one that isn't in it. */
export async function pagesOf(url) {
  const xml = await (await fetch(`${url}/sitemap.xml`)).text();
  return [...[...xml.matchAll(/<loc>https?:\/\/[^/<]+([^<]*)<\/loc>/g)].map((m) => m[1] || "/"), "/wrapped"];
}
