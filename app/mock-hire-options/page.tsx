import type { Metadata } from "next";
import { CaseTab, CaseTabs } from "../components/case-tabs";
import { Experience, jobs } from "../components/experience";
import { SectionLabel } from "../components/pixel-ui";

// MOCK ONLY, on its own branch. Three ways to show work history and ask for the job.
export const metadata: Metadata = { title: "Mock: work history options", robots: { index: false } };

const note = "mb-10 mt-4 text-sm leading-6 text-neutral-600 dark:text-neutral-400";
const status = "mb-5 text-sm font-medium text-neutral-600 dark:text-neutral-400";
const h1 = "font-display text-[44px] font-semibold leading-[1.05] tracking-[-0.03em] text-neutral-900 dark:text-white";
const solid = "inline-flex rounded-lg border border-transparent bg-neutral-900 px-4 py-2 font-display text-sm font-semibold text-white dark:bg-white dark:text-neutral-900";
const line = "inline-flex rounded-lg border border-neutral-300 px-4 py-2 font-display text-sm font-semibold text-neutral-900 dark:border-neutral-700 dark:text-white";
const Buttons = () => (
  <div className="mt-6 flex gap-2">
    <span className={solid}>Email me</span>
    <span className={line}>Resume</span>
  </div>
);
const Headline = () => <p className={h1}>I design it.<br />I build it.</p>;

export default function Page() {
  return (
    <section>
      <h1 className="font-display text-3xl font-semibold leading-9 tracking-[-0.03em] text-neutral-900 dark:text-white">Work history and the ask</h1>
      <CaseTabs>
        <CaseTab label="Full lines">
          <p className={note}>The one I built. The ask is the first line on the page. Each job says what you did, with the numbers.</p>
          <p className={status}>Design Engineer in London, open to full-time roles</p>
          <Headline />
          <Buttons />
          <div className="mt-16"><SectionLabel>experience</SectionLabel><Experience /></div>
        </CaseTab>
        <CaseTab label="One line each">
          <p className={note}>Closest to sammii.dev. Fast to scan, but the numbers are gone. The ask is a full sentence under the headline.</p>
          <p className={status}>Design Engineer based in London</p>
          <Headline />
          <p className="mt-5 text-lg leading-7 text-neutral-800 dark:text-neutral-200">I&apos;m looking for a full-time design engineer role.</p>
          <Buttons />
          <div className="mt-16">
            <SectionLabel>experience</SectionLabel>
            <ol className="divide-y divide-neutral-200 border-y border-neutral-200 dark:divide-neutral-800 dark:border-neutral-800">
              {jobs.map((j) => (
                <li key={j.where} className="grid gap-x-6 py-3.5 sm:grid-cols-[7rem_minmax(0,1fr)_auto]">
                  <span className="text-sm leading-6 text-neutral-600 dark:text-neutral-400">{j.when}</span>
                  <span className="text-base font-semibold text-neutral-900 dark:text-white">{j.where}</span>
                  <span className="text-base text-neutral-700 dark:text-neutral-300">{j.role}</span>
                </li>
              ))}
            </ol>
          </div>
        </CaseTab>
        <CaseTab label="Numbers first">
          <p className={note}>The results lead and the jobs follow. The boldest one, but numbers without their story can feel like a sales page.</p>
          <p className={status}>Design Engineer in London, open to full-time roles</p>
          <Headline />
          <Buttons />
          <div className="mt-16">
            <SectionLabel>experience</SectionLabel>
            <dl className="grid gap-8 border-y border-neutral-200 py-7 dark:border-neutral-800 sm:grid-cols-3 sm:gap-6">
              {[
                ["340", "legal staff use a document tool I designed and built. It saves each an estimated 3 to 5 hours a week."],
                ["1,000", "people use the purchase order screens I reworked, with less repeated data entry."],
                ["40%", "more engagement on CovidIndia.org after I made its charts clearer."],
              ].map(([n, t]) => (
                <div key={n} className="flex flex-col">
                  <dt className="order-2 mt-2 text-sm leading-[22px] text-neutral-700 dark:text-neutral-300">{t}</dt>
                  <dd className="font-display text-4xl font-semibold tracking-[-0.03em] text-neutral-900 dark:text-white">~{n}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-5 text-base leading-[26px] text-neutral-800 dark:text-neutral-300">
              GetSociable, 2026. SPARK Business Works, 2020 to 2026. CovidIndia.org, 2020. Scientific Animations, 2019 to 2020.
            </p>
          </div>
        </CaseTab>
      </CaseTabs>
    </section>
  );
}
