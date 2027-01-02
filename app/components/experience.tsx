import Link from "next/link";
import type { ReactNode } from "react";

// Work history for the home page. The lines come from the CV and the case studies, so change them together.

type Job = {
  when: string;
  role: string;
  where: string;
  text: string;
  /** Results, with the number first in bold. */
  points?: ReactNode[];
  links?: { href: string; label: string }[];
};

const Num = ({ children }: { children: ReactNode }) => (
  <strong className="font-semibold text-neutral-900 dark:text-white">{children}</strong>
);

export const jobs: Job[] = [
  {
    when: "2026 to now",
    role: "Design Engineer, volunteer",
    where: "Scottish Tech Army",
    text: "Designed and built Community Christmas for Marmalade Trust, so people spending Christmas alone can find a lunch, carols or company nearby.",
    points: [
      <>
        <Num>336 events</Num> across the UK were on the map for Christmas 2026.
      </>,
    ],
    links: [{ href: "/work/community-christmas-map", label: "Community Christmas" }],
  },
  {
    when: "2026",
    role: "Design Engineer, contract",
    where: "GetSociable",
    text: "Redesigned onboarding, home, discovery and planning for a social events app, and built a design console the team could test on their phones.",
    points: [
      <>
        Events and plans now have their own tabs on the home screen, <Num>live in the app</Num>.
      </>,
      <>
        Ran <Num>7 user interviews</Num> and used the findings to improve the parts where people weren&apos;t sure what to do.
      </>,
    ],
    links: [{ href: "/work/getsociable", label: "GetSociable" }],
  },
  {
    when: "2020 to 2026",
    role: "Frontend Engineer",
    where: "SPARK Business Works",
    text: "An agency that builds products for clients. I was responsible for the frontend on the complex ones, reviewed code and mentored junior developers.",
    points: [
      <>
        A document tool for about <Num>340 legal staff</Num>, saving each an estimated 3 to 5 hours a week.
      </>,
      <>
        Purchase order screens for about <Num>1,000 people</Num>, reworked to cut repeated data entry.
      </>,
      <>
        A Figma design system turned into <Num>Vue components and tokens</Num>, used across CC Power&apos;s fleet app.
      </>,
    ],
    links: [
      { href: "/work/ccpower", label: "CC Power" },
      { href: "/work/orbit-four", label: "OrbitFour" },
    ],
  },
  {
    when: "2020",
    role: "Web Developer, volunteer",
    where: "CovidIndia.org",
    text: "Designed and built national, state and district views of public COVID-19 data.",
    points: [
      <>
        Made the charts easier to read, which increased engagement by <Num>around 40%</Num>.
      </>,
    ],
  },
  {
    when: "2019 to 2020",
    role: "Frontend Developer",
    where: "Scientific Animations",
    text: "Designed and built interactive colour theory tools for children on iPad and web.",
    points: [
      <>
        Built an internal <Num>React CMS</Num> for the content team.
      </>,
    ],
  },
];

export function Experience() {
  return (
    <ol className="divide-y divide-neutral-200 border-y border-neutral-200 dark:divide-neutral-800 dark:border-neutral-800">
      {jobs.map((job) => (
        <li key={job.where} className="grid gap-x-6 gap-y-1 py-5 sm:grid-cols-[7rem_minmax(0,1fr)]">
          <p className="text-sm leading-6 tabular-nums text-neutral-600 dark:text-neutral-400">{job.when}</p>
          <div className="min-w-0">
            <h3 className="text-base font-semibold leading-6 tracking-[-0.01em] text-neutral-900 dark:text-white">
              {job.where}
              <span className="block font-normal text-neutral-600 dark:text-neutral-400 sm:inline">
                <span className="max-sm:hidden">, </span>
                {job.role}
              </span>
            </h3>
            <p className="mt-1.5 text-base leading-[26px] text-neutral-800 dark:text-neutral-300">{job.text}</p>
            {job.points && (
              <ul className="mt-2.5 space-y-1.5">
                {job.points.map((point, i) => (
                  <li key={i} className="flex gap-3 text-base leading-[26px] text-neutral-800 dark:text-neutral-300">
                    <span aria-hidden="true" className="mt-[10px] h-[6px] w-[6px] shrink-0 bg-neutral-400 dark:bg-neutral-500" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            )}
            {job.links && (
              <p className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-sm leading-6">
                {job.links.map(({ href, label }) => (
                  <Link
                    key={href}
                    href={href}
                    className="font-medium text-neutral-900 underline decoration-neutral-400 underline-offset-4 transition-colors hover:decoration-neutral-900 dark:text-neutral-100 dark:decoration-neutral-600 dark:hover:decoration-neutral-100"
                  >
                    {label} case study
                  </Link>
                ))}
              </p>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
