"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { DeckSlide } from "./deck";
import { fileSlug, saveFile, slidesToPdf, slideToPng } from "./export";
import type { ReactNode } from "react";
import { F, SLIDE_H, SLIDE_W, StaticContext } from "./slides/parts";

type Props = {
  slides: DeckSlide[];
  name: string;
  fonts: string;
};

/** The slide is mounted on an enamel sign: this much cream all round it. */
const SIGN_PAD = 14;

const ring = "outline-none focus-visible:ring-2 focus-visible:ring-[#0098D4] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-neutral-950";
const pill = `inline-flex min-h-11 items-center justify-center rounded-full px-5 text-sm font-medium transition-colors disabled:opacity-50 ${ring}`;
const chevron = `inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-neutral-300 text-neutral-900 transition-colors hover:bg-neutral-100 disabled:opacity-30 disabled:hover:bg-transparent dark:border-neutral-700 dark:text-white dark:hover:bg-neutral-800 ${ring}`;

/** Tap-through slides, like Stories, shown in the page: tap the right side for next, the left third for back. */
export function Viewer({ slides, name, fonts }: Props) {
  const [index, setIndex] = useState(0);
  const [scale, setScale] = useState(1);
  const [busy, setBusy] = useState<string | null>(null);
  const [copies, setCopies] = useState(false);
  const exportRefs = useRef<(HTMLDivElement | null)[]>([]);

  const go = useCallback((step: number) => setIndex((i) => Math.min(slides.length - 1, Math.max(0, i + step))), [slides.length]);

  useEffect(() => {
    // Room for the site header, the progress bar and the controls; on phones the buttons wrap onto two rows.
    const fit = () => {
      // Beside the slide: its sign, the wall and rails above and below, then the controls.
      const reserve = window.innerWidth < 520 ? 520 : 330;
      setScale(Math.min((window.innerWidth - 24 - SIGN_PAD * 2) / SLIDE_W, Math.max(0.5, (window.innerHeight - reserve) / SLIDE_H), 1.2));
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLElement && event.target.closest("input, textarea, select")) return;
      if (event.key === "ArrowRight") go(1);
      if (event.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  async function renderAll(): Promise<string[]> {
    const pngs: string[] = [];
    setBusy("Getting the slides ready…");
    flushSync(() => setCopies(true));
    await document.fonts.ready;
    for (let i = 0; i < slides.length; i++) {
      setBusy(`Making slide ${i + 1} of ${slides.length}…`);
      const node = exportRefs.current[i]?.firstElementChild as HTMLElement | null;
      if (node) pngs.push(await slideToPng(node));
    }
    return pngs;
  }

  async function downloadImages() {
    try {
      const pngs = await renderAll();
      const slug = fileSlug(name);
      pngs.forEach((png, i) => saveFile(png, `${slug}-wrap-2026-${String(i + 1).padStart(2, "0")}.png`));
      setBusy(`Saved ${pngs.length} images.`);
    } catch {
      setBusy("Couldn’t make the images. Try again.");
    }
  }

  async function downloadPdf() {
    try {
      const pngs = await renderAll();
      setBusy("Putting the PDF together…");
      const blob = await slidesToPdf(pngs);
      const url = URL.createObjectURL(blob);
      saveFile(url, `${fileSlug(name)}-wrap-2026.pdf`);
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      setBusy("Saved the PDF.");
    } catch {
      setBusy("Couldn’t make the PDF. Try again.");
    }
  }

  const slide = slides[index];

  return (
    <div role="region" aria-label="Your 2026 wrap" className={`wrap-stage mx-auto flex w-full max-w-[600px] flex-col items-center ${fonts}`}>
      <Platform>
        <div
          style={{ width: SLIDE_W * scale + SIGN_PAD * 2, padding: SIGN_PAD }}
          className="wrap-sign relative rounded-[14px] bg-[#F8F6F0]"
        >
          {[["left-[5px] top-[5px]"], ["right-[5px] top-[5px]"], ["bottom-[5px] left-[5px]"], ["bottom-[5px] right-[5px]"]].map(([pos]) => (
            <span key={pos} aria-hidden="true" className={`absolute size-[5px] rounded-full bg-[#9a978e] ${pos}`} />
          ))}
          <div
            style={{ width: SLIDE_W * scale, height: SLIDE_H * scale }}
            className="overflow-hidden rounded-md"
            onClick={(event) => {
              const target = event.target as HTMLElement;
              // Links inside a slide open as links; the start button moves on; any other tap moves on (right side) or back (left third).
              if (target.closest("a")) return;
              if (target.closest("[data-wrap-next]")) return go(1);
              const box = event.currentTarget.getBoundingClientRect();
              go(event.clientX - box.left < box.width / 3 ? -1 : 1);
            }}
          >
            <div key={slide.id} style={{ transform: `scale(${scale})`, transformOrigin: "top left", width: SLIDE_W, height: SLIDE_H }}>
              {slide.render()}
            </div>
          </div>
        </div>
      </Platform>

      <div className="mt-6 flex w-full items-center gap-3" style={{ maxWidth: Math.max(SLIDE_W * scale, 320) }}>
        <button type="button" onClick={() => go(-1)} disabled={index === 0} aria-label="Previous slide" className={chevron}>
          <Chevron direction="left" />
        </button>
        <div className="flex flex-1 gap-1" role="progressbar" aria-label="Slide progress" aria-valuemin={1} aria-valuemax={slides.length} aria-valuenow={index + 1} aria-valuetext={`Slide ${index + 1} of ${slides.length}`}>
          {slides.map((s, i) => (
            <div key={s.id} className={`h-1 flex-1 rounded-full ${i <= index ? "bg-neutral-900 dark:bg-white" : "bg-neutral-300 dark:bg-neutral-700"}`} />
          ))}
        </div>
        <button type="button" onClick={() => go(1)} disabled={index === slides.length - 1} aria-label="Next slide" className={chevron}>
          <Chevron direction="right" />
        </button>
      </div>

      <div className="mt-5 flex w-full flex-wrap items-center justify-center gap-2">
        <button type="button" onClick={downloadImages} disabled={Boolean(busy?.endsWith("…"))} className={`${pill} bg-neutral-900 text-white hover:bg-neutral-700 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200`}>
          Download images
        </button>
        <button type="button" onClick={downloadPdf} disabled={Boolean(busy?.endsWith("…"))} className={`${pill} border border-neutral-300 hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-800`}>
          Download PDF
        </button>
        <p aria-live="polite" className="w-full text-center text-sm text-neutral-600 dark:text-neutral-400">
          {busy}
        </p>
      </div>

      {/* Every slide at rest, off screen, for the downloads. Only made once someone asks for one. */}
      {copies && <StaticContext.Provider value={true}>
        <div aria-hidden="true" ref={(el) => el?.setAttribute("inert", "")} className="wrap-static" style={{ position: "fixed", left: -20000, top: 0, pointerEvents: "none" }}>
          {slides.map((s, i) => (
            <div key={`${s.id}-export`} ref={(el) => {
                exportRefs.current[i] = el;
              }} style={{ width: SLIDE_W, height: SLIDE_H }}>
              {s.render()}
            </div>
          ))}
        </div>
      </StaticContext.Provider>}
    </div>
  );
}

function Chevron({ direction }: { direction: "left" | "right" }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={direction === "left" ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} />
    </svg>
  );
}

/** The platform the sign hangs on: tiled wall between two black rails, with the yellow warning strip along the bottom. Full width of the window. */
function Platform({ children }: { children: ReactNode }) {
  const words = Array.from({ length: 10 }, (_, i) => (
    <span key={i} style={{ paddingRight: 32 }}>
      MIND THE GAP
    </span>
  ));
  return (
    <div className="wrap-platform w-screen">
      <div className="h-3 bg-[#141414]" aria-hidden="true" />
      <div className="wrap-wall flex justify-center px-3 py-5">{children}</div>
      <div className="flex h-[30px] items-center overflow-hidden bg-[#FFD300]" aria-hidden="true">
        <div className="wrap-gap flex whitespace-nowrap text-[18px] tracking-[0.08em] text-[#121212]" style={{ fontFamily: F.display }}>
          {words}
        </div>
      </div>
      <div className="h-3 bg-[#141414]" aria-hidden="true" />
    </div>
  );
}
