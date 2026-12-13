"use client";

import { useMemo, type CSSProperties, type ReactNode } from "react";
import { F, LINE, SLIDE_H, SLIDE_W, T, type SlideProps } from "./parts";
import { wallTiles } from "./tiles";

export type Band = { text: string; colour: string; grout: string; size?: number } | { text: string; stripe: string[] };
export type LineTag = { name: string; colour: string; ink?: string };

type FrameProps = SlideProps & {
  label: string;
  band: Band;
  line: LineTag;
  seed: number;
  children: ReactNode;
  /** The slide holds links: present it as a labelled group, not an image, so they can be reached. */
  interactive?: boolean;
};

const GROUT = "#B9AE95";

const mosaicText = (colour: string, size: number): CSSProperties => ({
  fontFamily: F.hammer,
  fontSize: size,
  lineHeight: 1,
  letterSpacing: "0.12em",
  color: "transparent",
  backgroundImage: `linear-gradient(90deg, ${colour} 1.5px, transparent 1.5px), linear-gradient(${colour} 1.5px, transparent 1.5px), linear-gradient(#F1E9D4, #F1E9D4)`,
  backgroundSize: "9px 9px, 9px 9px, auto",
  WebkitBackgroundClip: "text",
  backgroundClip: "text",
});

const grid = (colour: string) =>
  `linear-gradient(90deg, ${colour} 2px, transparent 2px), linear-gradient(${colour} 2px, transparent 2px)`;

/** Every slide: a tiled platform wall, a line-coloured name band, and the platform edge below. */
export function TileFrame({ label, band, line, seed, owner, page, pages, children, interactive = false }: FrameProps) {
  const tiles = useMemo(() => wallTiles(seed), [seed]);
  const filter = `wrap-glaze-${page}`;
  return (
    <div
      role={interactive ? "group" : "img"}
      aria-roledescription={interactive ? "slide" : undefined}
      aria-label={label}
      className="wrap-slide"
      style={{
        width: SLIDE_W,
        height: SLIDE_H,
        position: "relative",
        overflow: "hidden",
        backgroundColor: "#ECE4CF",
        backgroundImage: `linear-gradient(135deg, rgba(255,255,255,0.55) 0, rgba(255,255,255,0) 38%), ${grid(GROUT)}`,
        backgroundSize: "36px 36px",
        fontFamily: F.sans,
        color: T.navy,
      }}
    >
      {tiles.map((t) => (
        <div key={`${t.left}-${t.top}`} aria-hidden="true" style={{ position: "absolute", left: t.left, top: t.top, width: 34, height: 34, background: t.fill }} />
      ))}
      <div aria-hidden="true" style={{ position: "absolute", left: 0, right: 0, top: 400, height: 140, background: "linear-gradient(180deg, rgba(70,55,25,0) 0%, rgba(70,55,25,0.16) 100%)" }} />

      <Header owner={owner} page={page} pages={pages} line={line} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 34, height: 8, background: T.black }} />
      <NameBand band={band} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 126, height: 8, background: T.black }} />

      {children}

      <Platform />
      <div className="wrap-flicker" aria-hidden="true" style={{ position: "absolute", inset: 0, pointerEvents: "none", background: "radial-gradient(120% 70% at 50% -10%, rgba(255,252,235,0.35), rgba(255,252,235,0) 60%), linear-gradient(180deg, rgba(0,0,0,0) 70%, rgba(0,0,0,0.18))" }} />
      <svg aria-hidden="true" width="100%" height="100%" style={{ position: "absolute", inset: 0, pointerEvents: "none", mixBlendMode: "multiply", opacity: 0.18 }}>
        <filter id={filter}>
          <feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="2" stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter={`url(#${filter})`} />
      </svg>
    </div>
  );
}

function Header({ owner, page, pages, line }: SlideProps & { line: LineTag }) {
  return (
    <>
      <svg aria-hidden="true" width="26" height="26" viewBox="0 0 26 26" style={{ position: "absolute", left: 40, top: 5 }}>
        <circle cx="13" cy="13" r="10" fill="none" stroke={LINE.central} strokeWidth="4.2" />
        <rect x="0" y="10" width="26" height="6" fill={T.navy} />
      </svg>
      <span style={{ position: "absolute", left: 74, top: 5, height: 26, display: "flex", alignItems: "center", fontWeight: 700, fontSize: 13, letterSpacing: "0.16em" }}>{owner} 2026</span>
      <span style={{ position: "absolute", right: 40, top: 6, height: 24, display: "flex", alignItems: "center", gap: 10, fontWeight: 700, fontSize: 12, letterSpacing: "0.12em" }}>
        <span style={{ background: line.colour, color: line.ink ?? "#ffffff", padding: "0 9px", height: 22, display: "flex", alignItems: "center", borderRadius: 2 }}>{line.name}</span>
        {`${page} / ${pages}`}
      </span>
    </>
  );
}

