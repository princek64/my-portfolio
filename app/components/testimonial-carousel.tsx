"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, ArrowUpRight } from "./pill-link";
import { socialLinks } from "../config";

export type Testimonial = {
  quote: string;
  name: string;
  role: string;
  photo?: string;
};

const FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#47a3f3]";

export function TestimonialCarousel({ items }: { items: Testimonial[] }) {
  const track = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });

  const update = useCallback(() => {
    const el = track.current;
    if (!el) return;
    setEdge({
      start: el.scrollLeft <= 4,
      end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4,
    });
  }, []);

  useEffect(() => {
    update();
    const el = track.current;
    if (!el) return;
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [update]);

  function go(direction: 1 | -1) {
    const el = track.current;
    if (!el) return;
    const card = el.querySelector("li");
    const step = (card ? card.getBoundingClientRect().width : 280) + 12;
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    el.scrollBy({
      left: direction * step,
      behavior: reduce ? "auto" : "smooth",
    });
  }

  const arrow =
    "relative flex h-9 w-9 items-center justify-center rounded-lg border border-neutral-200 text-neutral-900 transition-colors before:absolute before:-inset-0.5 before:content-[''] hover:bg-neutral-50 disabled:cursor-default disabled:opacity-35 disabled:hover:bg-transparent dark:border-neutral-800 dark:text-neutral-100 dark:hover:bg-neutral-900";

  return (
    <div>
      <div
        ref={track}
        onScroll={update}
        tabIndex={0}
        role="region"
        aria-roledescription="carousel"
        aria-label="Recommendations"
        className={`-mx-6 snap-x snap-mandatory scroll-pl-6 overflow-x-auto px-6 pb-1 [scrollbar-width:none] sm:mx-0 sm:scroll-pl-0 sm:px-0 [&::-webkit-scrollbar]:hidden ${FOCUS}`}
      >
        <ul className="flex gap-3">
          {items.map(({ quote, name, role, photo }) => (
            <li
              key={name}
              className="flex shrink-0 basis-[84%] snap-start sm:basis-[calc((100%-12px)/2)]"
            >
              <figure className="relative flex w-full flex-col rounded-2xl border border-neutral-200 p-5 transition-colors duration-200 hover:border-neutral-400 dark:border-neutral-800 dark:hover:border-neutral-600 [&:has(a:focus-visible)]:outline [&:has(a:focus-visible)]:outline-2 [&:has(a:focus-visible)]:outline-offset-2 [&:has(a:focus-visible)]:outline-[#47a3f3]">
                <figcaption className="flex items-start gap-3">
                  {photo ? (
                    <Image
                      src={photo}
                      alt=""
                      width={44}
                      height={44}
                      className="h-11 w-11 shrink-0 rounded-full object-cover"
                    />
                  ) : (
                    <span
                      aria-hidden="true"
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-neutral-200 text-xs font-medium text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300"
                    >
                      {name
                        .split(" ")
                        .map((part) => part[0])
                        .join("")}
                    </span>
                  )}
                  <span className="min-w-0">
                    {/* The name is the link, stretched over the whole card, so a click
                        anywhere on it opens my LinkedIn recommendations. */}
                    <a
                      href={socialLinks.linkedinRecommendations}
                      target="_blank"
                      rel="noopener"
                      className="block text-sm font-medium leading-tight outline-none after:absolute after:inset-0 after:rounded-2xl after:content-['']"
                    >
                      {name}
                      <ArrowUpRight className="ml-1 inline-block align-[-1px]" />
                      <span className="sr-only">, recommendation on LinkedIn (opens in a new tab)</span>
                    </a>
                    <span className="mt-0.5 block text-xs leading-snug text-neutral-600 dark:text-neutral-400">
                      {role}
                    </span>
                  </span>
                </figcaption>
                <blockquote className="mt-4">
                  <p className="text-sm leading-relaxed">
                    {"“"}
                    {quote}
                    {"”"}
                  </p>
                </blockquote>
              </figure>
            </li>
          ))}
        </ul>
      </div>
      <div className="mt-4 flex justify-end gap-2">
        <button
          type="button"
          onClick={() => go(-1)}
          disabled={edge.start}
          aria-label="Previous recommendation"
          className={`${arrow} ${FOCUS}`}
        >
          <ArrowRight className="rotate-180" />
        </button>
        <button
          type="button"
          onClick={() => go(1)}
          disabled={edge.end}
          aria-label="Next recommendation"
          className={`${arrow} ${FOCUS}`}
        >
          <ArrowRight />
        </button>
      </div>
    </div>
  );
}
