import type { Metadata } from "next";
import Link from "next/link";
import { BackLink } from "../components/nav-history";
import { SectionLabel } from "../components/pixel-ui";
import { StatusCat } from "../components/status-cat";
import { PixelArrow } from "../components/pill-link";
import { TestimonialCarousel } from "../components/testimonial-carousel";
import { testimonials } from "../components/testimonials-data";
import { featured } from "../components/showcase-data";
import { bookingLink, metaData, socialLinks } from "../config";
import { goodFit, services, steps, tools } from "./services";

const title = "Design Engineer in London";
const description =
  "Design engineer in London. I design interfaces and build them in code: frontend development, design systems, prototyping, UX research and accessibility for startups and product teams.";

export const metadata: Metadata = {
  title: { absolute: `${title} | Prince Kukreja` },
  description,
  keywords: metaData.keywords,
  alternates: { canonical: "/work-with-me" },
  openGraph: {
    title: `${title} | Prince Kukreja`,
    description,
    url: `${metaData.baseUrl}/work-with-me`,
    type: "website",
    images: `${metaData.ogImage}?title=${encodeURIComponent(title)}&v=3`,
  },
};

const buttonBase =
  "inline-flex items-center gap-2 font-display text-sm font-semibold px-4 py-2 rounded-lg transition-colors duration-200";
const primary = `${buttonBase} bg-neutral-900 text-white hover:opacity-85 dark:bg-white dark:text-neutral-900`;
const outline = `${buttonBase} border border-neutral-200 text-neutral-900 hover:bg-neutral-50 dark:border-neutral-800 dark:text-neutral-100 dark:hover:bg-neutral-900`;

function CalendarIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <rect x="2" y="3" width="12" height="11" rx="2" stroke="currentColor" strokeWidth="1.5" />
      <path d="M2 7h12M5.5 1.5v3M10.5 1.5v3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function BookCall() {
  const external = bookingLink.startsWith("http");
  return (
    <a href={bookingLink} {...(external ? { target: "_blank", rel: "noopener" } : {})} className={primary}>
      <CalendarIcon />
      Book a call
      {external && <span className="sr-only">(opens in a new tab)</span>}
    </a>
  );
}

function Actions() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <BookCall />
      <a href={socialLinks.email} className={outline}>
        Email me
      </a>
    </div>
  );
}

const structuredData = {
  "@context": "https://schema.org",
  "@type": "ProfessionalService",
  name: "Prince Kukreja, design engineer",
  url: `${metaData.baseUrl}/work-with-me`,
  image: `${metaData.baseUrl}/profile.png`,
  description,
  serviceType: "Design engineering",
  email: "contact@pixelprince.dev",
  address: { "@type": "PostalAddress", addressLocality: "London", addressCountry: "GB" },
  areaServed: [
    { "@type": "City", name: "London" },
    { "@type": "Country", name: "United Kingdom" },
  ],
  provider: { "@type": "Person", name: "Prince Kukreja", url: metaData.baseUrl, jobTitle: "Design Engineer" },
  knowsAbout: tools,
  sameAs: [socialLinks.linkedin, socialLinks.github, socialLinks.dribbble],
  hasOfferCatalog: {
    "@type": "OfferCatalog",
    name: "Design engineering services",
    itemListElement: services.map((s) => ({
      "@type": "Offer",
      itemOffered: { "@type": "Service", name: s.name, description: s.summary },
    })),
  },
};

