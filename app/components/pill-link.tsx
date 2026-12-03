import Link from "next/link";
import type { ReactNode } from "react";

const base =
  "group/pill inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-medium transition-colors duration-200";
const soft =
  "bg-neutral-100 text-neutral-900 hover:bg-neutral-200 active:bg-neutral-300 dark:bg-neutral-800 dark:text-neutral-100 dark:hover:bg-neutral-700 dark:active:bg-neutral-600";
const primary =
  "bg-neutral-900 text-white hover:bg-neutral-700 active:bg-neutral-600 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200 dark:active:bg-neutral-300";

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
  variant = "soft",
  children,
}: {
  href: string;
  external?: boolean;
  variant?: "soft" | "primary";
  children: ReactNode;
}) {
  const cls = `${base} ${variant === "primary" ? primary : soft}`;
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
