import { Anton, Hammersmith_One, JetBrains_Mono, Josefin_Sans, Permanent_Marker } from "next/font/google";
import localFont from "next/font/local";

const anton = Anton({ subsets: ["latin"], weight: "400", variable: "--wf-display", display: "swap" });
// Headlines: a humanist sans in the spirit of the Tube's own lettering. Josefin Sans carries the smaller text.
const hammer = Hammersmith_One({ subsets: ["latin"], weight: "400", variable: "--wf-hammer", display: "swap" });
const josefin = Josefin_Sans({ subsets: ["latin"], weight: ["600", "700"], variable: "--wf-josefin", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], weight: ["500", "700"], variable: "--wf-mono", display: "swap" });
const marker = Permanent_Marker({ subsets: ["latin"], weight: "400", variable: "--wf-marker", display: "swap" });
// Doto (dot matrix, SIL Open Font License) is newer than this Next.js release's Google font list, so it is self-hosted.
const doto = localFont({ src: "./fonts/doto-900.woff2", weight: "900", variable: "--wf-dots", display: "swap" });

export const wrapFonts = [anton, hammer, josefin, mono, marker, doto].map((font) => font.variable).join(" ");
