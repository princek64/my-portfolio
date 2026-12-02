"use client";

import { useMemo, useState } from "react";
import { cityNames, flights, type Flight } from "./flight-data";

// Five of the layouts from my MA flight-search study. The study used a language
// model to read the request and pick one layout. Here a small keyword matcher
// does that job, so this runs with no server and no API key.

type Layout = "highlight" | "comparison" | "calendar" | "destinations" | "grid";

type Intent = {
  city?: string;
  maxPrice?: number;
  direct?: boolean;
  sort: "cheapest" | "fastest";
  month?: number;
  date?: string;
  layout: Layout;
  why: string;
};

type Patch = Partial<Intent>;

const examples = [
  "cheapest direct flight to Barcelona",
  "what is the cheapest weekend to fly to Paris in October?",
  "where can I go for £60?",
  "compare a direct flight to Rome with one that has a stop",
  "surprise me",
];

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

  if (city && /compare|\bvs\b|versus|with a stop|one stop|1 stop|direct or/.test(text)) {
    return { ...base, direct: false, layout: "comparison", why: "You asked to weigh two things against each other, so I put direct and one-stop side by side." };
  }
  if (!city && (maxPrice || /where (can|could) i (go|fly)|somewhere|anywhere|where to go/.test(text))) {
    return { ...base, layout: "destinations", why: "You didn't name a place, so I'm showing where you could go." };
  }
  if (city && /weekend|which day|cheapest day|best day|what dates|when is it cheapest|cheapest time/.test(text)) {
    return { ...base, layout: "calendar", why: "The question is about which dates are cheap, so I laid out prices on a calendar." };
  }
  if (city && /cheap|cheapest|fast|fastest|quick|quickest|shortest|best/.test(text)) {
    return { ...base, layout: "highlight", why: "You asked for one best answer, so I'm showing a single flight, big and clear." };
  }
  if (city) {
    return { ...base, layout: "grid", why: "A plain search for one place, so I'm showing a simple list." };
  }
  return {
    ...base,
    layout: "grid",
    why: "I couldn't tell what you were after, so I fell back to a plain list.",
  };
}

const layoutNames: Record<Layout, string> = {
  highlight: "highlight",
  comparison: "comparison",
  calendar: "calendar",
  destinations: "destinations",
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
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {months.map((mk) => {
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
                      className={`flex h-10 flex-col items-center justify-center rounded-md text-[10px] transition-colors enabled:hover:bg-neutral-200 dark:enabled:hover:bg-neutral-700 ${FOCUS} ${tone}`}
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

export function AdaptiveDemo() {
  const [text, setText] = useState(examples[1]);
  const [title, setTitle] = useState(examples[1]);
  const [intent, setIntent] = useState<Intent>(() => interpret(examples[1]));

  const list = useMemo(() => select(intent), [intent]);

  function ask(value: string) {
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
          className={`min-w-0 flex-1 rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 ${FOCUS}`}
        />
        <button
          type="submit"
          className={`rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-85 dark:bg-white dark:text-neutral-900 ${FOCUS}`}
        >
          Show me
        </button>
      </form>

      <ul className="mt-3 flex flex-wrap gap-1.5">
        {examples.map((example) => (
          <li key={example}>
            <button
              type="button"
              onClick={() => ask(example)}
              className={`rounded-full bg-neutral-100 px-2.5 py-0.5 text-left text-xs font-medium text-neutral-600 transition-colors hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700 ${FOCUS}`}
            >
              {example}
            </button>
          </li>
        ))}
      </ul>

      <div className="mt-5 min-h-[18rem] rounded-xl border border-neutral-200 bg-neutral-50 p-3 dark:border-neutral-800 dark:bg-neutral-900/60 sm:p-5">
        <p className={EYEBROW}>Query</p>
        <h3 className="mt-1 text-xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-100 sm:text-2xl">{title}</h3>
        <p aria-live="polite" className="mt-1 text-sm text-neutral-600 dark:text-neutral-300">
          {summary}
        </p>
        <p className="mt-3 flex flex-wrap gap-2 text-[11px] font-medium text-neutral-600 dark:text-neutral-300">
          <span className="rounded-full border border-neutral-200 px-3 py-1 dark:border-neutral-700">Searching from all London airports</span>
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
              {intent.layout === "destinations" && <Destinations list={list} intent={intent} onRefine={refine} />}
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

        <p className="mt-5 font-mono text-[10px] text-neutral-500 dark:text-neutral-400">
          [{layoutNames[intent.layout]}] {intent.why}
        </p>
      </div>
      <p className="mt-2 text-xs text-neutral-500 dark:text-neutral-400">
        Sample flights ({flights.length.toLocaleString("en-GB")}), not real fares. A keyword matcher stands in for the language model.
      </p>
    </div>
  );
}
