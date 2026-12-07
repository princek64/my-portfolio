import Link from "next/link";
import type { ReactNode } from "react";

const base = "group/pill relative before:absolute before:-inset-y-1 before:inset-x-0 before:content-['']";
const outline =
  "inline-flex items-center gap-2 font-display text-sm font-semibold px-4 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-neutral-100 hover:bg-neutral-50 dark:hover:bg-neutral-900 transition-colors duration-200";
const primary =
  "inline-flex items-center gap-2 font-display text-sm font-semibold px-4 py-2 rounded-lg bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 hover:opacity-85 transition-opacity duration-200";

type IconProps = { className?: string };

export function ArrowRight({ className = "" }: IconProps) {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true" className={className}>
      <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ArrowUpRight({ className = "" }: IconProps) {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true" className={className}>
      <path d="M5 11l6-6M6 5h5v5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function PillLink({
  href,
  external,
  variant = "outline",
  children,
}: {
  href: string;
  external?: boolean;
  variant?: "outline" | "primary";
  children: ReactNode;
}) {
  const cls = `${base} ${variant === "primary" ? primary : outline}`;
  if (external) {
    return (
      <a href={href} target="_blank" rel="noopener" className={cls}>
        <span>{children}</span>
        <ArrowUpRight className="transition-transform duration-200 group-hover/pill:-translate-y-0.5 group-hover/pill:translate-x-0.5" />
        <span className="sr-only">(opens in a new tab)</span>
      </a>
    );
  }
  return (
    <Link href={href} className={cls}>
      <span>{children}</span>
      <ArrowRight className="transition-transform duration-200 group-hover/pill:translate-x-0.5" />
    </Link>
  );
}
