"use client";

import { useRef, useState } from "react";
import { GridImage } from "./grid-image";
import { Lightbox } from "./lightbox";
import type { LightboxPhoto } from "./lightbox";

const gridClass = {
  2: "grid-cols-2 sm:grid-cols-2",
  3: "grid-cols-2 sm:grid-cols-3",
  4: "grid-cols-2 sm:grid-cols-4",
};

/**
 * The photo grid of the Photos page. Same tiles as ImageGrid, but a tap opens the photo in a
 * full-screen viewer instead of leaving the page. ImageGrid stays as it is for the case studies.
 */
export function PhotoGrid({
  photos,
  columns = 3,
  linkLabel,
}: {
  photos: LightboxPhoto[];
  columns?: 2 | 3 | 4;
  /** Text of the link under a photo that has an `href`, for example "View on Pexels". */
  linkLabel?: string;
}) {
  const tiles = useRef<(HTMLButtonElement | null)[]>([]);
  const [open, setOpen] = useState<number | null>(null);

  return (
    <section>
      <div className={`grid ${gridClass[columns]} gap-4 my-8`}>
        {photos.map((photo, i) => (
          <div key={photo.src} className="relative aspect-square">
            <button
              type="button"
              ref={(el) => {
                tiles.current[i] = el;
              }}
              onClick={() => setOpen(i)}
              aria-label={photo.alt ? `Open photo: ${photo.alt}` : "Open photo"}
              className="photo-tile relative block h-full w-full rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 dark:focus-visible:outline-white"
            >
              <GridImage alt={photo.alt} src={photo.src} sizes="(max-width: 768px) 50vw, 33vw" />
            </button>
          </div>
        ))}
      </div>

      {open !== null && (
        <Lightbox
          photos={photos}
          start={open}
          linkLabel={linkLabel}
          getTile={(i) => tiles.current[i] ?? null}
          onClose={(last) => {
            setOpen(null);
            requestAnimationFrame(() => tiles.current[last]?.focus({ preventScroll: true }));
          }}
        />
      )}
    </section>
  );
}
