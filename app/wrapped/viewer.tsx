"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { DeckSlide } from "./deck";
import { fileSlug, saveFile, slidesToPdf, slideToPng } from "./export";
import { SLIDE_H, SLIDE_W, StaticContext } from "./slides/parts";

type Props = {
  slides: DeckSlide[];
  name: string;
  fonts: string;
};

const btn =
  "inline-flex min-h-11 items-center justify-center rounded-full px-4 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-white/70 disabled:opacity-50";

/** Tap-through slides, like Stories, shown in the page: tap the right side for next, the left third for back. */
export function Viewer({ slides, name, fonts }: Props) {
  const [index, setIndex] = useState(0);
  const [scale, setScale] = useState(1);
  const [busy, setBusy] = useState<string | null>(null);
  const exportRefs = useRef<(HTMLDivElement | null)[]>([]);

  const go = useCallback((step: number) => setIndex((i) => Math.min(slides.length - 1, Math.max(0, i + step))), [slides.length]);

  useEffect(() => {
    // Room for the site header, the progress bar and the controls; on phones the buttons wrap onto two rows.
    const fit = () => {
      const reserve = window.innerWidth < 520 ? 380 : 320;
      setScale(Math.min((window.innerWidth - 48) / SLIDE_W, Math.max(0.5, (window.innerHeight - reserve) / SLIDE_H), 1.2));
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
    <div role="region" aria-label="Your 2026 wrap" className={`mx-auto flex w-full max-w-[600px] flex-col items-center rounded-2xl bg-[#0a0a0a] pb-1 text-white ${fonts}`}>
      <div className="flex w-full max-w-[560px] items-center gap-3 px-3 pt-3">
        <div className="flex flex-1 gap-1" aria-hidden="true">
          {slides.map((s, i) => (
            <div key={s.id} className={`h-1 flex-1 rounded-full ${i <= index ? "bg-white" : "bg-white/25"}`} />
          ))}
        </div>
        <span className="font-mono text-xs tabular-nums text-white/80">{`${index + 1} / ${slides.length}`}</span>
      </div>

      <div className="relative mt-3 flex flex-1 items-start justify-center" style={{ width: SLIDE_W * scale }}>
        <div
          style={{ width: SLIDE_W * scale, height: SLIDE_H * scale }}
          className="overflow-hidden rounded-lg"
          onClick={(event) => {
            // Links inside a slide open as links; any other tap moves on (right side) or back (left third).
            if ((event.target as HTMLElement).closest("a")) return;
            const box = event.currentTarget.getBoundingClientRect();
            go(event.clientX - box.left < box.width / 3 ? -1 : 1);
          }}
        >
          <div key={slide.id} style={{ transform: `scale(${scale})`, transformOrigin: "top left", width: SLIDE_W, height: SLIDE_H }}>
            {slide.render()}
          </div>
        </div>
      </div>

      <div className="flex w-full max-w-[560px] flex-wrap items-center justify-center gap-2 px-3 pb-4 pt-3">
        <button type="button" onClick={() => go(-1)} disabled={index === 0} className={`${btn} border border-white/40 hover:bg-white/10`}>
          Back
        </button>
        <button type="button" onClick={() => go(1)} disabled={index === slides.length - 1} className={`${btn} border border-white/40 hover:bg-white/10`}>
          Next
        </button>
        <button type="button" onClick={downloadImages} disabled={Boolean(busy?.endsWith("…"))} className={`${btn} bg-white text-black hover:bg-white/90`}>
          Download images
        </button>
        <button type="button" onClick={downloadPdf} disabled={Boolean(busy?.endsWith("…"))} className={`${btn} border border-white/40 hover:bg-white/10`}>
          Download PDF
        </button>
        <p aria-live="polite" className="w-full text-center text-sm text-white/80">
          {busy ?? "Images for X, a PDF for a LinkedIn carousel."}
        </p>
      </div>

      {/* Every slide at rest, off screen, for the downloads. */}
      <StaticContext.Provider value={true}>
        <div aria-hidden="true" className="wrap-static" style={{ position: "fixed", left: -20000, top: 0, pointerEvents: "none" }}>
          {slides.map((s, i) => (
            <div key={`${s.id}-export`} ref={(el) => {
                exportRefs.current[i] = el;
              }} style={{ width: SLIDE_W, height: SLIDE_H }}>
              {s.render()}
            </div>
          ))}
        </div>
      </StaticContext.Provider>
    </div>
  );
}
