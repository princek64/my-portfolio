"use client";

import Image from "next/image";
import { useState } from "react";
import type { PointerEvent } from "react";

/**
 * A tiny round portrait of my cat, the same one that hides behind my profile
 * photo, beside the status line. It tilts its head every few seconds. Point at
 * it with a mouse and the next cat pops in.
 *
 * It's decoration, so it's hidden from screen readers and takes no focus. The
 * small pictures are cut from the profile photos (about 3 KB each), so the page
 * doesn't carry the big ones.
 */
const CATS = Array.from({ length: 10 }, (_, i) => `/cats/mini/cat-${String(i + 1).padStart(2, "0")}.jpg`);

export function StatusCat({ className = "" }: { className?: string }) {
  const [i, setI] = useState(0);
  const [warmed, setWarmed] = useState(false);

  function next(e: PointerEvent) {
    // Touch has no hover, so only a mouse or pen plays.
    if (e.pointerType === "touch") return;
    if (!warmed) {
      setWarmed(true);
      CATS.forEach((src) => {
        const img = new window.Image();
        img.src = src;
      });
    }
    setI((n) => (n + 1) % CATS.length);
  }

  return (
    <span aria-hidden="true" className={`status-cat inline-flex size-7 shrink-0 ${className}`} onPointerEnter={next}>
      <span key={i} className={`block size-full ${i ? "status-cat-pop" : ""}`}>
        <Image
          src={CATS[i]}
          alt=""
          unoptimized
          width={28}
          height={28}
          className="size-full rounded-full bg-[#0b0b0b] object-cover ring-1 ring-neutral-900/10 dark:ring-white/15"
        />
      </span>
    </span>
  );
}
