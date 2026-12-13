import Image from "next/image";
import Link from "next/link";
import { socialLinks } from "./config";
import { ProjectShowcase } from "./components/project-showcase";
import { featured } from "./components/showcase-data";
import { PillLink, ArrowRight, ArrowUpRight, PixelArrow } from "./components/pill-link";
import { PixelDot, SectionLabel } from "./components/pixel-ui";
import { HeroHeadline } from "./components/hero-headline";
import { TestimonialCarousel } from "./components/testimonial-carousel";
import { testimonials } from "./components/testimonials-data";
import { FaXTwitter, FaGithub, FaLinkedinIn, FaDribbble } from "react-icons/fa6";
import { personalProjects } from "./work/work-data";

export const metadata = { alternates: { canonical: "/" } };

// The page is rebuilt every hour, so the wrapped strip appears in December and goes away after January.
export const revalidate = 3600;

function showWrappedStrip(now = new Date()) {
  const month = now.getUTCMonth();
  return month === 11 || month === 0;
}

export default function Page() {
  const wrappedStrip = showWrappedStrip();
  return (
    <section className="animate-page-enter">
      {/* ── Hero ─────────────────────────────────────────────────────── */}
      <div className="sm:grid sm:grid-cols-[minmax(0,1fr)_160px] sm:items-start sm:gap-x-8 sm:gap-y-0">
        <a
          href={socialLinks.linkedin}
          target="_blank"
          rel="noopener"
          className="group/photo mb-10 block rounded-full sm:col-start-2 sm:row-start-1 sm:mb-0 [&:focus-visible_img+img]:opacity-100"
        >
          {/* Hover (or keyboard focus) and the photo becomes my cat: same circle, same
              dark backdrop, same black and white, so it reads as one portrait swapping. */}
          <span className="group relative mx-auto block size-40">
            <Image
              src="/profile.png"
              alt="Prince Kukreja"
              className="block rounded-full bg-gray-100"
              unoptimized
              width={160}
              height={160}
              priority
            />
            <Image
              src="/profile-cat.jpg"
              alt=""
              aria-hidden="true"
              className="absolute inset-0 block rounded-full opacity-0 transition-opacity duration-300 ease-out group-hover:opacity-100 motion-reduce:transition-none"
              unoptimized
              width={160}
              height={160}
            />
          </span>
          <span className="sr-only">(opens in a new tab)</span>
        </a>

        <div className="sm:col-start-1 sm:row-start-1">
          {/* Status indicator */}
          <div className="mb-5 flex items-center gap-2.5 text-sm font-medium text-neutral-600 dark:text-neutral-400">
            <PixelDot />
            <span>Design engineer in London · Open to roles and projects</span>
          </div>

          <HeroHeadline />
        </div>

        {/* The bio and buttons run the full width under the photo, so no space is left empty. */}
        <div className="sm:col-span-2 sm:row-start-2">
          <div className="prose prose-neutral dark:prose-invert mb-6 max-w-none text-[15px] leading-relaxed">
            <p>
              I&apos;ve spent seven years building for the web. I started in frontend and got curious about the decisions
              behind the screens I was building. That&apos;s what drew me to design, so I did an MA in Digital Media
              Design. Now I get involved earlier: I talk to users, find where they get stuck, and design and build a
              simpler way to do what they came to do.
            </p>
          </div>

          {/* What I bring, in three short columns. */}
          <ul className="mb-6 grid gap-x-6 gap-y-4 sm:grid-cols-3">
            {[
              { title: "Product design", text: "User interviews, prototypes and usability testing." },
              { title: "Design systems", text: "Reusable components that work in Figma and in code." },
              { title: "Frontend", text: "Accessible interfaces built with React, Next.js and Vue." },
            ].map(({ title, text }) => (
              <li key={title} className="border-t border-neutral-200 pt-3 dark:border-neutral-800">
                <span className="block font-display text-sm font-semibold tracking-[-0.01em] text-neutral-900 dark:text-white">
                  {title}
                </span>
                <span className="mt-1 block text-sm leading-snug text-neutral-600 dark:text-neutral-400">{text}</span>
              </li>
            ))}
          </ul>

          <div className="prose prose-neutral dark:prose-invert mb-8 max-w-none text-[15px] leading-relaxed">
            <p>
              I&apos;m building{" "}
              <a
                href="https://www.londondesignguide.co.uk/"
                target="_blank"
                rel="noopener"
              >
                London Design Guide
                <span className="sr-only">(opens in a new tab)</span>
              </a>{" "}
              to help designers find events, communities and jobs across the city.
            </p>
          </div>

          <div className="mb-12 flex flex-wrap items-center gap-x-5 gap-y-3">
            <Link
              href="/work-with-me"
              className="inline-flex items-center gap-2 font-display text-sm font-semibold px-4 py-2 rounded-lg bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 hover:opacity-85 transition-opacity duration-200"
            >
              Get in touch
            </Link>
            <ul className="flex items-center gap-1 text-lg text-neutral-500 dark:text-neutral-400">
              {[
                { href: socialLinks.linkedin, label: "LinkedIn", Icon: FaLinkedinIn },
                { href: socialLinks.github, label: "GitHub", Icon: FaGithub },
                { href: "https://x.com/pixelprincedev", label: "X", Icon: FaXTwitter },
                { href: socialLinks.dribbble, label: "Dribbble", Icon: FaDribbble },
              ].map(({ href, label, Icon }) => (
                <li key={label}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener"
                    aria-label={label}
                    className="relative flex h-9 w-9 items-center justify-center rounded-lg transition-colors duration-200 before:absolute before:-inset-0.5 before:content-[''] hover:text-neutral-900 dark:hover:text-white"
                  >
                    <Icon aria-hidden="true" />
                    <span className="sr-only">(opens in a new tab)</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* ── Selected work ────────────────────────────────────────────── */}
      <section aria-labelledby="selected-work" className="mt-8">
        <SectionLabel id="selected-work">recent work</SectionLabel>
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


      <section aria-labelledby="playground" className="mt-20">
        <SectionLabel id="playground" className="mb-1">playground</SectionLabel>
        <p className="mt-1 mb-6 text-sm text-neutral-500 dark:text-neutral-400">
          Things I make out of curiosity.
        </p>
        {wrappedStrip && (
          <Link
            href="/wrapped"
            className="group mb-8 flex items-center justify-between gap-4 rounded-xl border border-neutral-200 px-4 py-3 text-sm transition-colors duration-200 hover:border-neutral-400 dark:border-neutral-800 dark:hover:border-neutral-600"
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <PixelDot />
              <span className="font-pixel text-neutral-500 dark:text-neutral-400">new</span>
              <span className="truncate font-medium text-neutral-900 dark:text-white">
                My 2026 in London events
              </span>
            </span>
            <span className="flex shrink-0 items-center gap-2 font-medium text-neutral-900 dark:text-white">
              <span className="max-sm:hidden">See it</span>
              <PixelArrow kind="right" className="transition-transform duration-200 group-hover:translate-x-0.5" />
            </span>
          </Link>
        )}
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


      <section aria-labelledby="kind-words" className="mt-20">
        <SectionLabel id="kind-words">what people say</SectionLabel>
        <TestimonialCarousel items={testimonials} />
      </section>

      {/* ── Human section ─────────────────────────────────────────────── */}
      <div className="mb-4 mt-6 pt-6 border-t border-neutral-100 dark:border-neutral-800">
        <div className="prose prose-neutral dark:prose-invert text-[15px] leading-relaxed mb-8">
          <p>
            When I'm not designing or coding, I'm usually throwing pottery, taking photos, brewing coffee at home, watching anime or listening to Pink Floyd. I also lead a small volunteer team at{" "}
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
