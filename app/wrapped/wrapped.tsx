"use client";

import { useMemo } from "react";
import { PRINCE } from "./data";
import { buildDeck } from "./deck";
import { Viewer } from "./viewer";
import "./wrapped.css";

export function Wrapped({ fonts }: { fonts: string }) {
  const slides = useMemo(() => buildDeck(PRINCE), []);

  return (
    <section className={fonts}>
      <h1 className="sr-only">My 2026 in London events</h1>
      <p className="sr-only">A year of talks, meetups and hackathons, told as a Tube journey. Tap through the slides, or download them.</p>
      <Viewer slides={slides} name={PRINCE.name} fonts={fonts} />
    </section>
  );
}
