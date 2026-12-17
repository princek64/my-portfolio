"use client";

import type { ComponentType, JSX } from "react";
import type { WrapData } from "./data";
import { Gap, Busiest, Communities } from "./slides/middle";
import { BigNumber, Cover, Mix } from "./slides/open";
import { Built, End, Ticket, Wildcard } from "./slides/finish";
import type { SlideProps } from "./slides/parts";

type SlideComponent = ComponentType<SlideProps & { data: WrapData }>;
type Entry = { id: string; Slide: SlideComponent };

/** Slide order. */
const ORDER: Entry[] = [
  { id: "cover", Slide: Cover },
  { id: "number", Slide: BigNumber },
  { id: "lines", Slide: Mix },
  { id: "gap", Slide: Gap },
  { id: "busiest", Slide: Busiest },
  { id: "communities", Slide: Communities },
  { id: "wildcard", Slide: Wildcard },
  { id: "ticket", Slide: Ticket },
  { id: "built", Slide: Built },
  { id: "end", Slide: End },
];

export type DeckSlide = { id: string; render: () => JSX.Element };

export function buildDeck(data: WrapData): DeckSlide[] {
  const owner = "PRINCE’S";
  return ORDER.map(({ id, Slide }, i) => ({
    id,
    render: () => <Slide data={data} owner={owner} page={i + 1} pages={ORDER.length} />,
  }));
}
