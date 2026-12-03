import React from "react";
import Image from "next/image";
import type { Metadata } from "next";
import { personalProjects } from "../work/work-data";
import { AdaptiveDemo } from "./adaptive-demo";
import { TokensDemo } from "./tokens-demo";
import { SwitchDemo } from "./switch-demo";
import { BackLink } from "../components/nav-history";
import { ArrowRight, ArrowUpRight } from "../components/pill-link";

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
  return (
    <section className="animate-page-enter">
      <BackLink fallbackHref="/" fallbackLabel="Home" />
      <h1 className="mb-3 text-2xl font-medium tracking-tight gradient-text">
        playground.
      </h1>
      <p className="text-sm leading-relaxed text-[#333333] dark:text-[#D4D4D4]">
        Small things I make out of curiosity. They all work, so click them,
        tab through them and break them.
      </p>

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

      <Experiment
        id="tokens"
        title="One set of design tokens, five formats"
        intro="At GetSociable I set up tokens that export to CSS, Tailwind, SwiftUI and Android. This uses this site's own tokens: change the indigo and every format updates."
        decisions={[
          "Tokens live in one place, and the formats are generated from it, so design and code can't drift apart.",
          "Names follow the same pattern in every format, so a developer can guess the one they haven't seen.",
          "The JSON follows the W3C design tokens format, a shared standard that tooling can read.",
        ]}
      >
        <TokensDemo />
      </Experiment>

      <Experiment
        id="switch"
        title="A switch with all its states"
        intro="A toggle looks simple until you build every state. This one is a real switch, so a keyboard and a screen reader both work."
        decisions={[
          "It's a button with the switch role. Space and Enter work, and the state is announced.",
          "The state is written out as well as coloured, so colour is never the only signal.",
          "The thumb stretches when pressed and settles with a small spring. With reduced motion turned on, it just moves.",
        ]}
      >
        <SwitchDemo />
      </Experiment>

      <section aria-labelledby="bigger" className="mt-16">
        <h2
          id="bigger"
          className="text-sm font-medium text-neutral-800 dark:text-neutral-200 mb-6 tracking-tight"
        >
          bigger side projects
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-10">
          {personalProjects.map(({ title, href, preview, description, shows }) => {
            const external = !href.startsWith("/");
            return (
              <article key={href}>
                <a
                  href={href}
                  {...(external ? { target: "_blank", rel: "noopener" } : {})}
                  className="group block rounded-2xl"
                >
                  <Image
                    src={preview}
                    alt=""
                    width={1200}
                    height={630}
                    sizes="(max-width: 680px) 100vw, 308px"
                    className="w-full h-auto rounded-2xl border border-neutral-200/50 dark:border-neutral-800/50 transition-colors duration-200 group-hover:border-neutral-400 dark:group-hover:border-neutral-600"
                  />
                  <h3 className="mt-4 font-semibold tracking-tight text-lg group-hover:underline">
                    {title}{" "}
                    {external ? <ArrowUpRight className="ml-1 inline-block align-[-1px]" /> : <ArrowRight className="ml-1 inline-block align-[-1px]" />}
                    {external && <span className="sr-only">(opens in a new tab)</span>}
                  </h3>
                </a>
                <p className="mt-1 text-sm leading-relaxed text-[#333333] dark:text-[#D4D4D4]">
                  {description}
                </p>
                <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                  <span className="font-medium">Shows:</span> {shows}
                </p>
              </article>
            );
          })}
        </div>
      </section>
    </section>
  );
}
