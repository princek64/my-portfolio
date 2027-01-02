import Image from "next/image";
import type { ReactNode } from "react";

interface FindingProps {
  children: ReactNode;
  /** "Name · Role" */
  from?: string;
  /** Their photo. With one, the quote is a card like the ones on the home page. */
  photo?: string;
}

export function Finding({ children, from, photo }: FindingProps) {
  if (photo && from) {
    const [name, role] = from.split(" · ");
    return (
      <figure className="not-prose my-8 rounded-2xl border border-neutral-200 p-5 dark:border-neutral-800">
        <figcaption className="flex items-center gap-3">
          <Image src={photo} alt="" width={44} height={44} className="h-11 w-11 shrink-0 rounded-full object-cover" />
          <span className="min-w-0">
            <span className="block text-sm font-medium leading-[18px] text-neutral-900 dark:text-neutral-100">{name}</span>
            <span className="mt-0.5 block text-xs leading-4 text-neutral-600 dark:text-neutral-400">{role}</span>
          </span>
        </figcaption>
        <blockquote className="mt-4 leading-relaxed text-neutral-800 dark:text-neutral-300 [&>p]:m-0 [&>p:first-child]:before:content-['“'] [&>p:last-child]:after:content-['”']">
          {children}
        </blockquote>
      </figure>
    );
  }

  return (
    <div className="my-8 pl-4 border-l-2 border-neutral-200 dark:border-neutral-800">
      <div className="text-neutral-800 dark:text-neutral-300 leading-relaxed [&>p]:m-0">
        {children}
      </div>
      {from && (
        <span className="block mt-1.5 text-xs font-mono text-neutral-500 dark:text-neutral-400">
          {from}
        </span>
      )}
    </div>
  );
}
