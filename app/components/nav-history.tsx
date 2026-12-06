"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const KNOWN: Record<string, string> = {
  "/": "Home",
  "/work": "Work",
  "/playground": "Playground",
};

// Remembers the page you came from, for this tab only.
export function NavHistory() {
  const pathname = usePathname();
  useEffect(() => {
    try {
      const cur = sessionStorage.getItem("nav:cur");
      if (cur && cur !== pathname) sessionStorage.setItem("nav:prev", cur);
      sessionStorage.setItem("nav:cur", pathname);
    } catch {}
  }, [pathname]);
  return null;
}

// "Back" goes to the page you came from if it is one of the main pages,
// otherwise to the fallback.
export function BackLink({
  fallbackHref,
  fallbackLabel,
}: {
  fallbackHref: string;
  fallbackLabel: string;
}) {
  const pathname = usePathname();
  const [target, setTarget] = useState({ href: fallbackHref, label: fallbackLabel });

  useEffect(() => {
    try {
      const prev = sessionStorage.getItem("nav:prev");
      if (prev && prev !== pathname && KNOWN[prev]) {
        setTarget({ href: prev, label: KNOWN[prev] });
        return;
      }
    } catch {}
    setTarget({ href: fallbackHref, label: fallbackLabel });
  }, [pathname, fallbackHref, fallbackLabel]);

  return (
    <Link
      href={target.href}
      className="group relative mb-8 inline-flex h-10 items-center gap-2 rounded-lg border border-neutral-300 pl-3.5 pr-[18px] text-sm font-medium text-neutral-900 transition-colors duration-200 before:absolute before:-inset-y-0.5 before:inset-x-0 before:content-[''] hover:bg-neutral-100 active:bg-neutral-200 dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800 dark:active:bg-neutral-700"
    >
      <svg
        width="14"
        height="14"
        viewBox="0 0 16 16"
        fill="none"
        aria-hidden="true"
        className="transition-transform duration-150 group-hover:-translate-x-0.5"
      >
        <path d="M13 8H3M7 4L3 8l4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span>
        <span className="sr-only">Back to </span>
        {target.label}
      </span>
    </Link>
  );
}
