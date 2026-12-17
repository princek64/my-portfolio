import { readFile } from "fs/promises";
import { join } from "path";
import { ImageResponse } from "next/og";
import { metaData } from "app/config";

const dir = join(process.cwd(), "app/og");
const assets = Promise.all([
  readFile(join(dir, "dm-sans-400.woff")),
  readFile(join(dir, "dm-sans-500.woff")),
  readFile(join(dir, "profile.jpg")),
]);

export async function GET(request: Request) {
  const url = new URL(request.url);
  // A real title is a few dozen characters. The cap only stops a silly one from making a slow picture.
  const title = url.searchParams.get("title")?.slice(0, 200) ?? null;
  const isHome = !title || title === metaData.seoTitle;

  const [regular, medium, photo] = await assets;
  const photoSrc = `data:image/jpeg;base64,${photo.toString("base64")}`;

  // Light by default. ?theme=dark gives the dark card.
  const dark = url.searchParams.get("theme") === "dark";
  const c = dark
    ? { bg: "#121212", title: "#ffffff", sub: "#a3a3a3", faint: "#737373", dot: "#525252", ring: "#2a2a2a" }
    : { bg: "#fafafa", title: "#171717", sub: "#525252", faint: "#737373", dot: "#a3a3a3", ring: "#e5e5e5" };

  return new ImageResponse(
    isHome ? (
      <div tw="flex w-full h-full items-center justify-between px-24" style={{ backgroundColor: c.bg }}>
        <div tw="flex flex-col">
          <div tw="text-[104px] font-medium tracking-tight leading-none" style={{ color: c.title }}>
            Prince
          </div>
          <div tw="mt-8 text-[44px]" style={{ color: c.sub }}>Design engineer in London</div>
          <div tw="mt-3 text-[36px]" style={{ color: c.faint }}>I design it. I build it.</div>
          <div tw="mt-16 text-[28px]" style={{ color: c.faint }}>pixelprince.dev</div>
        </div>
        <div tw="flex rounded-full p-2" style={{ backgroundColor: c.ring }}>
          <img src={photoSrc} width={300} height={300} tw="rounded-full" />
        </div>
      </div>
    ) : (
      <div tw="flex flex-col w-full h-full justify-between px-24 py-20" style={{ backgroundColor: c.bg }}>
        <div tw="flex text-[64px] font-medium tracking-tight leading-tight" style={{ color: c.title }}>
          {title}
        </div>
        <div tw="flex items-center">
          <img src={photoSrc} width={72} height={72} tw="rounded-full" />
          <div tw="ml-6 text-[30px]" style={{ color: c.sub }}>Prince</div>
          <div tw="ml-4 text-[30px]" style={{ color: c.dot }}>·</div>
          <div tw="ml-4 text-[30px]" style={{ color: c.faint }}>pixelprince.dev</div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      // Same picture for the same address, so the edge keeps it (s-maxage). The rest is what
      // ImageResponse already sends, so browsers behave as before. The key is lower case on
      // purpose: it has to replace ImageResponse's own cache-control, not sit beside it.
      headers: { "cache-control": "public, immutable, no-transform, max-age=31536000, s-maxage=31536000, stale-while-revalidate" },
      fonts: [
        { name: "DM Sans", data: regular, weight: 400, style: "normal" },
        { name: "DM Sans", data: medium, weight: 500, style: "normal" },
      ],
    }
  );
}
