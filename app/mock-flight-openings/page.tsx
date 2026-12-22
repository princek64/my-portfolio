import type { Metadata } from "next";
import Image from "next/image";
import { CaseTab, CaseTabs } from "../components/case-tabs";
import { FlightDemo, StudyScores } from "../components/flight-study";

// MOCK ONLY, on its own branch. Three ways to open the flight search case study, side by side in tabs.
export const metadata: Metadata = { title: "Mock: flight search openings", robots: { index: false } };

const P = ({ children }: { children: React.ReactNode }) => <p className="my-5 text-base leading-7 text-neutral-800 dark:text-neutral-300">{children}</p>;
const note = "mt-4 text-sm leading-6 text-neutral-600 dark:text-neutral-400";

function Apps() {
  const apps = [
    ["Dashboard", "dashboard-close", 1400, 836, "You decide"],
    ["Conversational", "conversational-close", 1028, 586, "You ask, it answers"],
    ["Generative UI", "calendar-close", 1320, 804, "The AI picks the layout"],
  ] as const;
  return (
    <div className="my-8 grid gap-5 sm:grid-cols-3 lg:-mx-[120px]">
      {apps.map(([name, file, w, h, line]) => (
        <figure key={name}>
          <div className="aspect-[4/3] overflow-hidden rounded-lg border border-neutral-200 dark:border-neutral-800">
            <Image src={`/work/flight-search/${file}.webp`} alt={`The ${name} app`} width={w} height={h} sizes="(max-width: 640px) 100vw, 300px" className="h-full w-full object-cover object-left-top" />
          </div>
          <figcaption className="mt-3">
            <span className="block text-base font-semibold text-neutral-900 dark:text-white">{name}</span>
            <span className="block text-sm text-neutral-600 dark:text-neutral-400">{line}</span>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

export default function Page() {
  return (
    <section>
      <h1 className="font-display text-3xl font-semibold leading-9 tracking-[-0.03em] text-neutral-900 dark:text-white">Generative UI for flight search</h1>
      <CaseTabs>
        <CaseTab label="Answer first">
          <p className={note}>The one I built. The result in the first few seconds, then the demo.</p>
          <P>Who should decide what you see when you search for flights: you, the designer, or an AI?</P>
          <P>
            I built three versions and gave all three to nine people. <strong className="font-semibold text-neutral-900 dark:text-white">The plain dashboard won.</strong> The one that changed its layout to fit each question split people. Some loved it. Others lost confidence when the layout changed and nothing stayed in the same place. People could see the result, but not why the system chose it.
          </P>
          <StudyScores />
          <P>So I built a version that tells you why. Try it, and read the line under the question.</P>
          <FlightDemo />
        </CaseTab>
        <CaseTab label="Demo first">
          <p className={note}>You use it before you read anything. Stronger as a hook, but the result comes later.</p>
          <P>Ask for a flight in your own words. The screen picks a layout to fit, and tells you why.</P>
          <FlightDemo />
          <P>
            I tested an earlier version against a dashboard and a chat, with nine people. <strong className="font-semibold text-neutral-900 dark:text-white">The plain dashboard won.</strong> People could see what the AI showed them, but not why it chose it. That line of explanation is what I added afterwards.
          </P>
          <StudyScores />
        </CaseTab>
        <CaseTab label="Story first">
          <p className={note}>Meet the three apps, guess, then see the result. The nicest read, and the slowest to the point.</p>
          <P>Who should decide what you see when you search for flights: you, the designer, or an AI? I built three apps to find out. Same flights, three answers.</P>
          <Apps />
          <P>Nine people tried all three. Which one do you think they trusted most for a real booking?</P>
          <P>
            <strong className="font-semibold text-neutral-900 dark:text-white">The plain dashboard.</strong> It also scored highest on usability. The generative one split people: they could see the result, but not why the system chose it.
          </P>
          <StudyScores />
          <P>So I built a version that tells you why.</P>
        </CaseTab>
      </CaseTabs>
    </section>
  );
}
