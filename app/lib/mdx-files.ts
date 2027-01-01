import fs from "fs";
import path from "path";

// Reads the .mdx files in a folder: the lines between the two --- are the details, the rest is the text.
// Used by the posts (app/lib/posts.ts) and the case studies (app/lib/case-studies.ts).

function parse(file: string) {
  const match = /---\s*([\s\S]*?)\s*---/.exec(file);
  if (!match) throw new Error("No details between --- at the top of the file");
  const metadata: Record<string, string> = {};
  for (const line of match[1].trim().split("\n")) {
    const [key, ...rest] = line.split(": ");
    metadata[key.trim()] = rest.join(": ").trim().replace(/^['"](.*)['"]$/, "$1");
  }
  return { metadata, content: file.replace(match[0], "").trim() };
}

export function readMdxFolder<Details>(...folder: string[]) {
  const dir = path.join(process.cwd(), "content", ...folder);
  return fs
    .readdirSync(dir)
    .filter((name) => path.extname(name) === ".mdx")
    .map((name) => {
      const { metadata, content } = parse(fs.readFileSync(path.join(dir, name), "utf-8"));
      return { metadata: metadata as Details, slug: path.basename(name, ".mdx"), content };
    });
}
