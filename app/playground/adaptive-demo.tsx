"use client";

import { useMemo, useState } from "react";
import { cityNames, flights, type Flight } from "./flight-data";

// Twelve of the layouts from my MA flight-search study. The study used a language
// model to read the request and pick one layout. Here a small keyword matcher
// does that job, so this runs with no server and no API key.

type Layout =
  | "highlight"
  | "comparison"
  | "calendar"
  | "weekends"
  | "destinations"
  | "budget"
  | "ranked"
  | "timeline"
  | "airlines"
  | "monthly"
  | "trend"
  | "grid";

type Intent = {
  city?: string;
  maxPrice?: number;
  direct?: boolean;
  sort: "cheapest" | "fastest";
  month?: number;
  next3?: boolean;
  date?: string;
  layout: Layout;
  why: string;
};

type Patch = Partial<Intent>;

// The first one is what the demo opens on.
const starters = [
  "where can I go for £60?",
  "cheapest weekend to Paris in the next 3 months",
  "compare direct vs one stop to Rome",
];

const moreExamples: { group: string; items: string[] }[] = [
  {
    group: "Dates",
    items: [
      "which day in November is cheapest to fly to Amsterdam?",
      "best month to fly to Athens",
      "when is it cheapest to fly to Madrid?",
    ],
  },
  { group: "Money", items: ["what can I get for £60 and how much is left?"] },
  {
    group: "One answer",
    items: ["cheapest direct flight to Barcelona", "find me something good to Lisbon"],
  },
  {
    group: "Time and airlines",
    items: ["what times do flights to Rome leave on 14 November?", "which airlines fly to Barcelona?"],
  },
  { group: "Anything else", items: ["surprise me"] },
];
const moreCount = moreExamples.reduce((n, g) => n + g.items.length, 0);

const MONTHS: [string, number][] = [
  ["october", 10],
  ["oct", 10],
  ["november", 11],
  ["nov", 11],
  ["december", 12],
  ["dec", 12],
];
const MONTH_NAMES: Record<number, string> = { 10: "October", 11: "November", 12: "December" };

function interpret(raw: string): Intent {
  const text = raw.trim().toLowerCase();
  const city = cityNames.find((c) => text.includes(c.toLowerCase()));
  const price = text.match(/£\s?(\d+)/) ?? text.match(/under\s+(\d+)/);
  const maxPrice = price ? Number(price[1]) : undefined;
  const direct = /\bdirect\b/.test(text) && !/compare|vs|versus|with a stop|one stop|1 stop/.test(text);
  const sort = /\b(fast|fastest|quick|quickest|shortest)\b/.test(text) ? "fastest" : "cheapest";
  const month = MONTHS.find(([name]) => new RegExp(`\\b${name}\\b`).test(text))?.[1];
  const base = { city, maxPrice, direct, sort: sort as Intent["sort"], month };

  const dm = text.match(/(\d{1,2})(?:st|nd|rd|th)?\s+(october|november|december|oct|nov|dec)\b/);
  const date = dm
    ? `2026-${String(MONTHS.find(([n]) => n === dm[2])![1]).padStart(2, "0")}-${dm[1].padStart(2, "0")}`
    : undefined;
  const next3 = /next (3|three) months|coming months|next few months/.test(text);
  const withDate = { ...base, date, next3 };

  // Same order as the study: the first rule that fits wins.
  if (city && /compare|\bvs\b|versus|with a stop|one stop|1 stop|direct or/.test(text)) {
    return { ...withDate, direct: false, layout: "comparison", why: "You asked to weigh two things against each other, so I put direct and one-stop side by side." };
  }
  if (!city && maxPrice && /what can i (get|buy)|left over|how much (is|would i have) left|how far/.test(text)) {
    return { ...withDate, layout: "budget", why: "You named a budget, so I'm showing what it buys and what's left." };
  }
  if (!city && (maxPrice || /where (can|could) i (go|fly)|somewhere|anywhere|where to go/.test(text))) {
    return { ...withDate, layout: "destinations", why: "You didn't name a place, so I'm showing where you could go." };
  }
  if (city && /what time|which time|morning|evening|schedule|times? (do|does)/.test(text)) {
    return { ...withDate, layout: "timeline", why: "You asked about time of day, so I laid the flights out through the day." };
  }
  if (city && /airline|who flies|carrier/.test(text)) {
    return { ...withDate, layout: "airlines", why: "You asked who flies it, so I broke the route down by airline." };
  }
  if (city && /best month|cheapest month|which month/.test(text)) {
    return { ...withDate, layout: "monthly", why: "You asked about months, so I'm showing the cheapest fare for each." };
  }
  if (city && /weekend/.test(text)) {
    return { ...withDate, layout: "weekends", why: "You asked about weekends, so I laid out the months with weekends marked and the cheapest one picked out." };
  }
  if (city && /which day|cheapest day|best day|what dates/.test(text)) {
    return { ...withDate, layout: "calendar", why: "The question is about which dates are cheap, so I laid out prices on a calendar." };
  }
  if (city && /when is it cheapest|prices? (rising|going up|trend)|over the next|cheapest time/.test(text)) {
    return { ...withDate, layout: "trend", why: "You asked how prices move, so I'm showing the cheapest fare week by week." };
  }
  if (city && /something good|best options|best value|top \d|good option/.test(text)) {
    return { ...withDate, layout: "ranked", why: "You asked for the best overall, so I ranked flights on price and speed together." };
  }
  if (city && /cheap|cheapest|fast|fastest|quick|quickest|shortest/.test(text)) {
    return { ...withDate, layout: "highlight", why: "You asked for one best answer, so I'm showing a single flight, big and clear." };
  }
  if (city) {
    return { ...withDate, layout: "grid", why: "A plain search for one place, so I'm showing a simple list." };
  }
  return {
    ...withDate,
    layout: "grid",
    why: "I couldn't tell what you were after, so I fell back to a plain list.",
  };
}

