"use client";

import { useMemo, useState } from "react";

type Template = "ranked" | "cards" | "compare";

type Flight = {
  city: string;
  departs: string;
  minutes: number;
  stops: number;
  price: number;
};

const flights: Flight[] = [
  { city: "Lisbon", departs: "07:10", minutes: 175, stops: 0, price: 84 },
  { city: "Lisbon", departs: "12:40", minutes: 170, stops: 0, price: 112 },
  { city: "Lisbon", departs: "18:05", minutes: 310, stops: 1, price: 61 },
  { city: "Paris", departs: "06:30", minutes: 80, stops: 0, price: 58 },
  { city: "Paris", departs: "13:15", minutes: 85, stops: 0, price: 76 },
  { city: "Paris", departs: "19:40", minutes: 215, stops: 1, price: 44 },
  { city: "Rome", departs: "08:20", minutes: 160, stops: 0, price: 79 },
  { city: "Rome", departs: "15:00", minutes: 165, stops: 0, price: 101 },
  { city: "Rome", departs: "17:30", minutes: 365, stops: 1, price: 57 },
  { city: "New York", departs: "09:00", minutes: 490, stops: 0, price: 412 },
  { city: "New York", departs: "11:30", minutes: 500, stops: 0, price: 389 },
  { city: "New York", departs: "16:45", minutes: 690, stops: 1, price: 331 },
  { city: "Reykjavik", departs: "07:45", minutes: 185, stops: 0, price: 134 },
  { city: "Reykjavik", departs: "14:20", minutes: 190, stops: 0, price: 158 },
  { city: "Reykjavik", departs: "21:00", minutes: 340, stops: 1, price: 109 },
];

const cities = Array.from(new Set(flights.map((f) => f.city)));

const examples = [
  "cheapest flight to Lisbon",
  "fastest way to New York",
  "compare Paris and Rome",
  "somewhere to escape for a weekend",
];

type Plan = {
  template: Template;
  sort: "price" | "duration";
  directOnly: boolean;
  cities: string[];
  reason: string;
};

function interpret(raw: string): Plan {
  const text = raw.trim().toLowerCase();
  const mentioned = cities
    .map((city) => ({ city, at: text.indexOf(city.toLowerCase()) }))
    .filter((c) => c.at >= 0)
    .sort((a, b) => a.at - b.at)
    .map((c) => c.city);
  const base = { sort: "price" as const, directOnly: false, cities: mentioned };

  if (
    /\b(compare|vs|versus)\b/.test(text) ||
    (/\bor\b/.test(text) && mentioned.length >= 2)
  ) {
    const pair = mentioned.length >= 2 ? mentioned.slice(0, 2) : ["Lisbon", "Rome"];
    return {
      ...base,
      template: "compare",
      cities: pair,
      reason:
        mentioned.length >= 2
          ? `You named two places, so I put ${pair[0]} and ${pair[1]} side by side.`
          : "You asked to compare but named fewer than two cities, so I picked two.",
    };
  }
  if (/\b(cheap|cheapest|cheaper|lowest|budget)\b/.test(text)) {
    return {
      ...base,
      template: "ranked",
      sort: "price",
      reason: "You asked for the cheapest, so I ranked flights by price.",
    };
  }
  if (/\b(fast|fastest|quick|quickest|shortest|direct)\b/.test(text)) {
    const directOnly = /\bdirect\b/.test(text);
    return {
      ...base,
      template: "ranked",
      sort: "duration",
      directOnly,
      reason: directOnly
        ? "You asked for direct flights, so I hid the ones with stops and ranked by time."
        : "You asked for the fastest, so I ranked flights by journey time.",
    };
  }
  return {
    ...base,
    template: "cards",
    reason: "You didn't ask me to sort or compare, so I'm showing places to browse.",
  };
}

const layoutNames: Record<Template, string> = {
  ranked: "Ranked list",
  cards: "Destination cards",
  compare: "Side by side",
};

const FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#47a3f3]";

