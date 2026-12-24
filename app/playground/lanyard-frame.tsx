"use client";

import { useEffect, useState } from "react";
import { preconnect } from "react-dom";

const SRC = "https://the-lanyard-archive.vercel.app/";

// The exhibition lives on its own site. It stays hidden until it has fully loaded, then fades in, so you
// never see it half built. There is no still picture behind it: the exhibition lays itself out differently at
// every width, so a picture never lined up and the badge seemed to jump.
export function LanyardFrame() {
  preconnect(SRC);
  // The address is set after the page is running, so the load event can't fire before we listen for it.
  const [src, setSrc] = useState<string>();
  const [shown, setShown] = useState(false);

  useEffect(() => {
    setSrc(SRC);
    // If one slow file holds the load event back, show what there is.
    const late = setTimeout(() => setShown(true), 6000);
    return () => clearTimeout(late);
  }, []);

  return (
    <div className="relative mt-5 overflow-hidden rounded-[20px] border border-neutral-200 bg-[#ffdf60] dark:border-neutral-800">
      <p
        aria-hidden="true"
        className={`absolute inset-0 grid place-items-center font-pixel text-sm text-[#172341] transition-opacity duration-300 ${shown ? "opacity-0" : ""}`}
      >
        getting the lanyards out...
      </p>
      {/* With a mouse, the iframe is a little wider than its frame, so its scrollbar sits outside the clip.
          Touch screens have no scrollbar to hide, and the extra width would cut off the right edge. */}
      <iframe
        src={src}
        onLoad={() => src && setShown(true)}
        title="The Lanyard Archive, playable"
        allow="autoplay; fullscreen"
        referrerPolicy="no-referrer-when-downgrade"
        className={`relative block h-[560px] w-[calc(100%+17px)] max-w-none border-0 transition-opacity duration-300 motion-reduce:transition-none sm:h-[620px] [@media(pointer:coarse)]:w-full ${shown ? "opacity-100" : "opacity-0"}`}
      />
    </div>
  );
}
