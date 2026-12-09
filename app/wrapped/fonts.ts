import localFont from "next/font/local";

// All fonts are bundled with the site, not fetched from Google while building.
const anton = localFont({ src: "./fonts/anton-latin-400-normal.woff2", weight: "400", variable: "--wf-display", display: "swap" });
// Headlines: a humanist sans in the spirit of the Tube's own lettering. Josefin Sans carries the smaller text.
const hammer = localFont({ src: "./fonts/hammersmith-one-latin-400-normal.woff2", weight: "400", variable: "--wf-hammer", display: "swap" });
const josefin = localFont({
  src: [
    { path: "./fonts/josefin-sans-latin-600-normal.woff2", weight: "600", style: "normal" },
    { path: "./fonts/josefin-sans-latin-700-normal.woff2", weight: "700", style: "normal" },
  ],
  variable: "--wf-josefin",
  display: "swap",
});
const mono = localFont({
  src: [
    { path: "./fonts/jetbrains-mono-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "./fonts/jetbrains-mono-latin-700-normal.woff2", weight: "700", style: "normal" },
  ],
  variable: "--wf-mono",
  display: "swap",
});
const marker = localFont({ src: "./fonts/permanent-marker-latin-400-normal.woff2", weight: "400", variable: "--wf-marker", display: "swap" });
// Doto (dot matrix, SIL Open Font License) is newer than this Next.js release's Google font list, so it is self-hosted.
const doto = localFont({ src: "./fonts/doto-900.woff2", weight: "900", variable: "--wf-dots", display: "swap" });

export const wrapFonts = [anton, hammer, josefin, mono, marker, doto].map((font) => font.variable).join(" ");
