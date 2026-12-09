// Everything the wrap is made from. The slides read the PRINCE object below.

export const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;
export type Month = (typeof MONTHS)[number];

export const EVENT_TYPES = [
  "socials",
  "meetups",
  "talks",
  "hackathons",
  "conferences",
  "workshops",
] as const;
export type EventType = (typeof EVENT_TYPES)[number];

export const TYPE_LABELS: Record<EventType, string> = {
  socials: "Socials",
  meetups: "Meetups",
  talks: "Talks",
  hackathons: "Hackathons",
  conferences: "Conferences",
  workshops: "Workshops",
};

export type Community = { name: string; count: number };

export type WrapData = {
  name: string;
  total: number;
  mix: Record<EventType, number>;
  mixNote?: string;
  busiest: { month: Month; count: number; highlights: string[] };
  communities: Community[];
  wildcard: string;
  /** The ticket on the traveller slide, written by hand. */
  traveller: { name: string; line: string; issued: string };
  gap: { from: Month; to: Month; count: number };
  built: string[];
};

/** Prince's wrap. Busiest month, gap and communities still to confirm against the cleaned list. */
export const PRINCE: WrapData = {
  name: "Prince",
  total: 285,
  mix: { socials: 106, meetups: 56, talks: 45, hackathons: 31, conferences: 21, workshops: 16 },
  mixNote: "31 hackathons. Sleep was the delayed service.",
  gap: { from: "January", to: "February", count: 6 },
  busiest: {
    month: "November",
    count: 51,
    highlights: ["Hacker House", "Solana Breakpoint", "DDX Conference"],
  },
  communities: [
    { name: "AI Native Dev", count: 7 },
    { name: "Codex", count: 5 },
    { name: "Notion London", count: 4 },
    { name: "React Native", count: 4 },
  ],
  wildcard: "100 people doing nothing for 3 hours.",
  traveller: {
    name: "The Night Tube Regular",
    line: "Last one out. The after-party is where it happens.",
    issued: "ISSUED FOR 106 SOCIALS + 56 MEETUPS",
  },
  built: [
    "Ichie",
    "Champion Brew",
    "MA Digital Media Design",
    "GetSociable",
    "Community Christmas",
    "London Design Guide",
  ],
};

/** Where each station on the "built" slide goes. Champion Brew and the MA point at the closest page on this site until there is a better one. */
export const BUILT_LINKS: Record<string, string> = {
  Ichie: "https://ichie-web.vercel.app/",
  "Champion Brew": "/work/london-coffee-roasters",
  "MA Digital Media Design": "/about",
  GetSociable: "https://getsociable.app/",
  "Community Christmas": "https://www.communitychristmas.org.uk",
  "London Design Guide": "https://www.londondesignguide.co.uk/",
};

export const TUBE_STATIONS = 272;

export function mixTotal(mix: Record<EventType, number>): number {
  return EVENT_TYPES.reduce((sum, type) => sum + (mix[type] || 0), 0);
}

/** Events the person counted but did not give a type: shown as "Other" so the lines add up. */
export function otherCount(data: WrapData): number {
  return Math.max(0, data.total - mixTotal(data.mix));
}

export function sortedMix(data: WrapData): [EventType, number][] {
  return EVENT_TYPES.map((type) => [type, data.mix[type] || 0] as [EventType, number])
    .filter(([, count]) => count > 0)
    .sort((a, b) => b[1] - a[1]);
}

export function compareLine(total: number): string {
  return total >= TUBE_STATIONS
    ? `The Tube has ${TUBE_STATIONS} stations. You out-stopped it.`
    : `Nearly one for every Tube station. There are ${TUBE_STATIONS}.`;
}

const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

export function daysIn(month: Month): number {
  return DAYS_IN_MONTH[MONTHS.indexOf(month)] ?? 30;
}

export function numberWord(n: number): string {
  const words = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
  return words[n] ?? String(n);
}
