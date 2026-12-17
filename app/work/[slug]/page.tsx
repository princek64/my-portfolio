import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { BackLink } from "app/components/nav-history";
import { ArrowUpRight } from "app/components/pill-link";
import { CustomMDX } from "app/components/mdx";
import { CaseStudyImage } from "app/components/case-study-image";
import { getWorkCaseStudies } from "app/lib/case-studies";
import { caseStudyItems, getWorkSlug } from "../work-data";

function getCaseStudy(slug: string) {
  const item = caseStudyItems.find((p) => getWorkSlug(p) === slug);
  const study = item && getWorkCaseStudies().find((s) => s.slug === slug);
  return item && study ? { item, study } : null;
}

// Only the case study pages listed below exist. Any other address is a 404 straight away, instead of a
// page drawn on the first visit and then saved as a 404 (every probe like /work/wp-login cost a render).
export const dynamicParams = false;

export async function generateStaticParams() {
  return caseStudyItems
    .map((p) => getWorkSlug(p))
    .filter((slug) => getCaseStudy(slug))
    .map((slug) => ({ slug }));
}

export async function generateMetadata(
  props: {
    params: Promise<{ slug: string }>;
  }
): Promise<Metadata | undefined> {
  const params = await props.params;
  const found = getCaseStudy(params.slug);
  if (found) {
    return {
      title: found.study.metadata.title,
      description: found.study.metadata.description,
      alternates: { canonical: `/work/${params.slug}` },
    };
  }
}

export default async function WorkDetail(
  props: {
    params: Promise<{ slug: string }>;
  }
) {
  const params = await props.params;
  const found = getCaseStudy(params.slug);

  if (!found) notFound();

  const { item: fallback, study } = found;
  if (!study.metadata.url) {
    study.metadata.url = fallback.url || undefined;
  }

  const { metadata, content } = study;
  const techTags = metadata.tech?.split(",").map((t) => t.trim()) ?? [];

  // also merge tools/tags from design case studies if they exist in the metadata
  let additionalTags: string[] = [];
  if ((metadata as any).tools) {
    additionalTags = (metadata as any).tools.split("·").map((t: string) => t.trim());
  } else if ((metadata as any).tags) {
    const cleanTags = (metadata as any).tags.replace(/[\[\]]/g, "");
    additionalTags = cleanTags.split(",").map((t: string) => t.trim()).filter(Boolean);
  }

  const allTags = Array.from(new Set([...techTags, ...additionalTags])).filter(Boolean);

  return (
    <section className="animate-page-enter">
      <BackLink fallbackHref="/work" fallbackLabel="Work" />

      {(metadata as any).cover && (
        <CaseStudyImage
          src={(metadata as any).cover}
          alt={`${metadata.title} cover`}
          plain
        />
      )}

      {(() => {
        // The facts go in a column on the right, so the card uses its full width.
        const facts: { label: string; value: React.ReactNode }[] = [
          metadata.role && { label: "Role", value: metadata.role },
          (metadata as any).company && { label: "Client", value: (metadata as any).company },
          (metadata as any).team && { label: "Team", value: (metadata as any).team },
          (metadata as any).duration && { label: "When", value: (metadata as any).duration },
          metadata.year && { label: "Year", value: metadata.year },
          metadata.status && { label: "Status", value: metadata.status },
        ].filter(Boolean) as { label: string; value: React.ReactNode }[];

        return (
          <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/60 p-5 sm:p-6 mb-10 sm:grid sm:grid-cols-[minmax(0,1fr)_minmax(140px,auto)] sm:gap-x-10">
            <div className="min-w-0">
              <h1 className="font-display text-3xl font-semibold tracking-[-0.03em] text-neutral-900 dark:text-neutral-100 leading-9">
                {metadata.title}
              </h1>

              {metadata.description && (
                <p className="mt-3 text-base leading-[26px] text-neutral-600 dark:text-neutral-400">
                  {metadata.description}
                </p>
              )}

              {allTags.length > 0 && (
                <div className="mt-5 flex flex-wrap gap-1.5">
                  {allTags.map((tag) => (
                    <span
                      key={tag}
                      className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-neutral-200 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-5 text-sm sm:mt-0 sm:border-l sm:border-neutral-200 sm:pl-10 sm:dark:border-neutral-800">
            {/* Phones: one row per fact, label left and value right, with hairlines
                between. From sm up: label above value in the side column. */}
            <dl className="border-t border-neutral-200 dark:border-neutral-800 sm:grid sm:gap-y-3.5 sm:border-t-0">
              {facts.map(({ label, value }) => (
                <div
                  key={label}
                  className="flex items-baseline justify-between gap-4 border-b border-neutral-200 py-2.5 dark:border-neutral-800 sm:block sm:border-b-0 sm:py-0"
                >
                  <dt className="shrink-0 font-mono text-[11px] uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                    {label}
                  </dt>
                  <dd className="min-w-0 text-right text-neutral-800 dark:text-neutral-200 sm:mt-0.5 sm:text-left">{value}</dd>
                </div>
              ))}
            </dl>

              {metadata.url && (
                <div className="mt-4 sm:mt-3.5">
                  <a
                    href={metadata.url}
                    target="_blank"
                    rel="noopener"
                    className="inline-flex items-center gap-1 font-medium text-neutral-900 underline underline-offset-4 transition-colors hover:text-neutral-600 dark:text-neutral-100 dark:hover:text-neutral-400"
                  >
                    <span>{fallback.linkLabel || "Live site"}</span>
                    <ArrowUpRight />
                    <span className="sr-only">(opens in a new tab)</span>
                  </a>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      <article className="prose prose-quoteless prose-neutral dark:prose-invert">
        <CustomMDX source={content} />
      </article>

      <hr className="section-divider mt-12" />
      <Link
        href="/work"
        className="inline-flex items-center gap-1.5 text-sm text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors mt-6 group"
      >
        <span className="inline-block transition-transform group-hover:-translate-x-0.5 duration-150">
          ←
        </span>
        Back to Work
      </Link>
    </section>
  );
}
