import type React from "react";
import Image from "next/image";
import Link from "next/link";
import { PixelArrow } from "./pill-link";

export type StageImage = {
  src: string;
  width: number;
  height: number;
  left: number;
  top: number;
  size: number;
  sizes: string;
  screen?: boolean;
  rotate?: number;
  layer?: "front" | "back";
};

export type Showcase = {
  title: string;
  year: number;
  description: string;
  tags: string[];
  outcome?: string;
  /** The case study at /work/<slug>. Leave out for a project that only has a live site: the card then links to that. */
  slug?: string;
  url?: string;
  linkLabel?: string;
  background: string;
  aspect: string;
  images: StageImage[];
  priority?: boolean;
};

export function ProjectShowcase({
  title,
  year,
  description,
  tags,
  outcome,
  slug,
  url,
  linkLabel,
  background,
  aspect,
  images,
  priority,
}: Showcase) {
  // With a case study, the picture and title go there. With only a live site,
  // they go to the site in a new tab.
  const href = slug ? `/work/${slug}` : (url as string);
  const external = !slug;
  const Anchor = ({ className, style, children, ...rest }: React.ComponentProps<"a">) =>
    external ? (
      <a href={href} target="_blank" rel="noopener" className={className} style={style} {...rest}>
        {children}
      </a>
    ) : (
      <Link href={href} className={className} style={style} {...(rest as object)}>
        {children}
      </Link>
    );
  return (
    <article className="group flex w-full flex-col">
      <Anchor
        aria-hidden="true"
        tabIndex={-1}
        className={`relative block w-full overflow-hidden rounded-card border border-neutral-200 transition-[transform,border-color] duration-500 motion-safe:group-hover:-translate-y-2 group-hover:border-neutral-400 dark:border-neutral-800 dark:group-hover:border-neutral-600 ${aspect} ${background}`}
        style={{ containerType: "inline-size" }}
      >
        {images.map((image) => (
          <Image
            key={image.src}
            src={image.src}
            alt=""
            width={image.width}
            height={image.height}
            sizes={image.sizes}
            preload={priority}
            className="absolute"
            style={{
              left: `${image.left}cqw`,
              top: `${image.top}cqw`,
              width: `${image.size}cqw`,
              height: "auto",
              ...(image.rotate && {
                transform: `rotate(${image.rotate}deg)`,
                transformOrigin: "50% 100%",
              }),
              ...(image.layer === "front" && {
                filter: "drop-shadow(0 1.4cqw 2.6cqw rgba(0,0,0,0.38))",
              }),
              ...(image.layer === "back" && {
                filter: "brightness(0.8) drop-shadow(0 1.4cqw 2.6cqw rgba(0,0,0,0.22))",
              }),
              ...(image.screen && {
                borderRadius: "1.6cqw",
                border: "1px solid rgba(127,127,127,0.25)",
              }),
            }}
          />
        ))}
      </Anchor>

      <div className="flex justify-between items-start gap-3 mt-4">
        <Anchor
          className="text-neutral-900 dark:text-white font-display font-semibold tracking-[-0.025em] text-xl leading-tight hover:text-link transition-colors duration-200"
        >
          {title}
          {external && <span className="sr-only"> (opens in a new tab)</span>}
        </Anchor>
        <span className="text-neutral-500 dark:text-neutral-400 font-pixel text-sm shrink-0 pt-1">
          {year}
        </span>
      </div>

      <p className="mt-2 text-sm leading-[22px] text-neutral-800 dark:text-neutral-300">
        {description}
      </p>

      {outcome && (
        <p className="mt-3 border-l-2 border-neutral-300 pl-3 text-sm leading-5 text-neutral-900 dark:border-neutral-600 dark:text-neutral-100">
          <span className="mr-1 font-semibold text-neutral-900 dark:text-white">Result:</span> {outcome}
        </p>
      )}

      <ul className="mt-3 flex flex-wrap gap-1.5">
        {tags.map((tag) => (
          <li
            key={tag}
            className="px-2 py-0.5 rounded-md text-xs font-medium bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300"
          >
            {tag}
          </li>
        ))}
      </ul>

      <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-2 pt-4 text-sm font-medium text-neutral-900 dark:text-neutral-100">
        {slug && (
          <Link
            href={`/work/${slug}`}
            className="group/cta relative inline-flex items-center gap-2 border-b-[1.5px] border-neutral-300 py-1 transition-colors duration-200 before:absolute before:-inset-y-2 before:inset-x-0 before:content-[''] hover:border-neutral-900 dark:border-neutral-700 dark:hover:border-white"
          >
            <span>Read case study</span>
            <PixelArrow kind="right" className="transition-transform duration-200 group-hover/cta:translate-x-0.5" />
          </Link>
        )}
        {url && (
          <>
            {slug && <i aria-hidden="true" className="inline-block h-[5px] w-[5px] bg-neutral-300 dark:bg-neutral-700" />}
            <a
              href={url}
              target="_blank"
              rel="noopener"
              className="group/ext relative inline-flex items-center gap-2 border-b-[1.5px] border-neutral-300 py-1 transition-colors duration-200 before:absolute before:-inset-y-2 before:inset-x-0 before:content-[''] hover:border-neutral-900 dark:border-neutral-700 dark:hover:border-white"
            >
              <span>{linkLabel || "Live site"}</span>
              <PixelArrow kind="up" className="transition-transform duration-200 group-hover/ext:-translate-y-0.5 group-hover/ext:translate-x-0.5" />
              <span className="sr-only">for {title} (opens in a new tab)</span>
            </a>
          </>
        )}
      </div>
    </article>
  );
}