function duration(minutes: number) {
  return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, "0")}m`;
}

function stopsLabel(stops: number) {
  return stops === 0 ? "Direct" : `${stops} stop`;
}

function Ranked({ plan }: { plan: Plan }) {
  const pool = plan.cities.length ? plan.cities : cities;
  const rows = flights
    .filter((f) => pool.includes(f.city) && (!plan.directOnly || f.stops === 0))
    .sort((a, b) => (plan.sort === "price" ? a.price - b.price : a.minutes - b.minutes))
    .slice(0, 5);

  return (
    <ol className="divide-y divide-neutral-200 dark:divide-neutral-800">
      {rows.map((f, i) => (
        <li
          key={`${f.city}-${f.departs}`}
          className="grid grid-cols-[1.5rem_minmax(0,1fr)_auto] sm:grid-cols-[1.5rem_minmax(0,1fr)_5rem_5rem_4rem] items-baseline gap-x-3 py-2.5 text-sm"
        >
          <span className="font-mono text-xs text-neutral-500 dark:text-neutral-400">{i + 1}</span>
          <span className="font-medium text-neutral-900 dark:text-neutral-100">
            {f.city}
            <span className="ml-2 font-normal text-neutral-500 dark:text-neutral-400">{f.departs}</span>
          </span>
          <span className="hidden sm:block text-neutral-600 dark:text-neutral-300">{duration(f.minutes)}</span>
          <span className="hidden sm:block text-neutral-600 dark:text-neutral-300">{stopsLabel(f.stops)}</span>
          <span className="text-right font-medium text-neutral-900 dark:text-neutral-100">£{f.price}</span>
        </li>
      ))}
    </ol>
  );
}

function Cards({ plan }: { plan: Plan }) {
  const pool = plan.cities.length ? plan.cities : cities;
  return (
    <ul className="grid grid-cols-2 sm:grid-cols-3 gap-3">
      {pool.map((city) => {
        const list = flights.filter((f) => f.city === city);
        const cheapest = Math.min(...list.map((f) => f.price));
        const quickest = Math.min(...list.map((f) => f.minutes));
        const direct = list.filter((f) => f.stops === 0).length;
        return (
          <li
            key={city}
            className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-3"
          >
            <p className="font-medium text-neutral-900 dark:text-neutral-100">{city}</p>
            <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-300">from £{cheapest}</p>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              {duration(quickest)} · {direct} direct
            </p>
          </li>
        );
      })}
    </ul>
  );
}

function Compare({ plan }: { plan: Plan }) {
  const [a, b] = plan.cities;
  const stat = (city: string) => {
    const list = flights.filter((f) => f.city === city);
    return {
      price: Math.min(...list.map((f) => f.price)),
      minutes: Math.min(...list.map((f) => f.minutes)),
      direct: list.filter((f) => f.stops === 0).length,
      first: list.map((f) => f.departs).sort()[0],
    };
  };
  const sa = stat(a);
  const sb = stat(b);
  const rows: { label: string; va: string; vb: string; winner?: "a" | "b" }[] = [
    { label: "Cheapest", va: `£${sa.price}`, vb: `£${sb.price}`, winner: sa.price === sb.price ? undefined : sa.price < sb.price ? "a" : "b" },
    { label: "Quickest", va: duration(sa.minutes), vb: duration(sb.minutes), winner: sa.minutes === sb.minutes ? undefined : sa.minutes < sb.minutes ? "a" : "b" },
    { label: "Direct flights", va: String(sa.direct), vb: String(sb.direct), winner: sa.direct === sb.direct ? undefined : sa.direct > sb.direct ? "a" : "b" },
    { label: "Earliest", va: sa.first, vb: sb.first },
  ];

  return (
    <table className="w-full text-sm">
      <caption className="sr-only">
        {a} compared with {b}
      </caption>
      <thead>
        <tr className="text-left text-neutral-500 dark:text-neutral-400">
          <th scope="col" className="py-2 font-normal" />
          <th scope="col" className="py-2 font-medium text-neutral-900 dark:text-neutral-100">{a}</th>
          <th scope="col" className="py-2 font-medium text-neutral-900 dark:text-neutral-100">{b}</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
        {rows.map((r) => (
          <tr key={r.label}>
            <th scope="row" className="py-2 text-left font-normal text-neutral-500 dark:text-neutral-400">
              {r.label}
            </th>
            <td className={`py-2 ${r.winner === "a" ? "font-semibold text-neutral-900 dark:text-white" : "text-neutral-600 dark:text-neutral-300"}`}>
              {r.va}
              {r.winner === "a" && <span className="sr-only"> (better)</span>}
            </td>
            <td className={`py-2 ${r.winner === "b" ? "font-semibold text-neutral-900 dark:text-white" : "text-neutral-600 dark:text-neutral-300"}`}>
              {r.vb}
              {r.winner === "b" && <span className="sr-only"> (better)</span>}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function AdaptiveDemo() {
  const [text, setText] = useState(examples[0]);
  const [query, setQuery] = useState(examples[0]);
  const [override, setOverride] = useState<Template | null>(null);

  const plan = useMemo(() => interpret(query), [query]);
  const template = override ?? plan.template;
  const view: Plan =
    template === "compare" && plan.cities.length < 2
      ? { ...plan, cities: ["Lisbon", "Rome"] }
      : plan;

  function ask(value: string) {
    setText(value);
    setQuery(value);
    setOverride(null);
  }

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
          What do you want to do?
        </label>
        <input
          id="intent"
          value={text}
          onChange={(e) => setText(e.target.value)}
          className={`min-w-0 flex-1 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-2 text-sm text-neutral-900 dark:text-neutral-100 ${FOCUS}`}
        />
        <button
          type="submit"
          className={`rounded-lg bg-neutral-900 dark:bg-white px-4 py-2 text-sm font-medium text-white dark:text-neutral-900 hover:opacity-85 transition-opacity ${FOCUS}`}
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
              className={`rounded-full bg-neutral-100 dark:bg-neutral-800 px-2.5 py-0.5 text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors ${FOCUS}`}
            >
              {example}
            </button>
          </li>
        ))}
      </ul>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <p aria-live="polite" className="text-sm text-neutral-600 dark:text-neutral-300">
          <span className="font-medium text-neutral-900 dark:text-neutral-100">{layoutNames[template]}.</span>{" "}
          {override ? "Your choice, not mine." : plan.reason}
        </p>
        <div role="group" aria-label="Choose the layout yourself" className="flex rounded-lg border border-neutral-300 dark:border-neutral-700 p-0.5">
          {(Object.keys(layoutNames) as Template[]).map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={template === key}
              onClick={() => setOverride(key === plan.template && !override ? null : key)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${FOCUS} ${
                template === key
                  ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
                  : "text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white"
              }`}
            >
              {layoutNames[key]}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 min-h-[15rem] rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/60 p-3 sm:p-4">
        {template === "ranked" && <Ranked plan={view} />}
        {template === "cards" && <Cards plan={view} />}
        {template === "compare" && <Compare plan={view} />}
      </div>
      <p className="mt-2 text-xs text-neutral-500 dark:text-neutral-400">
        Sample data, not real fares. A keyword matcher stands in for the language model.
      </p>
    </div>
  );
}