export default function WorkWithMe() {
  const proof = featured.slice(0, 3);
  return (
    <section className="animate-page-enter">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
      <BackLink fallbackHref="/" fallbackLabel="Home" />

      {/* ── Top ─────────────────────────────────────────────────────── */}
      <div className="mt-2 flex items-center gap-2.5 text-sm font-medium text-neutral-600 dark:text-neutral-400">
        <StatusCat className="-my-0.5 self-start" />
        <span>Looking for my next role or project.</span>
      </div>
      <h1 className="mb-6 mt-5 font-display text-4xl font-semibold leading-[1.02] tracking-[-0.035em] text-neutral-900 dark:text-white sm:text-5xl">
        Design engineer in London.
      </h1>
      <div className="prose prose-neutral mb-8 text-[15px] leading-relaxed dark:prose-invert">
        <p>
          I take products from idea to something people can use. I design the interface, then build it in code, so nothing
          gets lost between the two. Seven years of frontend, an MA in Digital Media Design, and work with startups,
          charities and product teams.
        </p>
        <p>
          Recent clients include Marmalade Trust and GetSociable. I work on frontend development, design systems,
          prototyping, UX research and accessibility.
        </p>
      </div>
      <Actions />

      {/* ── What I do ───────────────────────────────────────────────── */}
      <section aria-labelledby="what-i-do" className="mt-20">
        <SectionLabel id="what-i-do" className="mb-1">what I do</SectionLabel>
        <p className="mb-6 mt-1 text-sm text-neutral-500 dark:text-neutral-400">
          Six things I do, usually together.
        </p>
        <ul className="grid gap-3 sm:grid-cols-2">
          {services.map((service) => (
            <li
              key={service.name}
              className="flex flex-col rounded-[20px] border border-neutral-200 p-5 dark:border-neutral-800"
            >
              <span className="font-pixel text-sm text-neutral-500 dark:text-neutral-400">{service.n}</span>
              <h3 className="mt-2 font-display text-lg font-semibold tracking-[-0.02em] text-neutral-900 dark:text-white">
                {service.name}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#333333] dark:text-[#D4D4D4]">{service.summary}</p>
              <ul className="mt-4 flex flex-col gap-1.5 border-t border-neutral-100 pt-4 text-sm text-neutral-600 dark:border-neutral-800 dark:text-neutral-400">
                {service.points.map((point) => (
                  <li key={point} className="flex items-start gap-2.5">
                    <span aria-hidden="true" className="mt-[7px] inline-block h-[5px] w-[5px] shrink-0 bg-neutral-400 dark:bg-neutral-500" />
                    {point}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
        <p className="mt-5 text-sm text-neutral-500 dark:text-neutral-400">
          <span className="font-medium text-neutral-700 dark:text-neutral-300">Tools:</span> {tools.join(", ")}.
        </p>
      </section>

      {/* ── Projects that suit me ───────────────────────────────────── */}
      <section aria-labelledby="good-fit" className="mt-20">
        <SectionLabel id="good-fit" className="mb-1">projects that suit me</SectionLabel>
        <p className="mb-6 mt-1 text-sm text-neutral-500 dark:text-neutral-400">
          If one of these sounds like yours, let&apos;s talk.
        </p>
        <ul className="flex flex-col gap-3 text-[15px] leading-relaxed text-[#333333] dark:text-[#D4D4D4]">
          {goodFit.map((item) => (
            <li key={item} className="flex items-start gap-3">
              <span aria-hidden="true" className="mt-[9px] inline-block h-[6px] w-[6px] shrink-0 bg-neutral-900 dark:bg-white" />
              {item}
            </li>
          ))}
        </ul>
      </section>

      {/* ── How it works ────────────────────────────────────────────── */}
      <section aria-labelledby="how-it-works" className="mt-20">
        <SectionLabel id="how-it-works" className="mb-6">how it works</SectionLabel>
        <ol className="grid gap-3 sm:grid-cols-2">
          {steps.map((step) => (
            <li key={step.title} className="rounded-[20px] border border-neutral-200 p-5 dark:border-neutral-800">
              <span className="font-pixel text-sm text-neutral-500 dark:text-neutral-400">step {step.n}</span>
              <h3 className="mt-2 font-display text-lg font-semibold tracking-[-0.02em] text-neutral-900 dark:text-white">
                {step.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#333333] dark:text-[#D4D4D4]">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* ── Proof ───────────────────────────────────────────────────── */}
      <section aria-labelledby="recent-work" className="mt-20">
        <SectionLabel id="recent-work" className="mb-6">recent work</SectionLabel>
        <ul className="divide-y divide-neutral-100 border-y border-neutral-100 dark:divide-neutral-800 dark:border-neutral-800">
          {proof.map((project) => (
            <li key={project.slug}>
              <Link
                href={`/work/${project.slug}`}
                className="group flex items-start justify-between gap-4 py-4"
              >
                <span>
                  <span className="block font-display text-base font-semibold tracking-[-0.02em] text-neutral-900 group-hover:underline dark:text-white">
                    {project.title}
                  </span>
                  <span className="mt-1 block text-sm leading-snug text-neutral-600 dark:text-neutral-400">
                    {project.outcome}
                  </span>
                </span>
                <span className="mt-1 shrink-0 text-neutral-900 dark:text-white">
                  <PixelArrow kind="right" className="transition-transform duration-200 group-hover:translate-x-0.5" />
                  <span className="sr-only">Read case study</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-5 text-sm font-medium text-neutral-900 dark:text-neutral-100">
          <Link
            href="/work"
            className="group inline-flex items-center gap-2 border-b-[1.5px] border-neutral-300 py-1 transition-colors duration-200 hover:border-neutral-900 dark:border-neutral-700 dark:hover:border-white"
          >
            See all work
            <PixelArrow kind="right" className="transition-transform duration-200 group-hover:translate-x-0.5" />
          </Link>
        </div>
      </section>

      <section aria-labelledby="kind-words" className="mt-20">
        <SectionLabel id="kind-words">what people say</SectionLabel>
        <TestimonialCarousel items={testimonials} />
      </section>

      {/* ── Ask ─────────────────────────────────────────────────────── */}
      <section aria-labelledby="start" className="mt-20 rounded-[20px] border border-neutral-200 p-6 dark:border-neutral-800">
        <h2 id="start" className="font-display text-2xl font-semibold tracking-[-0.03em] text-neutral-900 dark:text-white">
          Have a project in mind?
        </h2>
        <p className="mb-5 mt-2 text-[15px] leading-relaxed text-[#333333] dark:text-[#D4D4D4]">
          Tell me what you&apos;re building. I&apos;ll tell you if I can help.
        </p>
        <Actions />
      </section>
    </section>
  );
}
