"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ThemeSwitch } from "./theme-switch";
import { PixelWordmark } from "./pixel-wordmark";

const navItems = {
  "/work": { name: "Work" },
  "/playground": { name: "Playground" },
  "/about": { name: "About" },
  "/blog": { name: "Writing" },
};

export function Navbar() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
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

  // Prevent body scroll when menu is open
  useEffect(() => {
    if (menuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  return (
    <nav
      className={`sticky top-0 z-40 lg:mb-16 mb-12 py-5 -mx-6 px-6 sm:-mx-4 sm:px-4 md:mx-0 md:px-0 transition-[transform,background-color] duration-300 motion-reduce:transition-none ${
        hidden && !menuOpen ? "-translate-y-[calc(100%+1px)]" : "translate-y-0"
      } ${
        scrolled && !menuOpen
          ? "bg-white/85 backdrop-blur-md dark:bg-[#121212]/85"
          : "bg-transparent"
      }`}
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between">
        {/* Top row: name and mobile menu */}
        <div className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2" onClick={() => setMenuOpen(false)} aria-label="Prince Kukreja, Home">
            <PixelWordmark />
          </Link>

          {/* Hamburger button — mobile only */}
          <button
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
            href="/cv.pdf"
            download
            className="nav-link transition-colors duration-200 inline-flex h-8 items-center relative text-sm font-medium text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100"
          >
            Download CV
          </a>
          <ThemeSwitch />
        </div>
      </div>

      {/* Mobile overlay menu */}
      <div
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
            href="/cv.pdf"
            download
            onClick={() => setMenuOpen(false)}
            className="mobile-menu-link"
          >
            Download CV
          </a>
          <div className="mt-8 pt-6 border-t border-neutral-200/50 dark:border-neutral-800/50">
            <ThemeSwitch />
          </div>
        </div>
      </div>
    </nav>
  );
}