function NameBand({ band }: { band: Band }) {
  const base: CSSProperties = { position: "absolute", left: 0, right: 0, top: 42, height: 84, display: "flex", alignItems: "center", justifyContent: "center" };
  if ("stripe" in band) {
    return (
      <>
        <div className="wrap-draw-x" aria-hidden="true" style={{ ...base, display: "grid", alignItems: "stretch", gridTemplateColumns: `repeat(${band.stripe.length}, minmax(0, 1fr))`, backgroundImage: `${grid("rgba(0,0,0,0.28)")}, linear-gradient(135deg, rgba(255,255,255,0.22) 0, rgba(255,255,255,0) 40%)`, backgroundSize: "28px 28px, 28px 28px, 100% 100%" }}>
          {band.stripe.map((colour) => (
            <div key={colour} style={{ background: colour }} />
          ))}
        </div>
        <div aria-hidden="true" style={{ ...base, backgroundImage: grid("rgba(0,0,0,0.28)"), backgroundSize: "28px 28px" }}>
          <span className="wrap-set" style={{ fontFamily: F.hammer, fontSize: 46, lineHeight: 1, letterSpacing: "0.12em", color: "#F1E9D4", textShadow: "0 3px 0 rgba(0,0,0,0.35)" }}>{band.text}</span>
        </div>
      </>
    );
  }
  return (
    <div aria-hidden="true" style={{ ...base, backgroundColor: band.colour, backgroundImage: `linear-gradient(135deg, rgba(255,255,255,0.22) 0, rgba(255,255,255,0) 40%), ${grid(band.grout)}`, backgroundSize: "28px 28px" }}>
      <span className="wrap-set" style={mosaicText(band.colour, band.size ?? 46)}>{band.text}</span>
    </div>
  );
}

function Platform() {
  const words = Array.from({ length: 8 }, (_, i) => (
    <span key={i} style={{ paddingRight: 32 }}>
      MIND THE GAP
    </span>
  ));
  return (
    <div aria-hidden="true">
      <div style={{ position: "absolute", left: 0, right: 0, top: 540, height: 45, backgroundColor: "#1A1A1A", backgroundImage: `linear-gradient(135deg, rgba(255,255,255,0.12) 0, rgba(255,255,255,0) 40%), ${grid("#3a3a3a")}`, backgroundSize: "22.5px 22.5px" }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 585, height: 30, backgroundColor: "#3a3a3a", backgroundImage: "radial-gradient(#5a5a5a 2.6px, transparent 3px)", backgroundSize: "10px 10px", backgroundPosition: "2px 2px" }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 615, height: 38, background: LINE.circle, overflow: "hidden", display: "flex", alignItems: "center" }}>
        <div className="wrap-gap" style={{ display: "flex", whiteSpace: "nowrap", fontFamily: F.display, fontSize: 24, letterSpacing: "0.08em", color: "#121212" }}>
          {words}
        </div>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 653, height: 22, background: "#050505" }} />
    </div>
  );
}

/** An enamel sign: cream plate, navy edge. */
export function Plate({ style, children, className, delayMs }: { style?: CSSProperties; children: ReactNode; className?: string; delayMs?: number }) {
  return (
    <div
      className={className ?? "wrap-set"}
      style={{
        position: "absolute",
        background: T.cream,
        borderRadius: 8,
        boxShadow: "inset 0 0 0 5px #F8F6F0, inset 0 0 0 7.5px #1E3A8A, 0 3px 0 rgba(0,0,0,0.18), 0 14px 24px -14px rgba(0,0,0,0.5)",
        animationDelay: delayMs ? `${delayMs}ms` : undefined,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

/** The short sign on most slides. */
export function Sign({ children, delayMs = 1200 }: { children: ReactNode; delayMs?: number }) {
  return (
    <Plate delayMs={delayMs} style={{ left: 49, right: 49, top: 490, padding: "9px 16px 8px", textAlign: "center" }}>
      <span style={{ fontWeight: 600, fontSize: 16, lineHeight: 1.2, letterSpacing: "0.01em", color: T.ink }}>{children}</span>
    </Plate>
  );
}

export const headline = (size: number, extra: CSSProperties = {}): CSSProperties => ({
  position: "absolute",
  left: 36,
  right: 36,
  margin: 0,
  fontFamily: F.hammer,
  fontWeight: 400,
  fontSize: size,
  lineHeight: 1,
  letterSpacing: "0.01em",
  textTransform: "uppercase",
  color: T.navy,
  ...extra,
});

export const note = (extra: CSSProperties = {}): CSSProperties => ({
  position: "absolute",
  left: 36,
  right: 36,
  margin: 0,
  fontWeight: 600,
  fontSize: 17,
  lineHeight: 1.25,
  letterSpacing: "0.01em",
  color: T.ink,
  ...extra,
});
