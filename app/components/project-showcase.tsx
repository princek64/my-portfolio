import Image from "next/image";
import Link from "next/link";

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
  slug: string;
  url?: string;
  linkLabel?: string;
  background: string;
  aspect: string;
  images: StageImage[];
  stats?: { value: string; label: string }[];
  statsTitle?: string;
  priority?: boolean;
};

export function ProjectShowcase({
  title,
  year,
  description,
  tags,
  slug,
  url,
  linkLabel,
  background,
  aspect,
  images,
  stats,
  statsTitle,
  priority,
}: Showcase) {
  return (
    <article className="group flex w-full flex-col">
      <Link
        href={`/work/${slug}`}
        aria-hidden="true"
        tabIndex={-1}
        className={`relative block w-full overflow-hidden rounded-2xl border border-neutral-200/50 dark:border-neutral-800/50 transition-colors duration-200 group-hover:border-neutral-400 dark:group-hover:border-neutral-600 ${aspect} ${background}`}
        style={{ containerType: "inline-size" }}
      >
        {stats && (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-neutral-900 dark:text-neutral-100">
            {statsTitle && (
              <p className="text-neutral-500 dark:text-neutral-400" style={{ fontSize: "2.4cqw", marginBottom: "3cqw" }}>
                {statsTitle}
              </p>
            )}
            <div className="flex items-end" style={{ gap: "7cqw" }}>
              {stats.map((stat) => (
                <div key={stat.label} className="text-center">
                  <p className="font-semibold tracking-tight tabular-nums leading-none" style={{ fontSize: "10cqw" }}>
                    {stat.value}
                  </p>
                  <p className="text-neutral-600 dark:text-neutral-400" style={{ fontSize: "2.4cqw", marginTop: "1.6cqw" }}>
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
        {images.map((image) => (
          <Image
            key={image.src}
            src={image.src}
            alt=""
            width={image.width}
            height={image.height}
            sizes={image.sizes}
            priority={priority}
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
      </Link>

      <div className="flex justify-between items-start gap-3 mt-4">
        <Link
          href={`/work/${slug}`}
          className="text-black dark:text-white font-semibold tracking-tight text-lg leading-tight hover:text-[#47a3f3] dark:hover:text-[#4c97f8] transition-colors duration-200"
        >
          {title}
        </Link>
        <span className="text-neutral-500 dark:text-neutral-400 tabular-nums text-xs font-mono shrink-0 pt-1">
          {year}
        </span>
      </div>

      <p className="mt-2 text-sm leading-relaxed text-[#333333] dark:text-[#D4D4D4]">
        {description}
      </p>

      <ul className="mt-3 flex flex-wrap gap-1.5">
        {tags.map((tag) => (
          <li
            key={tag}
            className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300"
          >
            {tag}
          </li>
        ))}
      </ul>

      <div className="mt-auto pt-2 flex flex-wrap items-center gap-x-5 text-sm">
        <Link
          href={`/work/${slug}`}
          className="inline-flex min-h-11 items-center font-medium text-neutral-900 dark:text-neutral-100 hover:text-[#47a3f3] dark:hover:text-[#4c97f8] transition-colors"
        >
          Read case study →
        </Link>
        {url && (
          <a
            href={url}
            target="_blank"
            rel="noopener"
            className="inline-flex min-h-11 items-center gap-1 text-neutral-700 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors"
          >
            <span>{linkLabel || "Live site"}</span>
            <span className="text-xs" aria-hidden="true">{"↗︎"}</span>
            <span className="sr-only">for {title} (opens in a new tab)</span>
          </a>
        )}
      </div>
    </article>
  );
}