const layoutNames: Record<Layout, string> = {
  highlight: "highlight",
  comparison: "comparison",
  calendar: "calendar",
  weekends: "weekends",
  destinations: "destinations",
  budget: "budget",
  ranked: "ranked",
  timeline: "timeline",
  airlines: "airlines",
  monthly: "monthly",
  trend: "trend",
  grid: "grid",
};

function select(intent: Intent): Flight[] {
  let list = flights;
  if (intent.city) list = list.filter((f) => f.city === intent.city);
  if (intent.maxPrice) list = list.filter((f) => f.price <= intent.maxPrice!);
  if (intent.direct && intent.layout !== "comparison") list = list.filter((f) => f.stops === 0);
  if (intent.month) list = list.filter((f) => Number(f.date.slice(5, 7)) === intent.month);
  if (intent.date) list = list.filter((f) => f.date === intent.date);
  return [...list].sort((a, b) =>
    intent.sort === "fastest" ? a.minutes - b.minutes || a.price - b.price : a.price - b.price || a.minutes - b.minutes
  );
}

const FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#47a3f3]";
const EYEBROW = "text-[11px] font-mono uppercase tracking-wider text-neutral-500 dark:text-neutral-400";
const PANEL = "rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900";
const BTN = `${PANEL} text-left transition-colors hover:border-neutral-400 dark:hover:border-neutral-600 ${FOCUS}`;

const money = (n: number) => `£${n.toFixed(2)}`;
const hours = (mins: number) => `${Math.floor(mins / 60)}h ${String(mins % 60).padStart(2, "0")}m`;
const stopsLabel = (s: number) => (s === 0 ? "Direct" : `${s} stop`);
const dayLabel = (date: string, opts: Intl.DateTimeFormatOptions) =>
  new Date(`${date}T00:00:00`).toLocaleDateString("en-GB", opts);

type Refine = (patch: Patch, label: string) => void;

function Route({ f }: { f: Flight }) {
  return (
    <span className="flex items-center gap-2 font-mono text-sm tabular-nums">
      <span className="font-semibold">{f.departs}</span>
      <span className="text-[10px] text-neutral-500 dark:text-neutral-400">{f.from}</span>
      <span aria-hidden="true" className="h-px w-6 bg-neutral-300 dark:bg-neutral-700" />
      <span className="text-[10px] text-neutral-500 dark:text-neutral-400">{f.to}</span>
      <span className="font-semibold">{f.arrives}</span>
    </span>
  );
}

