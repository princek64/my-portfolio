import Image from "next/image";
import Link from "next/link";
import { socialLinks } from "./config";
import { ProjectShowcase } from "./components/project-showcase";
import { featured } from "./components/showcase-data";
import { PillLink, ArrowRight, ArrowUpRight } from "./components/pill-link";
import { personalProjects } from "./work/work-data";

const testimonials = [
  {
    quote:
      "Prince took ownership of the project from the initial brief right through to completion, leading the design and development and keeping everything on schedule.",
    name: "Lorna Collingwood",
    slot: "feature" as "feature" | "tall" | "wide" | "strip" | "card",
    role: "Client · Community Christmas, Marmalade Trust",
    photo: "/work/testimonials/lorna.webp",
  },
  {
    quote:
      "His approach to front end development seamlessly blended technical expertise with user-centered design principles.",
    name: "Robert Armbrister",
    slot: "card" as "feature" | "tall" | "wide" | "strip" | "card",
    role: "President/CEO · SPARK Business Works",
    photo: "/work/testimonials/robert.webp",
  },
  {
    quote:
      "Prince took ownership of the redesign end-to-end, reviewing previous user research, conducting new user testing, and translating insights into meaningful improvements.",
    name: "Peter McCleery",
    slot: "tall" as "feature" | "tall" | "wide" | "strip" | "card",
    role: "Founder & CEO · GetSociable",
    photo: "/work/testimonials/peter.webp",
  },
  {
    quote:
      "He consistently combined strong frontend and UI/UX skills with excellent communication and a genuine ability to understand client needs and translate them into effective technical solutions.",
    name: "Nikki Perk",
    slot: "card" as "feature" | "tall" | "wide" | "strip" | "card",
    role: "Senior colleague",
    photo: "/work/testimonials/nikki.webp",
  },
  {
    quote:
      "Prince truly stands out as one of the most authentic and motivated individuals I've had the privilege of collaborating with.",
    name: "Emanuel Pelean",
    slot: "card" as "feature" | "tall" | "wide" | "strip" | "card",
    role: "Sr. Staff Technical Product Manager · GE Aerospace",
    photo: "/work/testimonials/emanuel.webp",
  },
  {
    quote:
      "Prince is such a fun developer to work with. His positive attitude is contagious and spreads to the entire project team.",
    name: "Tyler Buell",
    slot: "wide" as "feature" | "tall" | "wide" | "strip" | "card",
    role: "Senior Software Engineer · Ludus",
    photo: "/work/testimonials/tyler.webp",
  },
  {
    quote:
      "Prince is a great developer, and his attitude is the best to have on a team. He was very quick to learn and never backed down from a challenge.",
    name: "Sepehr Alizadeh",
    slot: "strip" as "feature" | "tall" | "wide" | "strip" | "card",
    role: "Component Library Engineer · Koyfin",
    photo: "/work/testimonials/sepehr.webp",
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
        <div className="mt-10">
          <PillLink href="/work" variant="primary">
            View all work
          </PillLink>
        </div>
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
          {personalProjects.map(({ title, href, preview, description, shows }) => {
            const external = !href.startsWith("/");
            return (
              <article key={href}>
                <a
                  href={href}
                  {...(external ? { target: "_blank", rel: "noopener" } : {})}
                  className="group block rounded-[20px]"
                >
                  <Image
                    src={preview}
                    alt=""
                    width={1200}
                    height={630}
                    sizes="(max-width: 680px) 100vw, 308px"
                    className="w-full h-auto rounded-[20px] border border-neutral-200 dark:border-neutral-800 transition-colors duration-200 group-hover:border-neutral-400 dark:group-hover:border-neutral-600"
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

        <div className="mt-10 flex flex-wrap gap-3">
          <PillLink href="/playground">Try the experiments</PillLink>
        </div>
      </section>

      <section aria-labelledby="kind-words" className="mt-16">
        <h2
          id="kind-words"
          className="text-sm font-medium text-neutral-800 dark:text-neutral-200 mb-6 tracking-tight"
        >
          what people say
        </h2>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {testimonials.map(({ quote, name, role, photo, slot }) => {
            const feature = slot === "feature";
            const strip = slot === "strip";
            const box = {
              feature: "sm:col-span-2 bg-neutral-900 text-white dark:bg-white dark:text-neutral-900",
              tall: "sm:row-span-2 border border-neutral-200 dark:border-neutral-800",
              wide: "sm:col-span-2 border border-neutral-200 dark:border-neutral-800",
              strip: "sm:col-span-3 bg-neutral-100 dark:bg-neutral-900",
              card: "border border-neutral-200 dark:border-neutral-800",
            }[slot ?? "card"];
            const muted = feature ? "text-neutral-300 dark:text-neutral-600" : "text-neutral-600 dark:text-neutral-400";
            return (
              <li key={name} className={`flex ${box.split(" ").filter((c) => c.startsWith("sm:col-span") || c.startsWith("sm:row-span")).join(" ")}`}>
                <figure
                  className={`flex w-full flex-col rounded-2xl p-5 ${strip ? "sm:flex-row sm:items-start sm:gap-10" : ""} ${box.split(" ").filter((c) => !c.startsWith("sm:col-span") && !c.startsWith("sm:row-span")).join(" ")}`}
                >
                  <figcaption className={`flex items-start gap-3 ${strip ? "sm:w-60 sm:shrink-0" : ""}`}>
                    {photo ? (
                      <Image
                        src={photo}
                        alt=""
                        width={feature ? 56 : 40}
                        height={feature ? 56 : 40}
                        className={`${feature ? "h-14 w-14" : "h-10 w-10"} shrink-0 rounded-full object-cover`}
                      />
                    ) : (
                      <span
                        aria-hidden="true"
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-neutral-200 text-xs font-medium text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300"
                      >
                        {name.split(" ").map((part) => part[0]).join("")}
                      </span>
                    )}
                    <span className="min-w-0">
                      <span className="block text-sm font-medium leading-tight">{name}</span>
                      <span className={`mt-0.5 block text-xs leading-snug ${muted}`}>{role}</span>
                    </span>
                  </figcaption>
                  <blockquote className={strip ? "mt-4 sm:mt-0" : "mt-4"}>
                    <p className={`${feature ? "text-base sm:text-lg" : "text-sm"} leading-relaxed`}>
                      {"\u201C"}{quote}{"\u201D"}
                    </p>
                  </blockquote>
                </figure>
              </li>
            );
          })}
        </ul>
      </section>

      {/* ── Human section ─────────────────────────────────────────────── */}
      <div className="mb-4 mt-6 pt-6 border-t border-neutral-100 dark:border-neutral-800">
        <div className="prose prose-neutral dark:prose-invert text-[15px] leading-relaxed mb-8">
          <p>
            When I'm not designing or coding, I'm usually throwing pottery, taking photos, tinkering with AI, watching anime or listening to Pink Floyd. I also lead a small volunteer team at{" "}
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
