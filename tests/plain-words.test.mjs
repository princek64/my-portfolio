// Run with: npm test
// The words on the site, checked for the habits Prince doesn't want: AI vocabulary, sales talk and em dashes.
// The list is short on purpose. The rest needs a person, and .claude/skills/plain-words says what to look for.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const root = new URL("../", import.meta.url);
const read = (file) => readFileSync(new URL(file, root), "utf8");

const BANNED =
  /—|\b(leverag\w*|delve\w*|seamless\w*|game[- ]chang\w*|cutting[- ]edge|elevat(?:e|es|ing)|empower\w*|streamlin\w*|meticulous\w*|pivotal|testament|tapestry|vibrant|showcasing|underscor(?:e|es|ing)|fostering|groundbreaking|valuable insights|meaningful conversations|excited to connect|super excited|delighted|not only\b[^.]*\bbut also|it's not just)\b/i;

/** What a visitor reads: no code blocks, comments, or client quotes (those are never edited). */
const mdxWords = (src) =>
  src
    .replace(/```[\s\S]*?```/g, "")
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, "")
    .replace(/<Finding[\s\S]*?<\/Finding>/g, "");

const codeWords = (src) =>
  src
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/^\s*\/\/.*$/gm, "")
    .replace(/className=(?:"[^"]*"|\{`[^`]*`\})/g, "");

const mdx = ["content", "content/work"].flatMap((dir) =>
  readdirSync(new URL(dir, root)).filter((f) => f.endsWith(".mdx")).map((f) => `${dir}/${f}`)
);
const pages = [
  "app/page.tsx",
  "app/about/page.tsx",
  "app/work/page.tsx",
  "app/work/work-data.tsx",
  "app/work-with-me/page.tsx",
  "app/work-with-me/services.ts",
  "app/playground/page.tsx",
  "app/components/showcase-data.ts",
  "app/components/experience.tsx",
  "app/components/footer.tsx",
  "app/config.ts",
];

for (const [files, words] of [[mdx, mdxWords], [pages, codeWords]]) {
  for (const file of files) {
    test(`${file} has no AI-sounding words`, () => {
      const found = words(read(file)).split("\n").filter((line) => BANNED.test(line)).map((line) => line.trim().slice(0, 140));
      assert.deepEqual(found, [], "say it in plain words (see .claude/skills/plain-words/SKILL.md)");
    });
  }
}