// One flight, big and unambiguous.
function Highlight({ list }: { list: Flight[] }) {
  const best = list[0];
  const others = list.slice(1, 3);
  return (
    <div className="space-y-3">
      <div className={`${PANEL} p-5`}>
        <p className="text-sm">
          <span className="font-semibold">{best.airline}</span>{" "}
          <span className="text-neutral-500 dark:text-neutral-400">
            {stopsLabel(best.stops)} · {best.number}
          </span>
        </p>
        <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 font-mono text-2xl font-semibold tabular-nums sm:text-3xl">
              {best.departs}
              <span aria-hidden="true" className="h-px w-8 bg-neutral-300 dark:bg-neutral-700" />
              {best.arrives}
            </div>
            <p className="mt-1 font-mono text-xs text-neutral-500 dark:text-neutral-400">
              {best.from} to {best.to} · {hours(best.minutes)}
            </p>
          </div>
          <div className="text-right">
            <p className="font-mono text-3xl font-semibold tabular-nums">£{Math.round(best.price)}</p>
            <p className="text-[10px] text-neutral-500 dark:text-neutral-400">per person</p>
          </div>
        </div>
        <p className="mt-4 text-xs text-neutral-500 dark:text-neutral-400">
          {dayLabel(best.date, { weekday: "short", day: "numeric", month: "short" })}
        </p>
      </div>
      {others.length > 0 && (
        <>
          <p className="pt-1 text-sm font-semibold">Other options</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {others.map((f) => (
              <div key={f.id} className={`${PANEL} p-4`}>
                <div className="flex justify-between text-sm">
                  <span className="font-semibold">{f.airline}</span>
                  <span className="text-xs text-neutral-500 dark:text-neutral-400">{stopsLabel(f.stops)}</span>
                </div>
                <div className="mt-2">
                  <Route f={f} />
                </div>
                <p className="mt-3 font-mono text-lg font-semibold tabular-nums">£{Math.round(f.price)}</p>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// Direct and one-stop, side by side.
function Comparison({ list }: { list: Flight[] }) {
  const side = (stops: number) => {
    const rows = list.filter((f) => f.stops === stops);
    const avg = rows.length ? rows.reduce((s, f) => s + f.price, 0) / rows.length : 0;
    return { rows: rows.slice(0, 2), avg };
  };
  const d = side(0);
  const s = side(1);
  const d0 = d.rows[0];
  const s0 = s.rows[0];
  let delta: string | null = null;
  if (d0 && s0) {
    const diff = d0.price - s0.price;
    const gap = s0.minutes - d0.minutes;
    delta =
      diff > 0
        ? `Direct costs ${money(diff)} more but saves ${hours(gap)}.`
        : `Direct is ${money(Math.abs(diff))} cheaper and saves ${hours(gap)}.`;
  }
  const col = (title: string, label: string, data: { rows: Flight[]; avg: number }) => (
    <div className="min-w-0 flex-1 space-y-3">
      <div className={`${PANEL} p-4`}>
        <p className={EYEBROW}>{title}</p>
        <p className="mt-2 font-mono text-2xl font-semibold tabular-nums">{money(data.avg)}</p>
        <p className="text-[10px] text-neutral-500 dark:text-neutral-400">average price</p>
      </div>
      <p className="text-sm font-semibold">{label}</p>
      {data.rows.map((f) => (
        <div key={f.id} className={`${PANEL} p-4`}>
          <div className="flex justify-between text-sm">
            <span className="font-semibold">{f.airline}</span>
            <span className="font-mono font-semibold tabular-nums">£{Math.round(f.price)}</span>
          </div>
          <div className="mt-2">
            <Route f={f} />
          </div>
          <p className="mt-1 font-mono text-[11px] text-neutral-500 dark:text-neutral-400">{hours(f.minutes)}</p>
        </div>
      ))}
    </div>
  );
  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row">
        {col("Direct flights", "Direct", d)}
        {col("1 stop", "1 stop", s)}
      </div>
      {delta && (
        <p className="rounded-xl bg-neutral-100 px-4 py-3 text-center text-xs font-medium dark:bg-neutral-800">{delta}</p>
      )}
    </div>
  );
}

// Cheapest fare on each day, as a month grid.
function Calendar({ list, intent, onRefine }: { list: Flight[]; intent: Intent; onRefine: Refine }) {
  const byDate = useMemo(() => {
    const map: Record<string, Flight> = {};
    for (const f of list) if (!map[f.date] || f.price < map[f.date].price) map[f.date] = f;
    return map;
  }, [list]);
  const dates = Object.keys(byDate).sort();
  const sorted = Object.values(byDate)
    .map((f) => f.price)
    .sort((a, b) => a - b);
  const low = sorted[Math.floor(sorted.length / 3)] ?? 0;
  const high = sorted[Math.floor((sorted.length * 2) / 3)] ?? Infinity;

  let weekend: Flight | null = null;
  for (const d of dates) {
    const dow = new Date(`${d}T00:00:00`).getDay();
    if ((dow === 0 || dow === 6) && (!weekend || byDate[d].price < weekend.price)) weekend = byDate[d];
  }
  const months = Array.from(new Set(dates.map((d) => d.slice(0, 7))));
  const [active, setActive] = useState(0);
  const current = Math.min(active, months.length - 1);

  return (
    <div className="space-y-3">
      <p className={EYEBROW}>Price calendar</p>
      {weekend && (
        <p className="flex justify-between rounded-lg bg-neutral-100 px-4 py-2.5 text-xs font-medium dark:bg-neutral-800">
          <span>
            Cheapest weekend day (Sat/Sun):{" "}
            {dayLabel(weekend.date, { weekday: "long", day: "numeric", month: "long" })}
          </span>
          <span className="font-mono font-semibold tabular-nums">{money(weekend.price)}</span>
        </p>
      )}
      {months.length > 1 && (
        <div role="tablist" aria-label="Month" className="flex w-fit gap-1 rounded-full bg-neutral-100 p-1 dark:bg-neutral-800">
          {months.map((mk, i) => (
            <button
              key={mk}
              type="button"
              role="tab"
              aria-selected={i === current}
              onClick={() => setActive(i)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${FOCUS} ${i === current ? "bg-white text-neutral-900 shadow-sm dark:bg-neutral-600 dark:text-white" : "text-neutral-600 hover:text-neutral-900 dark:text-neutral-300 dark:hover:text-white"}`}
            >
              {MONTH_NAMES[Number(mk.slice(5, 7))]}
            </button>
          ))}
        </div>
      )}
      <div className="w-full max-w-md">
        {months.filter((_, i) => i === current).map((mk) => {
          const y = Number(mk.slice(0, 4));
          const m = Number(mk.slice(5, 7)) - 1;
          const days = new Date(y, m + 1, 0).getDate();
          const blanks = (new Date(y, m, 1).getDay() + 6) % 7;
          return (
            <div key={mk} className={`${PANEL} p-3`}>
              <p className="mb-1.5 text-center text-sm font-medium">
                {MONTH_NAMES[m + 1]} {y}
              </p>
              <div className="grid grid-cols-7 gap-0.5" role="grid" aria-label={`${MONTH_NAMES[m + 1]} ${y}`}>
                {["M", "T", "W", "T", "F", "S", "S"].map((w, i) => (
                  <div
                    key={i}
                    aria-hidden="true"
                    className={`py-0.5 text-center font-mono text-[9px] ${i >= 5 ? "font-semibold" : "text-neutral-500 dark:text-neutral-400"}`}
                  >
                    {w}
                  </div>
                ))}
                {Array.from({ length: blanks }).map((_, i) => (
                  <div key={`b${i}`} />
                ))}
                {Array.from({ length: days }).map((_, i) => {
                  const day = i + 1;
                  const key = `${mk}-${String(day).padStart(2, "0")}`;
                  const f = byDate[key];
                  const isBest = weekend && key === weekend.date;
                  const tone = isBest
                    ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
                    : !f
                      ? "text-neutral-300 dark:text-neutral-700"
                      : f.price <= low
                        ? "bg-neutral-200/70 dark:bg-neutral-700/50"
                        : f.price >= high
                          ? "text-neutral-500 dark:text-neutral-400"
                          : "";
                  return (
                    <button
                      key={key}
                      type="button"
                      disabled={!f}
                      onClick={() =>
                        onRefine(
                          { date: key, month: undefined, layout: "grid" },
                          `Flights${intent.city ? ` to ${intent.city}` : ""} on ${dayLabel(key, { day: "numeric", month: "long" })}`
                        )
                      }
                      aria-label={f ? `${dayLabel(key, { weekday: "long", day: "numeric", month: "long" })}, from ${money(f.price)}` : undefined}
                      className={`flex h-11 flex-col items-center justify-center rounded-md text-[11px] transition-colors enabled:hover:bg-neutral-200 dark:enabled:hover:bg-neutral-700 ${FOCUS} ${tone}`}
                    >
                      <span className="font-mono font-medium leading-none tabular-nums">{day}</span>
                      {f && <span className="mt-0.5 font-mono text-[8px] leading-none tabular-nums opacity-70">£{Math.round(f.price)}</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
      <p className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-[10px] text-neutral-500 dark:text-neutral-400">
        <span>Shaded: cheaper days</span>
        <span>Solid: cheapest weekend day</span>
        <span>Tap a day to see its flights</span>
      </p>
    </div>
  );
}

// Only the weekends: a Friday, Saturday and Sunday per row, with the cheapest one picked out.
function Weekends({ list, intent, onRefine }: { list: Flight[]; intent: Intent; onRefine: Refine }) {
  const byDate = useMemo(() => {
    const map: Record<string, Flight> = {};
    for (const f of list) if (!map[f.date] || f.price < map[f.date].price) map[f.date] = f;
    return map;
  }, [list]);
  const column = (d: string) => {
    const dow = new Date(`${d}T00:00:00`).getDay();
    return dow === 5 ? 0 : dow === 6 ? 1 : dow === 0 ? 2 : -1;
  };
  const dates = Object.keys(byDate).sort();
  const weekendDates = dates.filter((d) => column(d) >= 0);
  const sorted = weekendDates.map((d) => byDate[d].price).sort((a, b) => a - b);
  const low = sorted[Math.floor(sorted.length / 3)] ?? 0;
  let best: Flight | null = null;
  for (const d of weekendDates) if (!best || byDate[d].price < best.price) best = byDate[d];
  const months = Array.from(new Set(dates.map((d) => d.slice(0, 7))));

  return (
    <div className="space-y-3">
      <p className={EYEBROW}>Weekend price calendar</p>
      {best && (
        <p className="flex justify-between gap-3 rounded-lg bg-neutral-900 px-4 py-2.5 text-xs font-medium text-white dark:bg-white dark:text-neutral-900">
          <span>
            Cheapest weekend departure (Fri to Sun):{" "}
            {dayLabel(best.date, { weekday: "long", day: "numeric", month: "long" })}
          </span>
          <span className="font-mono font-semibold tabular-nums">{money(best.price)}</span>
        </p>
      )}
      <div className={`grid grid-cols-1 gap-3 ${months.length >= 3 ? "md:grid-cols-3" : "md:grid-cols-2"}`}>
        {months.map((mk) => {
          const y = Number(mk.slice(0, 4));
          const m = Number(mk.slice(5, 7)) - 1;
          const days = new Date(y, m + 1, 0).getDate();
          const blanks = (new Date(y, m, 1).getDay() + 6) % 7;
          const rows: (string | null)[][] = [];
          for (let day = 1; day <= days; day++) {
            const key = `${mk}-${String(day).padStart(2, "0")}`;
            const col = column(key);
            if (col < 0) continue;
            const row = Math.floor((day - 1 + blanks) / 7);
            (rows[row] ||= [null, null, null])[col] = key;
          }
          return (
            <div key={mk} className={`${PANEL} p-3`}>
              <p className="mb-2 text-center text-sm font-medium">
                {MONTH_NAMES[m + 1]} {y}
              </p>
              <div className="grid grid-cols-3 gap-1">
                {["Fri", "Sat", "Sun"].map((w) => (
                  <div key={w} aria-hidden="true" className="pb-1 text-center font-mono text-[10px] text-neutral-500 dark:text-neutral-400">
                    {w}
                  </div>
                ))}
                {rows
                  .filter(Boolean)
                  .flatMap((row, ri) =>
                    row.map((key, ci) => {
                      const f = key ? byDate[key] : undefined;
                      if (!key || !f) return <div key={`${ri}-${ci}`} className="h-11" />;
                      const day = Number(key.slice(8));
                      const isBest = best && key === best.date;
                      const tone = isBest
                        ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
                        : f.price <= low
                          ? "bg-neutral-300/70 dark:bg-neutral-600/60"
                          : "bg-neutral-100 dark:bg-neutral-800";
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() =>
                            onRefine(
                              { date: key, month: undefined, layout: "grid" },
                              `Flights${intent.city ? ` to ${intent.city}` : ""} on ${dayLabel(key, { day: "numeric", month: "long" })}`
                            )
                          }
                          aria-label={`${dayLabel(key, { weekday: "long", day: "numeric", month: "long" })}, from ${money(f.price)}${isBest ? ", the cheapest weekend departure" : ""}`}
                          className={`flex h-11 flex-col items-center justify-center rounded-md transition-opacity hover:opacity-80 ${FOCUS} ${tone}`}
                        >
                          <span className="font-mono text-xs font-semibold leading-none tabular-nums">{day}</span>
                          <span className="mt-1 font-mono text-[10px] leading-none tabular-nums opacity-70">£{Math.round(f.price)}</span>
                        </button>
                      );
                    })
                  )}
              </div>
            </div>
          );
        })}
      </div>
      <p className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-[10px] text-neutral-500 dark:text-neutral-400">
        <span>Darker: cheaper weekends</span>
        <span>Solid: cheapest departure</span>
        <span>Tap a day to see its flights</span>
      </p>
    </div>
  );
}

// "Where can I go?" as a set of places.
function Destinations({ list, intent, onRefine }: { list: Flight[]; intent: Intent; onRefine: Refine }) {
  const [all, setAll] = useState(false);
  const places = useMemo(() => {
    const groups: Record<string, { country: string; prices: number[] }> = {};
    for (const f of list) (groups[f.city] ||= { country: f.country, prices: [] }).prices.push(f.price);
    return Object.entries(groups)
      .map(([city, g]) => {
        const p = [...g.prices].sort((a, b) => a - b);
        return { city, country: g.country, typical: p[Math.floor(p.length / 2)], count: p.length };
      })
      .sort((a, b) => a.typical - b.typical);
  }, [list]);
  const shown = all ? places : places.slice(0, 6);
  return (
    <div className="space-y-3">
      <p className={EYEBROW}>
        {places.length} destination{places.length === 1 ? "" : "s"}
        {intent.maxPrice ? ` within £${intent.maxPrice}` : ""} · ~ = typical fare
      </p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {shown.map((p) => (
          <button
            key={p.city}
            type="button"
            onClick={() => onRefine({ city: p.city, layout: "grid", maxPrice: undefined }, `Flights to ${p.city}`)}
            className={`${BTN} p-4`}
          >
            <span className="block truncate text-base font-semibold">{p.city}</span>
            <span className="block text-[11px] text-neutral-500 dark:text-neutral-400">{p.country}</span>
            <span className="mt-3 block font-mono text-lg font-semibold tabular-nums">~£{Math.round(p.typical)}</span>
            <span className="block text-[10px] text-neutral-500 dark:text-neutral-400">
              {p.count} flight{p.count === 1 ? "" : "s"}
            </span>
          </button>
        ))}
      </div>
      {places.length > 6 && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => setAll(!all)}
            className={`rounded-full border border-neutral-300 px-4 py-2 text-xs font-medium text-neutral-600 hover:text-neutral-900 dark:border-neutral-700 dark:text-neutral-300 dark:hover:text-white ${FOCUS}`}
          >
            {all ? "Show fewer" : `Show ${places.length - 6} more`}
          </button>
        </div>
      )}
    </div>
  );
}

// What a stated budget buys, and what's left.
function Budget({ list, intent, onRefine }: { list: Flight[]; intent: Intent; onRefine: Refine }) {
  const budget = intent.maxPrice ?? 0;
  const cities = useMemo(() => {
    const best: Record<string, Flight> = {};
    for (const f of list) if (!best[f.city] || f.price < best[f.city].price) best[f.city] = f;
    return Object.values(best).sort((a, b) => a.price - b.price).slice(0, 6);
  }, [list]);
  const cheapest = list[0];
  return (
    <div className="space-y-3">
      <div className={`${PANEL} p-5`}>
        <p className={EYEBROW}>Your budget</p>
        <p className="mt-1 font-mono text-3xl font-semibold tabular-nums">£{budget}</p>
        <div className="mt-4 flex justify-between font-mono text-[11px] tabular-nums text-neutral-500 dark:text-neutral-400">
          <span>Cheapest option uses</span>
          <span>{Math.round((cheapest.price / budget) * 100)}%</span>
        </div>
        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-700">
          <div className="h-full rounded-full bg-neutral-900 dark:bg-white" style={{ width: `${Math.min(100, (cheapest.price / budget) * 100)}%` }} />
        </div>
      </div>
      <p className="text-sm font-semibold">Affordable destinations</p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {cities.map((f) => (
          <button
            key={f.city}
            type="button"
            onClick={() => onRefine({ city: f.city, layout: "grid", maxPrice: undefined }, `Flights to ${f.city}`)}
            className={`${BTN} space-y-2 p-4`}
          >
            <span className="block truncate text-base font-semibold">{f.city}</span>
            <span className="flex justify-between text-xs">
              <span className="text-neutral-500 dark:text-neutral-400">Trip cost</span>
              <span className="font-mono font-semibold tabular-nums">£{Math.round(f.price)}</span>
            </span>
            <span className="flex justify-between text-xs">
              <span className="text-neutral-500 dark:text-neutral-400">Budget left</span>
              <span className="font-mono font-semibold tabular-nums">£{Math.round(budget - f.price)}</span>
            </span>
            <span className="block h-1.5 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-700">
              <span className="block h-full rounded-full bg-neutral-900 dark:bg-white" style={{ width: `${(f.price / budget) * 100}%` }} />
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

// The best five overall: price and speed blended into one score.
function Ranked({ list }: { list: Flight[] }) {
  const ranked = useMemo(() => {
    const pool = list.slice(0, 200);
    const prices = pool.map((f) => f.price);
    const mins = pool.map((f) => f.minutes);
    const [loP, hiP, loM, hiM] = [Math.min(...prices), Math.max(...prices), Math.min(...mins), Math.max(...mins)];
    const inv = (v: number, lo: number, hi: number) => (hi === lo ? 1 : 1 - (v - lo) / (hi - lo));
    return pool
      .map((f) => ({ f, score: Math.round((inv(f.price, loP, hiP) * 0.6 + inv(f.minutes, loM, hiM) * 0.4) * 100) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);
  }, [list]);
  return (
    <div className="space-y-2">
      <p className={EYEBROW}>Ranked by overall value · price + speed</p>
      {ranked.map(({ f, score }, i) => (
        <div key={f.id} className={`${PANEL} flex items-center gap-3 p-4 ${i === 0 ? "border-neutral-500 dark:border-neutral-400" : ""}`}>
          <span
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-mono text-sm font-semibold ${i === 0 ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900" : "bg-neutral-100 text-neutral-500 dark:bg-neutral-800 dark:text-neutral-400"}`}
          >
            {i + 1}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold">{f.airline}</span>
            <span className="block font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
              {f.departs} to {f.arrives} · {stopsLabel(f.stops)}
            </span>
          </span>
          <span className="w-12 shrink-0 text-right">
            <span className="block font-mono text-lg font-semibold leading-none tabular-nums">{score}</span>
            <span className="block font-mono text-[9px] text-neutral-500 dark:text-neutral-400">/100</span>
          </span>
          <span className="w-12 shrink-0 text-right font-mono text-base font-semibold tabular-nums">£{Math.round(f.price)}</span>
        </div>
      ))}
    </div>
  );
}

// One day, laid out by departure time.
function Timeline({ list, intent }: { list: Flight[]; intent: Intent }) {
  const day = intent.date ?? list[0].date;
  const flightsOnDay = list.filter((f) => f.date === day).sort((a, b) => a.departs.localeCompare(b.departs));
  const bands = [
    { label: "Morning", range: "05:00 to 11:59", test: (h: number) => h >= 5 && h < 12 },
    { label: "Afternoon", range: "12:00 to 16:59", test: (h: number) => h >= 12 && h < 17 },
    { label: "Evening", range: "17:00 to 21:59", test: (h: number) => h >= 17 && h < 22 },
    { label: "Night", range: "22:00 to 04:59", test: (h: number) => h >= 22 || h < 5 },
  ]
    .map((b) => ({ ...b, rows: flightsOnDay.filter((f) => b.test(Number(f.departs.slice(0, 2)))) }))
    .filter((b) => b.rows.length > 0);
  return (
    <div className="space-y-2">
      <p className={EYEBROW}>Departures on {dayLabel(day, { weekday: "long", day: "numeric", month: "long" })}</p>
      {bands.map((b) => {
        const low = Math.min(...b.rows.map((f) => f.price));
        return (
          <div key={b.label} className={`${PANEL} p-4`}>
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="text-sm font-semibold">
                {b.label} <span className="font-mono text-[10px] font-normal text-neutral-500 dark:text-neutral-400">{b.range}</span>
              </span>
              <span className="font-mono text-[10px] text-neutral-500 dark:text-neutral-400">from £{low.toFixed(2)}</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {b.rows.map((f) => (
                <span
                  key={f.id}
                  className={`flex items-center gap-2 rounded-full border px-2.5 py-1.5 font-mono text-xs tabular-nums ${f.price === low ? "border-transparent bg-neutral-900 text-white dark:bg-white dark:text-neutral-900" : "border-neutral-200 bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-800"}`}
                >
                  <span className="font-semibold">{f.departs}</span>
                  <span className="text-[10px] opacity-70">{f.stops === 0 ? "direct" : "1 stop"}</span>
                  <span className="font-semibold">£{Math.round(f.price)}</span>
                </span>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// The route, broken down by airline.
function Airlines({ list }: { list: Flight[] }) {
  const rows = useMemo(() => {
    const groups: Record<string, Flight[]> = {};
    for (const f of list) (groups[f.airline] ||= []).push(f);
    return Object.entries(groups)
      .map(([airline, fl]) => {
        const p = fl.map((f) => f.price).sort((a, b) => a - b);
        return {
          airline,
          count: fl.length,
          min: p[0],
          typical: p[Math.floor(p.length / 2)],
          direct: fl.filter((f) => f.stops === 0).length / fl.length,
          fastest: Math.min(...fl.map((f) => f.minutes)),
        };
      })
      .sort((a, b) => a.min - b.min);
  }, [list]);
  const top = Math.max(...rows.map((r) => r.typical));
  return (
    <div className="space-y-2">
      <p className={EYEBROW}>
        {rows.length} airline{rows.length === 1 ? "" : "s"} on this route · ranked by lowest fare
      </p>
      {rows.map((r) => (
        <div key={r.airline} className={`${PANEL} p-4`}>
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{r.airline}</p>
              <p className="mt-1 font-mono text-[10px] text-neutral-500 dark:text-neutral-400">
                {r.count} flights · {Math.round(r.direct * 100)}% direct · fastest {hours(r.fastest)}
              </p>
            </div>
            <div className="shrink-0 text-right">
              <p className="font-mono text-lg font-semibold leading-none tabular-nums">{money(r.min)}</p>
              <p className="mt-0.5 font-mono text-[10px] text-neutral-500 dark:text-neutral-400">~£{Math.round(r.typical)} typical</p>
            </div>
          </div>
          <div className="mt-3 h-1 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-700">
            <div className="h-full rounded-full bg-neutral-900/60 dark:bg-white/60" style={{ width: `${Math.max(6, (r.typical / top) * 100)}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

// Bars: cheapest fare per month, or per week. The cheapest one is filled.
function Bars({ list, by }: { list: Flight[]; by: "month" | "week" }) {
  const bars = useMemo(() => {
    const map: Record<string, { label: string; price: number }> = {};
    for (const f of list) {
      const d = new Date(`${f.date}T00:00:00`);
      let key: string;
      let label: string;
      if (by === "month") {
        key = f.date.slice(0, 7);
        label = d.toLocaleDateString("en-GB", { month: "short" });
      } else {
        const monday = new Date(d);
        monday.setDate(d.getDate() - ((d.getDay() + 6) % 7));
        key = monday.toISOString().slice(0, 10);
        label = monday.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
      }
      if (!map[key] || f.price < map[key].price) map[key] = { label, price: f.price };
    }
    return Object.keys(map).sort().map((k) => map[k]);
  }, [list, by]);
  const max = Math.max(...bars.map((b) => b.price));
  const low = bars.reduce((a, b) => (b.price < a.price ? b : a));
  return (
    <div className="space-y-2">
      <p className={EYEBROW}>
        {by === "month" ? "Cheapest by month" : "Price trend · cheapest fare per week"} · best is {by === "week" ? "w/c " : ""}
        {low.label} at {money(low.price)}
      </p>
      <div className={`${PANEL} p-4`}>
        <div className="flex h-44 items-end justify-between gap-1 sm:gap-2" role="img" aria-label={`Cheapest fare per ${by}`}>
          {bars.map((b, i) => (
            <div key={`${b.label}${i}`} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5">
              <span className={`font-mono text-[10px] tabular-nums ${b === low ? "font-semibold" : "text-neutral-500 dark:text-neutral-400"}`}>
                £{Math.round(b.price)}
              </span>
              <div
                className={`w-full max-w-[40px] rounded-t ${b === low ? "bg-neutral-900 dark:bg-white" : "bg-neutral-200 dark:bg-neutral-700"}`}
                style={{ height: `${Math.max(8, (b.price / max) * 100)}px` }}
              />
              <span className={`font-mono text-[9px] uppercase ${b === low ? "font-semibold" : "text-neutral-500 dark:text-neutral-400"}`}>{b.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// The plain fallback.
function Grid({ list }: { list: Flight[] }) {
  const [all, setAll] = useState(false);
  const rows = all ? list.slice(0, 24) : list.slice(0, 6);
  return (
    <div className="space-y-2">
      {rows.map((f) => (
        <div key={f.id} className={`${PANEL} flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3`}>
          <div className="w-28 shrink-0">
            <p className="text-xs font-semibold">{f.airline}</p>
            <p className="font-mono text-[10px] text-neutral-500 dark:text-neutral-400">
              {dayLabel(f.date, { weekday: "short", day: "numeric", month: "short" })}
            </p>
          </div>
          <div className="min-w-0 flex-1">
            <Route f={f} />
            <p className="mt-0.5 font-mono text-[10px] text-neutral-500 dark:text-neutral-400">
              {f.city} · {hours(f.minutes)} · {stopsLabel(f.stops)}
            </p>
          </div>
          <span className="ml-auto font-mono text-sm font-semibold tabular-nums">{money(f.price)}</span>
        </div>
      ))}
      {list.length > 6 && (
        <div className="flex justify-center pt-1">
          <button
            type="button"
            onClick={() => setAll(!all)}
            className={`rounded-full border border-neutral-300 px-4 py-2 text-xs font-medium text-neutral-600 hover:text-neutral-900 dark:border-neutral-700 dark:text-neutral-300 dark:hover:text-white ${FOCUS}`}
          >
            {all ? "Show fewer" : "Show more"}
          </button>
        </div>
      )}
    </div>
  );
}

/** `reasonFirst` puts the line saying why this layout was picked under the question, instead of small at the bottom. */
export function AdaptiveDemo({ reasonFirst = false }: { reasonFirst?: boolean }) {
  const [text, setText] = useState(starters[0]);
  const [title, setTitle] = useState(starters[0]);
  const [intent, setIntent] = useState<Intent>(() => interpret(starters[0]));
  const [more, setMore] = useState(false);

  const list = useMemo(() => select(intent), [intent]);

  function ask(value: string) {
    setMore(false);
    setText(value);
    setTitle(value);
    setIntent(interpret(value));
  }

  function refine(patch: Patch, label: string) {
    setTitle(label);
    setIntent((prev) => ({ ...prev, ...patch, why: "You refined the last view, so I kept what you'd already asked for." }));
  }

  const chips: { label: string; patch: Patch }[] = [];
  if (list.length > 0) {
    if (!intent.direct && intent.layout !== "comparison") chips.push({ label: "Only show direct flights", patch: { direct: true } });
    if (!intent.maxPrice) chips.push({ label: "Only flights under £100", patch: { maxPrice: 100 } });
    if (intent.sort !== "fastest") chips.push({ label: "Sort them by fastest", patch: { sort: "fastest" } });
  }

  const summary =
    list.length === 0
      ? "Nothing matches that. Try loosening one thing."
      : `Found ${list.length} flight${list.length === 1 ? "" : "s"}${intent.city ? ` to ${intent.city}` : ""}.`;

  return (
    <div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask(text);
        }}
        className="flex gap-2"
      >
        <label htmlFor="intent" className="sr-only">
          Describe what you are looking for
        </label>
        <input
          id="intent"
          value={text}
          onChange={(e) => setText(e.target.value)}
          className={`min-w-0 flex-1 rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm [@media(pointer:coarse)]:text-base text-neutral-900 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 ${FOCUS}`}
        />
        <button
          type="submit"
          className={`rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-85 dark:bg-white dark:text-neutral-900 ${FOCUS}`}
        >
          Show me
        </button>
      </form>

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {starters.map((example) => (
          <button
            key={example}
            type="button"
            onClick={() => ask(example)}
            className={`rounded-full bg-neutral-100 px-2.5 py-1 text-left text-xs font-medium text-neutral-600 transition-colors hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700 ${FOCUS}`}
          >
            {example}
          </button>
        ))}
        <button
          type="button"
          aria-expanded={more}
          aria-controls="more-examples"
          onClick={() => setMore(!more)}
          className={`rounded-full border border-neutral-300 px-2.5 py-1 text-xs font-medium text-neutral-700 transition-colors hover:border-neutral-500 hover:text-neutral-900 dark:border-neutral-700 dark:text-neutral-300 dark:hover:border-neutral-500 dark:hover:text-white ${FOCUS}`}
        >
          More examples ({moreCount}) <span aria-hidden="true">{more ? "▴" : "▾"}</span>
        </button>
      </div>
      {more && (
        <div
          id="more-examples"
          className="mt-3 grid grid-cols-1 gap-x-8 gap-y-4 border-t border-neutral-200 pt-4 dark:border-neutral-800 sm:grid-cols-2"
        >
          {moreExamples.map((g) => (
            <div key={g.group}>
              <p className={EYEBROW}>{g.group}</p>
              <ul className="mt-1.5 space-y-0.5">
                {g.items.map((item) => (
                  <li key={item}>
                    <button
                      type="button"
                      onClick={() => ask(item)}
                      className={`-mx-1 block w-full rounded px-1 py-1 text-left text-sm text-neutral-700 transition-colors hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800 dark:hover:text-white ${FOCUS}`}
                    >
                      {item}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      <div className="mt-5 min-h-[18rem] rounded-xl border border-neutral-200 bg-neutral-50 p-3 dark:border-neutral-800 dark:bg-neutral-900/60 sm:p-5">
        <p className={EYEBROW}>Query</p>
        <h3 className="mt-1 text-xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-100 sm:text-2xl">{title}</h3>
        <p aria-live="polite" className="mt-1 text-sm text-neutral-600 dark:text-neutral-300">
          {summary}
        </p>
        {reasonFirst && (
          <p className="mt-3 border-l-2 border-neutral-900 pl-3 text-base leading-6 text-neutral-900 dark:border-white dark:text-neutral-100">
            <span className="font-semibold">Why this view:</span> {intent.why}
          </p>
        )}
        <p className="mt-3 flex flex-wrap gap-2 text-[11px] font-medium text-neutral-600 dark:text-neutral-300">
          <span className="rounded-full border border-neutral-200 px-3 py-1 dark:border-neutral-700">Searching from all London airports</span>
          {intent.next3 && <span className="rounded-full border border-neutral-200 px-3 py-1 dark:border-neutral-700">Next 3 months, Oct to Dec 2026</span>}
          {intent.month && <span className="rounded-full border border-neutral-200 px-3 py-1 dark:border-neutral-700">{MONTH_NAMES[intent.month]} 2026</span>}
          {intent.maxPrice && <span className="rounded-full border border-neutral-200 px-3 py-1 dark:border-neutral-700">Up to £{intent.maxPrice}</span>}
          {intent.direct && <span className="rounded-full border border-neutral-200 px-3 py-1 dark:border-neutral-700">Direct only</span>}
        </p>

        <div className="mt-5">
          {list.length === 0 ? (
            <p className="rounded-xl border border-dashed border-neutral-300 p-6 text-center text-sm text-neutral-500 dark:border-neutral-700 dark:text-neutral-400">
              No flights for that combination in the sample data.
            </p>
          ) : (
            <>
              {intent.layout === "highlight" && <Highlight list={list} />}
              {intent.layout === "comparison" && <Comparison list={list} />}
              {intent.layout === "calendar" && <Calendar list={list} intent={intent} onRefine={refine} />}
              {intent.layout === "weekends" && <Weekends list={list} intent={intent} onRefine={refine} />}
              {intent.layout === "destinations" && <Destinations list={list} intent={intent} onRefine={refine} />}
              {intent.layout === "budget" && <Budget list={list} intent={intent} onRefine={refine} />}
              {intent.layout === "ranked" && <Ranked list={list} />}
              {intent.layout === "timeline" && <Timeline list={list} intent={intent} />}
              {intent.layout === "airlines" && <Airlines list={list} />}
              {intent.layout === "monthly" && <Bars list={list} by="month" />}
              {intent.layout === "trend" && <Bars list={list} by="week" />}
              {intent.layout === "grid" && <Grid list={list} />}
            </>
          )}
        </div>

        {chips.length > 0 && (
          <div className="mt-6 border-t border-neutral-200 pt-4 dark:border-neutral-800">
            <p className={EYEBROW}>Refine this view</p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {chips.map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => refine(chip.patch, chip.label)}
                  className={`rounded-full border border-neutral-300 px-4 py-2 text-xs font-medium text-neutral-600 transition-colors hover:border-neutral-500 hover:text-neutral-900 dark:border-neutral-700 dark:text-neutral-300 dark:hover:border-neutral-500 dark:hover:text-white ${FOCUS}`}
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {!reasonFirst && (
          <p className="mt-5 font-mono text-[10px] text-neutral-500 dark:text-neutral-400">
            [{layoutNames[intent.layout]}] {intent.why}
          </p>
        )}
      </div>
      <p className="mt-2 text-xs text-neutral-500 dark:text-neutral-400">
        Sample flights ({flights.length.toLocaleString("en-GB")}), not real fares. A keyword matcher stands in for the language model.
      </p>
    </div>
  );
}
