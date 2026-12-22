import dynamic from "next/dynamic";

// The pieces of the flight search case study (content/work/flight-search-three-ways.mdx).
// Every number here is from the study: nine people, the System Usability Scale, out of 100.

const Demo = dynamic(() => import("../playground/adaptive-demo").then((m) => m.AdaptiveDemo));

const SCORES = [
  { name: "Dashboard", score: 89.2, won: true },
  { name: "Conversational", score: 71.1 },
  { name: "Generative UI", score: 70, low: 35, high: 97.5 },
];

/** Usability scores as bars. The generative one also shows how far apart people were. */
export function StudyScores() {
  return (
    <figure className="not-prose my-8 rounded-xl border border-neutral-200 p-5 dark:border-neutral-800 sm:p-6">
      <figcaption className="text-sm text-neutral-600 dark:text-neutral-400">
        How usable people found each one, out of 100
      </figcaption>
      <ul className="mt-5 space-y-5">
        {SCORES.map(({ name, score, won, low, high }) => (
          <li key={name} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 sm:grid-cols-[8rem_1fr_3rem]">
            <span className={`text-base ${won ? "font-semibold text-neutral-900 dark:text-white" : "text-neutral-700 dark:text-neutral-300"}`}>{name}</span>
            <span className={`text-right text-base tabular-nums sm:order-3 ${won ? "font-semibold text-neutral-900 dark:text-white" : "text-neutral-700 dark:text-neutral-300"}`}>
              {score.toFixed(1)}
            </span>
            <span className="relative col-span-2 block h-3 rounded-r bg-neutral-100 dark:bg-neutral-800 sm:order-2 sm:col-span-1" aria-hidden="true">
              <span
                className={`absolute inset-y-0 left-0 rounded-r ${won ? "bg-neutral-900 dark:bg-white" : "bg-neutral-500"}`}
                style={{ width: `${score}%` }}
              />
            </span>
            {low !== undefined && high !== undefined && (
              <span className="relative col-span-2 block h-8 text-xs text-neutral-600 dark:text-neutral-400 sm:order-4 sm:col-span-1 sm:col-start-2">
                <span
                  className="absolute top-0 h-2 border-x-2 border-b-2 border-neutral-500"
                  style={{ left: `${low}%`, width: `${high - low}%` }}
                  aria-hidden="true"
                />
                <span className="absolute top-3 whitespace-nowrap tabular-nums" style={{ right: `${100 - high}%` }}>
                  people ranged from {low} to {high}
                </span>
              </span>
            )}
          </li>
        ))}
      </ul>
    </figure>
  );
}

/** The working demo from the playground, with the reason for each layout moved up to where you can't miss it. */
export function FlightDemo() {
  return (
    <div className="not-prose my-8">
      <Demo reasonFirst />
    </div>
  );
}

/** What sat under a price calendar in the study, and what sits there now. */
export function ReasonBeforeAfter() {
  const box = "rounded-xl border p-4 sm:p-5";
  const label = "text-sm text-neutral-600 dark:text-neutral-400";
  const line = "mt-2 font-mono text-sm leading-6 text-neutral-900 dark:text-neutral-100";
  return (
    <div className="not-prose my-8 grid gap-4 sm:grid-cols-2">
      <div className={`${box} border-neutral-200 dark:border-neutral-800`}>
        <p className={label}>In the study</p>
        <p className={line}>[calendar]</p>
      </div>
      <div className={`${box} border-neutral-900 dark:border-neutral-200`}>
        <p className={label}>Now</p>
        <p className={line}>[calendar] The question is about which dates are cheap, so I laid out prices on a calendar.</p>
      </div>
    </div>
  );
}
