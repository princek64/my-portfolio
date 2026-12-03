import Image from "next/image";
import Link from "next/link";
import { FaLinkedinIn, FaXTwitter } from "react-icons/fa6";
import { socialLinks } from "./config";
import { IchieMark } from "./components/ichie-mark";

const flagships = [
  {
    title: "Community Christmas Map",
    outcome: "A website that helps people find a local Christmas Day event, made with Marmalade Trust and Scottish Tech Army.",
    role: "Design and build",
    stack: ["Figma", "Next.js", "MapLibre", "Motion"],
    year: 2026,
    url: "https://www.communitychristmas.org.uk",
    linkLabel: "Live site",
    slug: "community-christmas-map",
    image: "/work/logos/marmalade.png",
    imageBackground: "bg-[#193c34]",
    imageClassName: "object-contain p-1",
  },
  {
    title: "GetSociable",
    outcome: "Reviewed a live social events app, redesigned onboarding and discovery, and built interactive prototypes for developer handoff.",
    role: "Design engineer (contract)",
    stack: ["Figma", "AI prototyping"],
    year: 2026,
    url: "https://getsociable.app/",
    linkLabel: "Live app",
    slug: "getsociable",
    image: "/work/logos/getsociable.png",
    imageBackground: "bg-black",
    imageClassName: "object-contain p-1",
  },
  {
    title: "Ichie",
    outcome: "Designed and built a personal CRM for remembering the people you meet at events and following up afterwards.",
    role: "Product design and build",
    stack: ["React", "Next.js", "Supabase"],
    year: 2026,
    url: "https://ichie-web.vercel.app/",
    linkLabel: "Live app",
    slug: "ichie",
    image: "/work/logos/ichie.png",
    imageBackground: "bg-[#111111]",
    imageClassName: "object-cover scale-[4]",
  },
  {
    title: "Andy J. Egan Company",
    outcome: "Built time entry and credentialing tools for field workers, with a focus on reliable everyday use.",
    role: "Frontend developer",
    stack: ["Angular"],
    year: 2023,
    url: "https://www.andyegan.com/",
    linkLabel: "Company website",
    image: "/work/logos/egan.png",
    imageBackground: "bg-white",
    imageClassName: "object-contain p-1.5",
  }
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
            <span>open to design engineering and frontend roles in London</span>
          </div>

          <h1 className="mb-6 text-xl font-medium tracking-tight gradient-text">
            I design it.
            I build it.
          </h1>

          <div className="prose prose-neutral dark:prose-invert mb-8 text-[15px] leading-relaxed">
            <p>
              Design Engineer in London with seven years of experience across
              product design and engineering. I work on complex interfaces,
              design systems and interactive experiences, taking ideas from
              concept to production.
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

          <div className="flex flex-wrap gap-3 mb-12">
            <a
              href={socialLinks.email}
              className="inline-flex items-center gap-2 text-sm font-medium px-4 py-2 rounded-lg bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 hover:opacity-85 transition-opacity duration-200"
            >
              Get in touch
            </a>
            {[
              { href: socialLinks.linkedin, label: "LinkedIn", Icon: FaLinkedinIn },
              { href: socialLinks.twitter, label: "X", Icon: FaXTwitter },
            ].map(({ href, label, Icon }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noopener"
                className="inline-flex items-center gap-2 text-sm font-medium px-4 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-neutral-100 hover:bg-neutral-50 dark:hover:bg-neutral-900 transition-colors duration-200"
              >
                <Icon aria-hidden="true" className="size-4" />
                {label}
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            ))}
          </div>
        </div>
      </div>

      {/* ── Flagship projects ────────────────────────────────────────── */}
      <div>
        <h2 className="text-sm font-medium text-neutral-800 dark:text-neutral-200 mb-6 tracking-tight">
          featured work
        </h2>
        <div className="flex flex-col gap-3">
          {flagships.map((project) => {
            const inner = (
              <>
                <div
                  aria-hidden="true"
                  className={`w-16 h-16 sm:w-20 sm:h-20 rounded-lg flex-shrink-0 relative overflow-hidden border border-neutral-200/50 dark:border-neutral-800/50 ${project.imageBackground}`}
                >
                  {project.title === "Ichie" ? (
                    <IchieMark compact />
                  ) : (
                    <Image
                      src={project.image}
                      alt=""
                      fill
                      sizes="80px"
                      className={project.imageClassName}
                    />
                  )}
                </div>
                <div className="flex flex-col justify-center min-w-0">
                  <span className="text-sm font-medium text-neutral-900 dark:text-neutral-100 truncate">
                    {project.title}
                  </span>
                  <span className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-400 line-clamp-2 mt-0.5">
                    {project.outcome}
                  </span>
                  <span className="text-xs text-neutral-600 dark:text-neutral-300 mt-1">
                    {[project.role, ...project.stack].join(" · ")}
                  </span>
                </div>
              </>
            );

            return (
            <div key={project.title} className="featured-card group">
              {project.slug ? (
                <Link
                  href={`/work/${project.slug}`}
                  className="flex gap-[14px] flex-1 min-w-0"
                >
                  {inner}
                </Link>
              ) : (
                <a
                  href={project.url}
                  target="_blank"
                  rel="noopener"
                  className="flex gap-[14px] flex-1 min-w-0"
                >
                  {inner}
                  <span className="sr-only">({project.linkLabel}, opens in a new tab)</span>
                </a>
              )}
              {project.url && (
                <a
                  href={project.url}
                  target="_blank"
                  rel="noopener"
                  aria-label={`${project.title} ${project.linkLabel} (opens in a new tab)`}
                  className="self-center text-neutral-400 dark:text-neutral-500 hover:text-[#47a3f3] dark:hover:text-[#4c97f8] transition-colors"
                  tabIndex={project.slug ? undefined : -1}
                  aria-hidden={project.slug ? undefined : true}
                >
                  <span aria-hidden="true">{"↗︎"}</span>
                </a>
              )}
            </div>
            );
          })}
        </div>

        <Link
          href="/work"
          className="inline-block text-sm font-medium text-neutral-500 dark:text-neutral-400 mt-8 hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors duration-200"
        >
          view all work →
        </Link>
      </div>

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
