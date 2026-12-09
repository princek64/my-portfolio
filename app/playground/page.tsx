import React from "react";
import Image from "next/image";
import type { Metadata } from "next";
import { personalProjects } from "../work/work-data";
import { AdaptiveDemo } from "./adaptive-demo";
import { BackLink } from "../components/nav-history";
import { ArrowRight, ArrowUpRight, PillLink } from "../components/pill-link";

export const metadata: Metadata = {
  title: "Playground",
  description:
    "Small working experiments in adaptive interfaces, design tokens and interaction states.",
};

function Experiment({
  id,
  title,
  intro,
  decisions,
  children,
}: {
  id: string;
  title: string;
  intro: string;
  decisions: string[];
  children: React.ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="mt-14">
      <h2
        id={id}
        className="text-lg font-semibold tracking-tight text-black dark:text-white"
      >
        {title}
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-[#333333] dark:text-[#D4D4D4]">
        {intro}
      </p>
      <div className="mt-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-4 sm:p-5">
        {children}
      </div>
      <ul className="mt-4 space-y-2 text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
        {decisions.map((d) => (
          <li key={d} className="pl-4 relative before:absolute before:left-0 before:top-[0.7em] before:h-px before:w-2 before:bg-neutral-400 dark:before:bg-neutral-600">
            {d}
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function Playground() {
  const ldg = personalProjects.find((p) => p.href.startsWith("http"));
  return (
    <section className="animate-page-enter">
      <BackLink fallbackHref="/" fallbackLabel="Home" />
      <h1 className="mb-6 font-display text-3xl font-semibold tracking-[-0.03em] text-neutral-900 dark:text-white">
        playground.
      </h1>
      <p className="text-sm leading-relaxed text-[#333333] dark:text-[#D4D4D4]">
        Small things I make out of curiosity. They all work, so click them,
        tab through them and break them.
      </p>

      <section aria-labelledby="lanyard" className="mt-10">
        <h2
          id="lanyard"
          className="text-lg font-semibold tracking-tight text-black dark:text-white"
        >
          The Lanyard Archive
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#333333] dark:text-[#D4D4D4]">
          The passes I kept from events around London. Pick one up, turn it
          over, or try the buttons on the Solana badge.
        </p>
        {/* The iframe is a little wider than its frame, so the page's own scrollbar sits outside the clip. */}
        <div
          className="overflow-hidden rounded-[20px] border border-neutral-200 bg-[#ffdf60] bg-cover bg-center dark:border-neutral-800 mt-5"
          style={{ backgroundImage: "url(/work/lanyard-archive/exhibition.jpg)" }}
        >
          <iframe
            src="https://the-lanyard-archive.vercel.app/"
            title="The Lanyard Archive, playable"
            allow="autoplay; fullscreen"
            referrerPolicy="no-referrer-when-downgrade"
            className="block h-[560px] w-[calc(100%+17px)] max-w-none border-0 sm:h-[620px]"
          />
        </div>
        <div className="mt-4">
          <PillLink href="/lanyard-archive">View full screen</PillLink>
        </div>
      </section>

      <Experiment
        id="adaptive"
        title="An interface that picks its own layout"
        intro="From my MA study on flight search. A language model reads what you ask for and picks one layout from a set I designed. This runs twelve of those layouts on made-up flights. Try the examples, or type your own."
        decisions={[
          "I designed every layout. The model only picks one, and never touches the flight data.",
          "If it can't tell what you want, it falls back to a plain list.",
          "Each view has a Refine this view row, so you can adjust a result with one tap.",
          "In the study, people could see the result but not why it was chosen. So this one says why, in the line at the bottom.",
        ]}
      >
        <AdaptiveDemo />
      </Experiment>

      {ldg && (
        <article className="mt-16 grid items-center gap-x-8 gap-y-4 sm:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
          <a
            href={ldg.href}
            target="_blank"
            rel="noopener"
            className="group block rounded-[20px]"
          >
            <Image
              src={ldg.preview}
              alt=""
              width={1200}
              height={630}
              sizes="(max-width: 680px) 100vw, 400px"
              className="h-auto w-full rounded-[20px] border border-neutral-200 transition-colors duration-200 group-hover:border-neutral-400 dark:border-neutral-800 dark:group-hover:border-neutral-600"
            />
            <span className="sr-only">{ldg.title} (opens in a new tab)</span>
          </a>
          <div>
            <h3 className="text-lg font-semibold tracking-tight">
              <a href={ldg.href} target="_blank" rel="noopener" className="hover:underline">
                {ldg.title} <ArrowUpRight className="ml-1 inline-block align-[-1px]" />
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#333333] dark:text-[#D4D4D4]">
              {ldg.description}
            </p>
            <p className="mt-2 text-xs text-neutral-500 dark:text-neutral-400">
              <span className="font-medium">Shows:</span> {ldg.shows}
            </p>
          </div>
        </article>
      )}
    </section>
  );
}
