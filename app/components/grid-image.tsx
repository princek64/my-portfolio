"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

/**
 * One tile of a photo grid. While the picture loads, the tile shows a pulsing
 * skeleton the same size as the finished tile, so a "Load more" never flashes
 * white and nothing moves when the photos arrive. Each picture then fades in.
 *
 * Without JavaScript the picture is simply there, as before: the fade only
 * starts once the page is running and the picture isn't already in.
 */
export function GridImage({ src, alt, sizes }: { src: string; alt: string; sizes: string }) {
  const img = useRef<HTMLImageElement>(null);
  const [state, setState] = useState<"idle" | "loading" | "loaded" | "failed">("idle");

  useEffect(() => {
    const el = img.current;
    setState(el && el.complete && el.naturalWidth > 0 ? "loaded" : "loading");
  }, []);

  const waiting = state === "idle" || state === "loading";
  return (
    <span
      className={`absolute inset-0 block overflow-hidden rounded-lg bg-neutral-100 dark:bg-neutral-800 ${
        waiting ? "animate-pulse motion-reduce:animate-none" : ""
      }`}
    >
      <Image
        ref={img}
        alt={alt}
        src={src}
        fill
        sizes={sizes}
        priority
        onLoad={() => setState("loaded")}
        onError={() => setState("failed")}
        className={`object-cover transition-opacity duration-500 ease-out motion-reduce:transition-none ${
          state === "loading" || state === "failed" ? "opacity-0" : "opacity-100"
        }`}
      />
    </span>
  );
}
