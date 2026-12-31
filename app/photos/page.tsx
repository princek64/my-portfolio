import React from "react";
import type { Metadata } from "next";
import { PexelsGrid } from "app/components/pexels-grid";
import { PhotoGrid } from "app/components/photo-grid";
import { getPexelsPhotos } from "app/lib/pexels";

export const metadata: Metadata = {
  title: "Photos",
  description: "My photos: pottery, travel, snowboarding and a cat.",
};

// The photo list is cached for a day (app/lib/pexels.ts), so the page is saved for the same day.
// The two numbers have to match (tests/cache-settings.test.mjs).
export const revalidate = 86400;

export default async function Photos() {
  const pexelsPhotos = await getPexelsPhotos();

  return (
    <section className="animate-page-enter">
      <h1 className="mb-8 text-2xl font-medium tracking-tight">Photos</h1>

      <PhotoGrid
        columns={3}
        photos={[
          {
            src: "/photos/photo4.jpg",
            alt: "Pottery Workshop",
          },
          {
            src: "/photos/photo11.jpg",
            alt: "React Advanced Conference, London",
          },
          {
            src: "/photos/photo5.jpg",
            alt: "Working from the mountains",
          },
          {
            src: "/photos/photo10.jpg",
            alt: "Holi - Festival of Colors",
          },
          {
            src: "/photos/photo6.jpg",
            alt: "Meow Intern",
          },
          {
            src: "/photos/photo21.jpg",
            alt: "Snowboarding in Gulmarg",
          },
        ]}
      />

      {pexelsPhotos.length > 0 && (
        <div className="mt-4">
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            more of my shots on{" "}
            <a
              href="https://www.pexels.com/@prince-kukreja-166602331/"
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-neutral-700 dark:hover:text-neutral-300"
            >
              Pexels
            </a>
          </p>

          <PexelsGrid photos={pexelsPhotos} />
        </div>
      )}
    </section>
  );
}
