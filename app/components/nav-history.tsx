"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "./pill-link";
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
      className="group mb-8 relative before:absolute before:-inset-y-1 before:inset-x-0 before:content-[''] inline-flex items-center gap-2 text-sm font-medium pl-3 pr-4 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-neutral-100 hover:bg-neutral-50 dark:hover:bg-neutral-900 transition-colors duration-200"
    >
      <ArrowRight className="rotate-180 transition-transform duration-150 group-hover:-translate-x-0.5" />
      <span>
        <span className="sr-only">Back to </span>
        {target.label}
      </span>
    </Link>
  );
}
