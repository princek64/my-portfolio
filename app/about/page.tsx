import React from "react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About a design engineer in London",
  description:
    "Prince Kukreja is a design engineer in London with seven years in frontend and an MA in Digital Media Design. How I work, where I volunteer, and what I do outside work.",
  alternates: { canonical: "/about" },
};

export default function About() {
  return (
    <section className="animate-page-enter">
      <h1 className="mb-6 font-display text-3xl font-semibold tracking-[-0.03em] text-neutral-900 dark:text-white">
        i build it and i design it.
      </h1>

      <div className="prose prose-neutral dark:prose-invert mb-8 text-base leading-[26px] prose-p:my-5">
        <p>
          i've spent seven years building frontend interfaces. somewhere along the way i started caring about the design as much as the code.
        </p>
        <p>
          now i do both. i design in Figma and then build it, and i often find problems while building that i'd missed in the mockup.
        </p>
        <p>
          i did an MA in Digital Media Design at Birkbeck. i studied interaction, design systems, accessibility and how AI changes the way people use interfaces.
        </p>

        <p className="mt-8 mb-2 font-medium text-neutral-800 dark:text-neutral-200">
          how i work:
        </p>
        <ul className="list-none pl-0 space-y-3 m-0 border-l border-neutral-200 dark:border-neutral-800 ml-2">
          <li className="pl-4 relative before:content-[''] before:absolute before:w-2 before:h-px before:bg-neutral-300 dark:before:bg-neutral-700 before:left-0 before:top-3">
            <span className="font-medium text-neutral-800 dark:text-neutral-200">the code →</span> JS/TS, React, Vue, Tailwind. i can take a frontend from an idea to a live product.
          </li>
          <li className="pl-4 relative before:content-[''] before:absolute before:w-2 before:h-px before:bg-neutral-300 dark:before:bg-neutral-700 before:left-0 before:top-3">
            <span className="font-medium text-neutral-800 dark:text-neutral-200">the design →</span> Figma, design systems, components and tokens. i want a design to be clear enough to build from.
          </li>
          <li className="pl-4 relative before:content-[''] before:absolute before:w-2 before:h-px before:bg-neutral-300 dark:before:bg-neutral-700 before:left-0 before:top-3">
            <span className="font-medium text-neutral-800 dark:text-neutral-200">the thinking →</span> i think about accessibility early, and i'd rather build a system than a one-off screen. i use AI to try ideas out, not to come up with them.
          </li>
        </ul>

        <p className="mt-8 mb-2 font-medium text-neutral-800 dark:text-neutral-200">
          community & events:
        </p>
        <ul className="list-none pl-0 space-y-2 m-0 border-l border-neutral-200 dark:border-neutral-800 ml-2">
          <li className="pl-4 relative before:content-[''] before:absolute before:w-2 before:h-px before:bg-neutral-300 dark:before:bg-neutral-700 before:left-0 before:top-3">
            i've volunteered at:
          </li>
          <li className="pl-4">
            → React Native London
          </li>
          <li className="pl-4">
            → React Advanced London
          </li>
          <li className="pl-4">
            → AI Dev Con
          </li>
          <li className="pl-4">
            → AI Coding Summit London
          </li>
          <li className="pl-4 mt-2">
            → Droidcon London
          </li>
          <li className="pl-4">
            → DDX London
          </li>
          <li className="pl-4">
            → AI + Design Brighton Summit
          </li>
        </ul>

        <p className="mt-8 mb-2 font-medium text-neutral-800 dark:text-neutral-200">
          education history:
        </p>
        <ul className="list-none pl-0 space-y-4 m-0 border-l border-neutral-200 dark:border-neutral-800 ml-2">
          <li className="pl-4 relative before:content-[''] before:absolute before:w-2 before:h-px before:bg-neutral-300 dark:before:bg-neutral-700 before:left-0 before:top-3">
            <span className="font-medium text-neutral-800 dark:text-neutral-200">MA Digital Media Design</span><br />
            <span className="text-neutral-500 dark:text-neutral-400">Birkbeck, University of London · 2025–2026</span><br />
          </li>
          <li className="pl-4 relative before:content-[''] before:absolute before:w-2 before:h-px before:bg-neutral-300 dark:before:bg-neutral-700 before:left-0 before:top-3">
            <span className="font-medium text-neutral-800 dark:text-neutral-200">Bachelor of Technology</span><br />
            <span className="text-neutral-500 dark:text-neutral-400">UPES, India · 2014–2018</span><br />
          </li>
        </ul>

        <p className="mt-8 mb-2 font-medium text-neutral-800 dark:text-neutral-200">
          outside of work:
        </p>
        <ul className="list-none pl-0 space-y-2 m-0 border-l border-neutral-200 dark:border-neutral-800 ml-2">
          <li className="pl-4 relative before:content-[''] before:absolute before:w-2 before:h-px before:bg-neutral-300 dark:before:bg-neutral-700 before:left-0 before:top-3">
            i take photos when i travel, do pottery when i need quiet, and go snowboarding
            when i can get to the mountains. always looking for better coffee.
          </li>
        </ul>
      </div>
    </section>
  );
}
