"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ThemeSwitch } from "./theme-switch";
import { PixelWordmark } from "./pixel-wordmark";

// The CV lives in Google Drive, so there is one copy to keep up to date.
const RESUME_URL = "https://drive.google.com/file/d/1QEwz7bUCWFSGm8zxo9FZ14FUf7A3FqHv/view?usp=sharing";

const navItems = {
  "/work": { name: "Work" },
  "/playground": { name: "Playground" },
  "/about": { name: "About" },
  "/blog": { name: "Writing" },
};

export function Navbar() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const menuPanel = useRef<HTMLDivElement>(null);
  // The bar sticks to the top, but gets out of the way while you read: it
  // slides up when you scroll down and comes straight back when you scroll up.
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  // Close menu on route change
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    let lastY = window.scrollY;
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const y = window.scrollY;
        setScrolled(y > 8);
        const delta = y - lastY;
        if (Math.abs(delta) > 6) {
          setHidden(delta > 0 && y > 160);
          lastY = y;
        }
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  // While the phone menu is open, keep keyboard focus inside it (the menu
  // button plus the menu's own links) instead of letting Tab wander onto the
  // page hidden underneath, and let Escape close it.
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        menuButton.current?.focus();
        return;
      }
      if (e.key !== "Tab") return;
      const items = [
        menuButton.current,
        ...Array.from(menuPanel.current?.querySelectorAll<HTMLElement>("a[href], button:not([disabled])") ?? []),
      ].filter(Boolean) as HTMLElement[];
      if (!items.length) return;
      const at = items.indexOf(document.activeElement as HTMLElement);
      if (e.shiftKey && at <= 0) {
        e.preventDefault();
        items[items.length - 1].focus();
      } else if (!e.shiftKey && (at === -1 || at === items.length - 1)) {
        e.preventDefault();
        items[0].focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  // Prevent body scroll when menu is open
  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    document.documentElement.classList.toggle("menu-open", menuOpen);
    return () => {
      document.body.style.overflow = "";
      document.documentElement.classList.remove("menu-open");
    };
  }, [menuOpen]);

  return (
    <nav
      // Keyboard focus landing in the bar brings it back if it had slid away.
      onFocusCapture={() => setHidden(false)}
      data-scrolled={scrolled}
      // The bar only sticks (and slides away on scroll) from md up, where the
      // desktop links are. On a phone it scrolls with the page, as the stuck bar
      // never behaved well behind iPhone's status bar.
      // The bar's backing (a frosted, nearly solid layer) is a pseudo element
      // that reaches 6rem above the bar. On a phone the page is drawn behind the
      // status bar, and without that reach it showed through above the header.
      // The blur lives on the backing, not the bar: a blur or transform on the
      // bar itself would make the full screen menu inside it size itself to the bar.
      className={`lg:mb-16 mb-12 py-5 md:sticky md:top-0 md:z-40 md:transition-transform md:duration-300 motion-reduce:transition-none max-md:before:hidden before:pointer-events-none before:absolute before:inset-x-0 before:-top-24 before:bottom-0 before:-z-10 before:border-b before:border-neutral-200 before:bg-white/[0.97] before:opacity-0 before:backdrop-blur-xl before:transition-opacity before:duration-300 before:content-[''] data-[scrolled=true]:before:opacity-100 dark:before:border-neutral-800 dark:before:bg-[#121212]/[0.97] ${
        hidden && !menuOpen ? "md:-translate-y-[calc(100%+1px)]" : ""
      }`}
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between">
        {/* Top row: name and mobile menu */}
        <div className="flex items-center justify-between">
          {/* Above the menu, like the button, so the logo stays crisp on the solid overlay. */}
          <Link href="/" className="relative z-[60] flex items-center gap-2" onClick={() => setMenuOpen(false)} aria-label="Prince Kukreja, Home">
            <PixelWordmark />
          </Link>

          {/* Hamburger button — mobile only */}
          <button
            ref={menuButton}
            className="hamburger-btn md:hidden"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
          >
            <span className={`hamburger-icon ${menuOpen ? "open" : ""}`}>
              <span />
              <span />
              <span />
            </span>
          </button>
        </div>

        {/* Desktop links — always visible on md+ */}
        <div className="hidden md:flex flex-row gap-4 mt-6 md:mt-0 md:ml-auto items-center">
          {Object.entries(navItems).map(([path, { name }]) => {
            const isActive = pathname === path || pathname.startsWith(path + "/");
            return (
              <Link
                key={path}
                href={path}
                aria-current={isActive ? "page" : undefined}
                className={`nav-link transition-colors duration-200 inline-flex h-8 items-center relative text-sm font-medium ${isActive
                    ? "active text-neutral-900 dark:text-neutral-100"
                    : "text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100"
                  }`}
              >
                {name}
              </Link>
            );
          })}
          <a
            href={RESUME_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="nav-link transition-colors duration-200 inline-flex h-8 items-center relative text-sm font-medium text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100"
          >
            Resume
            <span className="sr-only">(opens in a new tab)</span>
          </a>
          <ThemeSwitch />
        </div>
      </div>

      {/* Mobile overlay menu */}
      <div
        ref={menuPanel}
        className={`mobile-menu-overlay md:hidden ${menuOpen ? "open" : ""}`}
        aria-hidden={!menuOpen}
      >
        <div className="mobile-menu-content">
          {Object.entries(navItems).map(([path, { name }]) => {
            const isActive = pathname === path || pathname.startsWith(path + "/");
            return (
              <Link
                key={path}
                href={path}
                onClick={() => setMenuOpen(false)}
                aria-current={isActive ? "page" : undefined}
                className={`mobile-menu-link ${isActive ? "active" : ""}`}
              >
                {name}
                {isActive && <span className="mobile-active-bar" aria-hidden="true" />}
              </Link>
            );
          })}
          <a
            href={RESUME_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setMenuOpen(false)}
            className="mobile-menu-link"
          >
            Resume
            <span className="sr-only">(opens in a new tab)</span>
          </a>
          <div className="mt-8 pt-6 border-t border-neutral-200/50 dark:border-neutral-800/50">
            <ThemeSwitch />
          </div>
        </div>
      </div>
    </nav>
  );
}
