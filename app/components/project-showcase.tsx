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
};

export type Showcase = {
  title: string;
  year: number;
  description: string;
  label: string;
  tags: string[];
  slug: string;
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
  label,
  tags,
  slug,
  url,
  linkLabel,
  background,
  aspect,
  images,
  priority,
}: Showcase) {
  return (
    <article className="group flex flex-col">
      <Link
        href={`/work/${slug}`}
        aria-hidden="true"
        tabIndex={-1}
        className={`relative block w-full overflow-hidden rounded-2xl border border-neutral-200/50 dark:border-neutral-800/50 transition-colors duration-200 group-hover:border-neutral-400 dark:group-hover:border-neutral-600 ${aspect} ${background}`}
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
            priority={priority}
            className="absolute"
            style={{
              left: `${image.left}cqw`,
              top: `${image.top}cqw`,
              width: `${image.size}cqw`,
              height: "auto",
              ...(image.screen && {
                borderRadius: "1.6cqw",
                border: "1px solid rgba(255,255,255,0.12)",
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
        <span className="text-neutral-600 dark:text-neutral-300 tabular-nums text-xs font-mono bg-neutral-200/50 dark:bg-neutral-800/50 px-2 py-1 rounded-md shrink-0">
          {year}
        </span>
      </div>

      <p className="mt-2 text-sm leading-relaxed text-[#333333] dark:text-[#D4D4D4]">
        {description}
      </p>

      <ul className="mt-3 flex flex-wrap gap-1.5">
        <li className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#47a3f3]/15 text-[#175a96] dark:bg-[#47a3f3]/20 dark:text-[#9ccbf7]">
          {label}
        </li>
        {tags.map((tag) => (
          <li
            key={tag}
            className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300"
          >
            {tag}
          </li>
        ))}
      </ul>

      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
        <Link
          href={`/work/${slug}`}
          className="font-medium text-neutral-900 dark:text-neutral-100 hover:text-[#47a3f3] dark:hover:text-[#4c97f8] transition-colors"
        >
          Read case study →
        </Link>
        {url && (
          <a
            href={url}
            target="_blank"
            rel="noopener"
            className="inline-flex items-center gap-1 text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors"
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
