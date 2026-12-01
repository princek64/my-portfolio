import Image from "next/image";
import Link from "next/link";
import { socialLinks } from "./config";
import { ProjectShowcase, type Showcase } from "./components/project-showcase";
import { personalProjects } from "./work/work-data";

const featured: Showcase[] = [
  {
    title: "Community Christmas Map",
    year: 2026,
    description: "Designed and built a website, with Marmalade Trust and Scottish Tech Army, that helps people on their own at Christmas find a local event.",
    tags: ["Product design", "Development", "Accessibility"],
    slug: "community-christmas-map",
    url: "https://www.communitychristmas.org.uk",
    linkLabel: "Live site",
    background: "bg-[#193c34]",
    aspect: "aspect-[640/340]",
    priority: true,
    images: [
      { src: "/work/community-christmas-map/web-staff-overview.png", width: 2880, height: 1800, left: 5, top: 7, size: 64, sizes: "(max-width: 640px) 64vw, 410px", screen: true },
      { src: "/work/community-christmas-map/mobile-christmas-day.png", width: 802, height: 1626, left: 65.5, top: 4, size: 23.5, sizes: "(max-width: 640px) 24vw, 150px" },
    ],
  },
  {
    title: "GetSociable",
    year: 2026,
    description: "Led the redesign of a social events app and built an interactive design console so the team could review real interactions on phones.",
    tags: ["Product design", "Design systems", "Prototyping"],
    slug: "getsociable",
    url: "https://getsociable.app/",
    linkLabel: "Live app",
    background: "bg-[#0a0a0a]",
    aspect: "aspect-[308/260]",
    images: [
      { src: "/work/getsociable/search-categories.png", width: 802, height: 1626, left: 13, top: 16, size: 40, sizes: "(max-width: 640px) 36vw, 124px", rotate: -5, layer: "back" },
      { src: "/work/getsociable/group-plans.png", width: 802, height: 1626, left: 47, top: 16, size: 40, sizes: "(max-width: 640px) 36vw, 124px", rotate: 5, layer: "back" },
      { src: "/work/getsociable/home.png", width: 802, height: 1626, left: 26, top: 9, size: 48, sizes: "(max-width: 640px) 42vw, 148px", layer: "front" },
    ],
  },
  {
    title: "Ichie",
    year: 2026,
    description: "Designed and built a personal CRM for remembering the people you meet at events and what you talked about.",
    tags: ["Product design", "Development"],
    slug: "ichie",
    url: "https://ichie-web.vercel.app/",
    linkLabel: "Live app",
    background: "bg-[#cdc7ee]",
    aspect: "aspect-[308/260]",
    images: [
      { src: "/work/ichie/people-redacted.png", width: 802, height: 1626, left: 13, top: 16, size: 40, sizes: "(max-width: 640px) 36vw, 124px", rotate: -5, layer: "back" },
      { src: "/work/ichie/event-detail.png", width: 802, height: 1626, left: 47, top: 16, size: 40, sizes: "(max-width: 640px) 36vw, 124px", rotate: 5, layer: "back" },
      { src: "/work/ichie/moments.png", width: 802, height: 1626, left: 26, top: 9, size: 48, sizes: "(max-width: 640px) 42vw, 148px", layer: "front" },
    ],
  },
];

const testimonials = [
  {
    quote:
      "Prince took ownership of the project from the initial brief right through to completion, leading the design and development and keeping everything on schedule.",
    name: "Lorna Collingwood",
    role: "Client · Community Christmas, Marmalade Trust",
    photo: "/work/testimonials/lorna.webp",
  },
  {
    quote:
      "Prince took ownership of the redesign end-to-end, reviewing previous user research, conducting new user testing, and translating insights into meaningful improvements.",
    name: "Peter McCleery",
    role: "Founder & CEO · GetSociable",
    photo: "/work/testimonials/peter.webp",
  },
  {
    quote:
      "His approach to front end development seamlessly blended technical expertise with user-centered design principles.",
    name: "Robert Armbrister",
    role: "President/CEO · SPARK Business Works",
    photo: "/work/testimonials/robert.webp",
  },
];

