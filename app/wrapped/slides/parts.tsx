"use client";

import { createContext, type CSSProperties, type ReactNode } from "react";

export const SLIDE_W = 540;
export const SLIDE_H = 675;

export const F = {
  display: "var(--wf-display), Impact, sans-serif",
  hammer: "var(--wf-hammer), 'Gill Sans', system-ui, sans-serif",
  sans: "var(--wf-josefin), 'Gill Sans', system-ui, sans-serif",
  mono: "var(--wf-mono), ui-monospace, monospace",
  dots: "var(--wf-dots), ui-monospace, monospace",
  marker: "var(--wf-marker), cursive",
};

/** TfL's line colours, used as colour only. */
export const LINE = {
  central: "#E32017",
  overground: "#EE7C0E",
  metropolitan: "#9B0056",
  jubilee: "#A0A5A9",
  victoria: "#0098D4",
  elizabeth: "#6950A1",
  piccadilly: "#003688",
  district: "#00782A",
  bakerloo: "#B36305",
  circle: "#FFD300",
};

export const T = { navy: "#1E3A8A", cream: "#F8F6F0", ink: "#2b2b2b", black: "#141414" };

/** True while slides are rendered for export: everything shows at rest. */
export const StaticContext = createContext(false);

export const delay = (ms: number): CSSProperties => ({ animationDelay: `${ms}ms` });

export type SlideProps = { page: number; pages: number; owner: string };

/** A dot-matrix departure board. Decorative: the slide's own label says what it shows. */
export function Board({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return (
    <div
      className="wrap-board-on"
      aria-hidden="true"
      style={{
        position: "absolute",
        background: "#050505",
        border: "2px solid #2c2c2c",
        borderRadius: 10,
        boxShadow: "inset 0 0 0 6px #0b0b0b, 0 3px 0 rgba(0,0,0,0.25), 0 14px 24px -14px rgba(0,0,0,0.6)",
        display: "flex",
        flexDirection: "column",
        fontFamily: F.dots,
        fontWeight: 900,
        color: "#FFB31A",
        textShadow: "0 0 9px rgba(255,179,26,0.5)",
        ...style,
      }}
    >
      {children}
    </div>
  );
}

export function Arrow({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}
