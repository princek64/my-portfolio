"use client";

import React, { useEffect, useRef, useState } from "react";
import { ArrowUpRight } from "./pill-link";

interface LiveSiteProps {
  src: string;
  title: string;
  caption?: string;
}

/**
 * The frame matches the reader's own device: a phone on a phone, a tablet on a
 * tablet, a browser window on a computer. The site runs at that device's real
 * size and the whole thing is scaled down to fit the column, so it lays out
 * exactly as it would there.
 */
const DEVICES = {
  phone: { width: 393, height: 852, max: 360, bezel: 8, outer: "3rem", inner: "2.5rem" },
  tablet: { width: 834, height: 1112, max: 520, bezel: 14, outer: "2.25rem", inner: "1.25rem" },
  desktop: { width: 1024, height: 720, max: 880, bezel: 0, outer: "0.9rem", inner: "0" },
} as const;

type DeviceName = keyof typeof DEVICES;

function deviceForWidth(width: number): DeviceName {
  if (width >= 1024) return "desktop";
  if (width >= 640) return "tablet";
  return "phone";
}

/**
 * A working copy of a live site, so readers can try it in the case study.
 * The site must allow this one to frame it (CSP frame-ancestors).
 * Props are plain strings: MDX here drops {expressions}.
 */
export function LiveSite({ src, title, caption }: LiveSiteProps) {
  const screen = useRef<HTMLDivElement>(null);
  const [name, setName] = useState<DeviceName | null>(null);
  const [scale, setScale] = useState(1);

  // Pick the frame from the reader's own viewport, and follow a resize.
  useEffect(() => {
    const pick = () => setName(deviceForWidth(window.innerWidth));
    pick();
    window.addEventListener("resize", pick);
    return () => window.removeEventListener("resize", pick);
  }, []);

  // Scale the screen to whatever width the frame ended up with.
  useEffect(() => {
    const element = screen.current;
    if (!element || !name) return;
    const fit = () => setScale(element.clientWidth / DEVICES[name].width);
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(element);
    return () => observer.disconnect();
  }, [name]);

  const device = name ? DEVICES[name] : DEVICES.phone;
  const isDesktop = name === "desktop";

  const screenBox = (
    <div
      ref={screen}
      className="relative w-full overflow-hidden bg-white"
      style={{ aspectRatio: `${device.width} / ${device.height}`, borderRadius: device.inner }}
    >
      <iframe
        src={src}
        title={title}
        className="absolute left-0 top-0 block border-0"
        style={{
          width: device.width,
          height: device.height,
          transform: `scale(${scale})`,
          transformOrigin: "top left",
        }}
        sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
        allow="clipboard-write"
        referrerPolicy="strict-origin-when-cross-origin"
      />
    </div>
  );

  return (
    <figure className="my-8 flex flex-col items-center">
      {/* Hidden until the device is known, so no frame flashes the wrong shape. */}
      <div className="w-full" style={{ maxWidth: device.max, visibility: name ? "visible" : "hidden" }}>
        {isDesktop ? (
          <>
            {/* The lid: same dark body as the phone, squarer, with browser chrome inside. */}
            <div
              className="bg-[#1b1d20] p-2.5 shadow-[inset_0_0_0_2px_#3a3d42]"
              style={{ borderRadius: device.outer }}
            >
              <div className="overflow-hidden rounded-[0.3rem] bg-white dark:bg-neutral-900">
                <div className="flex items-center gap-2 bg-neutral-100 px-3 py-2 dark:bg-neutral-800">
                  <span className="flex gap-1.5" aria-hidden="true">
                    <span className="block size-2.5 rounded-full bg-neutral-300 dark:bg-neutral-600" />
                    <span className="block size-2.5 rounded-full bg-neutral-300 dark:bg-neutral-600" />
                    <span className="block size-2.5 rounded-full bg-neutral-300 dark:bg-neutral-600" />
                  </span>
                  <span className="mx-auto max-w-[60%] truncate rounded-md bg-white px-3 py-1 font-mono text-[11px] text-neutral-500 dark:bg-neutral-900 dark:text-neutral-400">
                    {src.replace(/^https?:\/\//, "")}
                  </span>
                </div>
                {screenBox}
              </div>
            </div>
            {/* The base, a little wider than the lid, with the thumb notch. */}
            <div className="relative -ml-[4%] h-2.5 w-[108%] rounded-b-md bg-[#c6cace] dark:bg-[#4a4d52]" aria-hidden="true">
              <span className="absolute left-1/2 top-0 h-1 w-14 -translate-x-1/2 rounded-b-full bg-[#a3a9ae] dark:bg-[#5e6166]" />
            </div>
          </>
        ) : (
          <div
            className="w-full bg-[#1b1d20] shadow-[inset_0_0_0_2px_#3a3d42]"
            style={{ padding: device.bezel, borderRadius: device.outer }}
          >
            {screenBox}
          </div>
        )}
      </div>
      <figcaption className="mt-3 text-center font-mono text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
        {caption ? `${caption} · ` : ""}
        <a href={src} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
          Open the live site <ArrowUpRight className="ml-0.5 inline-block align-[-1px]" />
        </a>
      </figcaption>
    </figure>
  );
}