export default function Page() {
  return (
    <section className="animate-page-enter">
      {/* ── Hero ─────────────────────────────────────────────────────── */}
      <div className="sm:grid sm:grid-cols-[minmax(0,1fr)_160px] sm:items-start sm:gap-8">
        <a
          href={socialLinks.linkedin}
          target="_blank"
          rel="noopener"
          className="mb-10 block sm:col-start-2 sm:row-start-1 sm:mb-0"
        >
          <Image
            src="/profile.png"
            alt="Profile photo"
            className="mx-auto block rounded-full bg-gray-100 transition-opacity duration-200 hover:opacity-90"
            unoptimized
            width={160}
            height={160}
            priority
          />
          <span className="sr-only">(opens in a new tab)</span>
        </a>

        <div className="sm:col-start-1 sm:row-start-1">
          {/* Status indicator */}
          <div className="flex items-center gap-2 mb-4 text-sm text-neutral-500 dark:text-neutral-400">
            <span>open to design engineering and product design roles in London</span>
          </div>

          <h1 className="mb-6 text-xl font-medium tracking-tight gradient-text">
            I design it.
            I build it.
          </h1>

          <div className="prose prose-neutral dark:prose-invert mb-8 text-[15px] leading-relaxed">
            <p>
              Product designer and design engineer in London, with seven
              years of experience. I design interfaces, build them in code,
              and take ideas from concept to production.
            </p>
            <p>
              Currently building{" "}
              <a
                href="https://www.londondesignguide.co.uk/"
                target="_blank"
                rel="noopener"
              >
                London Design Guide
                <span className="sr-only">(opens in a new tab)</span>
              </a>
              .
            </p>
          </div>

          <div className="flex gap-4 mb-12">
            <a
              href={socialLinks.email}
              className="inline-flex items-center gap-2 text-sm font-medium px-4 py-2 rounded-lg bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 hover:opacity-85 transition-opacity duration-200"
            >
              Get in touch
            </a>
          </div>
        </div>
      </div>

      {/* ── Selected work ────────────────────────────────────────────── */}
      <section aria-labelledby="selected-work">
        <h2
          id="selected-work"
          className="text-sm font-medium text-neutral-800 dark:text-neutral-200 mb-6 tracking-tight"
        >
          selected work
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-12">
          {featured.map((project, index) => (
            <div key={project.slug} className={index === 0 ? "flex sm:col-span-2" : "flex"}>
              <ProjectShowcase {...project} />
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="kind-words" className="mt-16">
        <h2
          id="kind-words"
          className="text-sm font-medium text-neutral-800 dark:text-neutral-200 mb-6 tracking-tight"
        >
          kind words
        </h2>
        <ul className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {testimonials.map(({ quote, name, role, photo }) => (
            <li key={name} className="flex">
              <figure className="flex w-full flex-col rounded-xl border border-neutral-200 dark:border-neutral-800 p-4">
                <figcaption className="flex items-start gap-3 sm:min-h-[2.75rem]">
                  {photo ? (
                    <Image
                      src={photo}
                      alt=""
                      width={40}
                      height={40}
                      className="h-10 w-10 shrink-0 rounded-full object-cover"
                    />
                  ) : (
                    <span
                      aria-hidden="true"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-neutral-200 dark:bg-neutral-800 text-xs font-medium text-neutral-600 dark:text-neutral-300"
                    >
                      {name.split(" ").map((part) => part[0]).join("")}
                    </span>
                  )}
                  <span className="min-w-0">
                    <span className="block text-sm font-medium leading-tight text-neutral-900 dark:text-neutral-100">
                      {name}
                    </span>
                    <span className="block mt-0.5 text-xs leading-snug text-neutral-600 dark:text-neutral-400">
                      {role}
                    </span>
                  </span>
                </figcaption>
                <blockquote className="mt-4">
                  <p className="text-sm leading-relaxed text-neutral-900 dark:text-neutral-100">
                    {"\u201C"}{quote}{"\u201D"}
                  </p>
                </blockquote>
              </figure>
            </li>
          ))}
        </ul>
        <a
          href={socialLinks.linkedinRecommendations}
          target="_blank"
          rel="noopener"
          className="mt-4 inline-flex items-center gap-1 text-sm text-neutral-700 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors"
        >
          <span>More on LinkedIn</span>
          <span className="text-xs" aria-hidden="true">{"\u2197\uFE0E"}</span>
          <span className="sr-only">(opens in a new tab)</span>
        </a>
      </section>

      <section aria-labelledby="playground" className="mt-16">
        <h2
          id="playground"
          className="text-sm font-medium text-neutral-800 dark:text-neutral-200 tracking-tight"
        >
          playground
        </h2>
        <p className="mt-1 mb-6 text-sm text-neutral-500 dark:text-neutral-400">
          Things I make out of curiosity.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-10">
          {personalProjects.map(({ title, href, preview, description }) => {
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
                    <span aria-hidden="true">{external ? "\u2197\uFE0E" : "→"}</span>
                    {external && <span className="sr-only">(opens in a new tab)</span>}
                  </h3>
                </a>
                <p className="mt-1 text-sm leading-relaxed text-[#333333] dark:text-[#D4D4D4]">
                  {description}
                </p>
              </article>
            );
          })}
        </div>

        <div className="mt-10 flex flex-wrap gap-x-8 gap-y-3 text-sm font-medium">
          <Link
            href="/playground"
            className="text-neutral-700 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors duration-200"
          >
            try the experiments →
          </Link>
          <Link
            href="/work"
            className="text-neutral-700 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors duration-200"
          >
            view all work →
          </Link>
        </div>
      </section>

      {/* ── Human section ─────────────────────────────────────────────── */}
      <div className="mb-4 mt-6 pt-6 border-t border-neutral-100 dark:border-neutral-800">
        <div className="prose prose-neutral dark:prose-invert text-[15px] leading-relaxed mb-8">
          <p>
            When I'm not designing or coding, I'm usually throwing pottery, taking photos, or volunteering at London tech events like Droidcon and React Advanced. I also lead a small volunteer team at{" "}
            <a
              href="https://www.scottishtecharmy.org/"
              target="_blank"
              rel="noopener"
              className="underline decoration-neutral-400 dark:decoration-neutral-600 underline-offset-2 decoration-[0.1em] hover:decoration-neutral-600 dark:hover:decoration-neutral-400 transition-all text-neutral-800 dark:text-neutral-200"
            >
              Scottish Tech Army
              <span className="sr-only">(opens in a new tab)</span>
            </a>.
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-5 md:grid-rows-2 gap-3 md:h-[340px]">
          <figure className="relative col-span-2 md:col-span-3 md:row-span-2 h-64 md:h-auto overflow-hidden rounded-2xl bg-neutral-100 dark:bg-neutral-900">
            <Image
              src="/photos/photo4.jpg"
              alt="Person working on a pottery wheel"
              fill
              className="object-cover transition-transform duration-500 hover:scale-[1.03]"
              sizes="(max-width: 768px) 100vw, 60vw"
            />
            <figcaption className="absolute bottom-0 left-0 right-0 px-4 py-3 text-xs font-medium text-white bg-gradient-to-t from-black/60 to-transparent">
              Clay studies
            </figcaption>
          </figure>
          <figure className="relative h-36 md:col-span-2 md:h-auto overflow-hidden rounded-2xl bg-neutral-100 dark:bg-neutral-900">
            <Image
              src="/photos/photo11.jpg"
              alt="React Advanced Conference, London"
              fill
              className="object-cover transition-transform duration-500 hover:scale-[1.03]"
              sizes="(max-width: 768px) 50vw, 40vw"
            />
            <figcaption className="absolute bottom-0 left-0 right-0 px-3 py-2 text-xs font-medium text-white bg-gradient-to-t from-black/60 to-transparent">
              React Advanced
            </figcaption>
          </figure>
          <figure className="relative h-36 md:col-span-2 md:h-auto overflow-hidden rounded-2xl bg-neutral-100 dark:bg-neutral-900">
            <Image
              src="/photos/photo5.jpg"
              alt="Person working on a laptop with mountain view"
              fill
              className="object-cover transition-transform duration-500 hover:scale-[1.03]"
              sizes="(max-width: 768px) 50vw, 40vw"
            />
            <figcaption className="absolute bottom-0 left-0 right-0 px-3 py-2 text-xs font-medium text-white bg-gradient-to-t from-black/60 to-transparent">
              Field notes
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
