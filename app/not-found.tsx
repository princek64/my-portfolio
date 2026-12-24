import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "./components/pill-link";
import { ThemeSwitch } from "./components/theme-switch";

export const metadata: Metadata = {
  title: "404",
  description: "Error 404",
};

// The 4 on the same grid and size as the sun: 9 cells tall, 7 wide.
const FOUR = "M0 0h2v4h3v-4h2v9h-2v-3h-5z";

function Four() {
  return (
    <svg
      viewBox="0 0 7 9"
      fill="currentColor"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className="h-[72px] w-[56px] text-neutral-900 dark:text-[#D4D4D4] sm:h-[108px] sm:w-[84px]"
    >
      <path d={FOUR} />
    </svg>
  );
}

export default function NotFound() {
  return (
    <section className="flex flex-col items-center py-12 text-center sm:py-20">
      {/* The zero is the theme switch: press the sun and the page goes dark. */}
      <div className="flex items-center gap-4 sm:gap-6">
        <Four />
        <ThemeSwitch big />
        <Four />
      </div>
      <h1 className="mt-10 font-display text-3xl font-semibold tracking-[-0.03em] text-neutral-900 dark:text-white">
        <span className="sr-only">404: </span>This page went dark
      </h1>
      <p className="mt-2 text-base text-neutral-600 dark:text-neutral-400">It doesn&apos;t exist, or it moved.</p>
      <Link
        href="/"
        className="mt-7 inline-flex items-center gap-2 rounded-lg bg-neutral-900 px-4 py-2.5 font-display text-sm font-semibold text-white transition-opacity duration-200 hover:opacity-85 dark:bg-white dark:text-neutral-900"
      >
        <ArrowRight className="rotate-180" />
        Back home
      </Link>
    </section>
  );
}
