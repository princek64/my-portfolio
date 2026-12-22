"use client";
import * as React from "react";
import { flushSync } from "react-dom";
import { useTheme } from "next-themes";
import { ThemeProvider as NextThemesProvider } from "next-themes";
import type { ThemeProviderProps } from "next-themes";
import { ICON_PATHS, MOON, STEPS, SUN, pixelWipe } from "app/lib/pixel-wipe";

const storageKey = 'theme-preference';
const WIPE_MS = 700;
const ICON_FRAME_MS = 55;

/** One frame of the sun and moon icon: 9 by 9 cells at 2px each, so every edge lands on a whole pixel. */
function PixelIcon({ frame, className = "" }: { frame: number; className?: string }) {
  return (
    <svg
      viewBox="0 0 9 9"
      width="18"
      height="18"
      fill="currentColor"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={`h-[18px] w-[18px] text-neutral-900 dark:text-[#D4D4D4] ${className}`}
    >
      <path d={ICON_PATHS[frame]} />
    </svg>
  );
}

/** At rest CSS picks the icon, so it is right from the first paint, before any script has run. */
const RestingIcon = () => (
  <>
    <PixelIcon frame={SUN} className="dark:hidden" />
    <PixelIcon frame={MOON} className="hidden dark:block" />
  </>
);

export function ThemeProvider({ children, ...props }: ThemeProviderProps) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      {...props}
    >
      {children}
    </NextThemesProvider>
  );
}

export const ThemeSwitch: React.FC = () => {
  const { setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);
  const [currentTheme, setCurrentTheme] = React.useState<'light' | 'dark'>('light');
  // The frame the icon is on while it turns from sun to moon or back. Null at rest.
  const [frame, setFrame] = React.useState<number | null>(null);
  const frameTimer = React.useRef(0);
  React.useEffect(() => () => window.clearInterval(frameTimer.current), []);

  const getColorPreference = (): 'light' | 'dark' => {
    if (typeof window !== 'undefined') {
      const storedPreference = localStorage.getItem(storageKey);
      if (storedPreference) {
        return storedPreference as 'light' | 'dark';
      }
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    return 'light'; 
  };

  const reflectPreference = (theme: 'light' | 'dark') => {
    document.documentElement.classList.remove('bg-light', 'bg-dark');
    document.documentElement.classList.add(`bg-${theme}`);
    setCurrentTheme(theme);
    setTheme(theme);
  };

  React.useEffect(() => {
    setMounted(true);
    const initTheme = getColorPreference();
    reflectPreference(initTheme);

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = () => {
      const newTheme = mediaQuery.matches ? 'dark' : 'light';
      localStorage.setItem(storageKey, newTheme);
      reflectPreference(newTheme);
    };

    mediaQuery.addEventListener('change', handleChange);

    return () => mediaQuery.removeEventListener('change', handleChange);
  }, [setTheme]);

  const playIcon = (from: number, to: number) => {
    window.clearInterval(frameTimer.current);
    let at = from;
    frameTimer.current = window.setInterval(() => {
      at += Math.sign(to - from);
      if (at === to) window.clearInterval(frameTimer.current);
      setFrame(at === to ? null : at);
    }, ICON_FRAME_MS);
  };

  // The new theme spreads out from the button in square pixels, over the old one.
  const toggleTheme = (e: React.MouseEvent<HTMLButtonElement>) => {
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    const [from, to] = newTheme === 'dark' ? [SUN, MOON] : [MOON, SUN];
    window.clearInterval(frameTimer.current);
    const apply = (startFrame: number | null = null) => {
      localStorage.setItem(storageKey, newTheme);
      // Set the class now, not on next-themes' next render, so the browser
      // captures the new theme as the "after" picture.
      const root = document.documentElement;
      root.classList.remove('light', 'dark');
      root.classList.add(newTheme);
      root.style.colorScheme = newTheme;
      flushSync(() => {
        reflectPreference(newTheme);
        setFrame(startFrame);
      });
    };

    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => { ready: Promise<void> };
    };
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!doc.startViewTransition || reduce) {
      apply();
      return;
    }

    const r = e.currentTarget.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    // Worked out before the switch starts, as the page is frozen from then until the wipe runs.
    const paths = pixelWipe(x, y, window.innerWidth, window.innerHeight);
    const steps = paths.map((d, i) => ({ clipPath: `path("${d}")`, offset: i / STEPS, easing: 'step-end' }));

    doc.startViewTransition(() => apply(from)).ready.then(
      () => {
        playIcon(from, to);
        document.documentElement.animate([...steps, { ...steps[STEPS - 1], offset: 1 }], {
          duration: WIPE_MS,
          pseudoElement: '::view-transition-new(root)',
        });
      },
      // The browser skipped the wipe (a second press, or the tab was hidden). The theme has still changed.
      () => setFrame(null)
    );
  };

  if (!mounted) {
    return (
      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center" aria-hidden="true">
        <RestingIcon />
      </span>
    );
  }

  return (
    <button
      type="button"
      aria-label={`Switch to ${currentTheme === "light" ? "dark" : "light"} mode`}
      onClick={toggleTheme}
      className="pixel-toggle relative inline-flex h-8 w-8 shrink-0 items-center justify-center"
    >
      {frame === null ? <RestingIcon /> : <PixelIcon frame={frame} />}
    </button>
  );
};
