import React from "react";
import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { getWorkSlug, otherItems, personalProjects } from "./work-data";
import { ProjectShowcase } from "../components/project-showcase";
import { showcases } from "../components/showcase-data";
import { BackLink } from "../components/nav-history";
import { ArrowRight, ArrowUpRight } from "../components/pill-link";

export const metadata: Metadata = {
  title: "Work",
  description: "My Work",
};

function ExternalLink({ href, label, title }: { href: string; label: string; title: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener"
      className="inline-flex items-center gap-1 text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors"
    >
      <span>{label}</span>
      <ArrowUpRight />
      <span className="sr-only">for {title} (opens in a new tab)</span>
    </a>
  );
}

export default function Work() {
  return (
    <section className="animate-page-enter">
      <BackLink fallbackHref="/" fallbackLabel="Home" />
      <h1 className="mb-8 text-2xl font-medium tracking-tight gradient-text">work.</h1>

      <h2 className="text-sm font-medium text-neutral-800 dark:text-neutral-200 mb-6 tracking-tight">
        case studies
      </h2>

      <div className="flex flex-col gap-14">
        {showcases.map(({ wide, ...project }, index) => (
          <ProjectShowcase key={project.slug} {...project} {...wide} priority={index === 0} />
        ))}
      </div>

      <hr className="section-divider mt-14" />

      <section aria-labelledby="playground" className="mt-10">
        <h2 id="playground" className="text-sm font-medium text-neutral-800 dark:text-neutral-200 tracking-tight">
          playground
        </h2>
        <p className="mt-1 mb-6 text-sm text-neutral-500 dark:text-neutral-400">
          Things I make out of curiosity.{" "}
          <Link href="/playground" className="underline underline-offset-2 hover:text-neutral-900 dark:hover:text-neutral-100">
            Try the experiments
          </Link>
          .
        </p>
        <div className="space-y-10">
          {personalProjects.map(({ title, href, preview, description, shows }) => (
            <article key={href}>
              <a href={href} className="group block rounded-2xl">
                <Image
                  src={preview}
                  alt=""
                  width={1200}
                  height={630}
                  sizes="(max-width: 680px) 100vw, 640px"
                  className="w-full h-auto rounded-2xl border border-neutral-200/50 dark:border-neutral-800/50"
                />
                <h3 className="mt-4 font-semibold tracking-tight text-lg group-hover:underline">
                  {title} {href.startsWith("/") ? <ArrowRight className="ml-1 inline-block align-[-1px]" /> : <ArrowUpRight className="ml-1 inline-block align-[-1px]" />}
                </h3>
              </a>
              <p className="mt-1 text-sm leading-relaxed text-[#333333] dark:text-[#D4D4D4]">
                {description}
              </p>
              <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                <span className="font-medium">Shows:</span> {shows}
              </p>
            </article>
          ))}
        </div>
      </section>

      <hr className="section-divider mt-14" />

      <h2 className="text-sm font-medium text-neutral-800 dark:text-neutral-200 mt-10 mb-2 tracking-tight">
        other experience
      </h2>
      <p className="text-sm text-neutral-500 dark:text-neutral-400 mb-6">
        Frontend and full stack work for clients and companies, 2020 to 2026.
      </p>

      <ul className="divide-y divide-neutral-200 dark:divide-neutral-800 border-y border-neutral-200 dark:border-neutral-800">
        {otherItems.map((project) => (
          <li
            key={getWorkSlug(project)}
            className="py-4 grid grid-cols-[3rem_minmax(0,1fr)] sm:grid-cols-[3rem_minmax(0,1fr)_auto] gap-x-4 gap-y-1 items-baseline"
          >
            <span className="text-xs font-mono tabular-nums text-neutral-600 dark:text-neutral-300">
              {project.year}
            </span>
            <div className="min-w-0">
              <p className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
                {project.title}
              </p>
              <p className="text-sm text-neutral-500 dark:text-neutral-400 leading-relaxed mt-0.5">
                {project.summary}
              </p>
            </div>
            {project.url && (
              <div className="col-start-2 sm:col-start-3 text-sm">
                <ExternalLink href={project.url} label={project.linkLabel || "Live site"} title={project.title} />
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
