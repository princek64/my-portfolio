// One list, used by the page and by the structured data Google reads.

export const services = [
  {
    n: "01",
    name: "Design engineering",
    summary:
      "One person from idea to shipped interface. I design it, then build it in code, so nothing gets lost between a mock-up and the real thing.",
    points: ["Interface design in Figma", "Production frontend code", "Design and build in one loop"],
  },
  {
    n: "02",
    name: "Frontend development",
    summary: "Fast, accessible interfaces in React, Next.js and Vue, written in TypeScript and styled with Tailwind CSS.",
    points: ["React, Next.js and Vue", "TypeScript and Tailwind CSS", "Tests that catch regressions"],
  },
  {
    n: "03",
    name: "Design systems",
    summary: "Tokens, components and patterns your team can reuse, with the decisions written down.",
    points: ["Design tokens, kept in sync with code", "Component libraries", "Documented decisions"],
  },
  {
    n: "04",
    name: "UX research and testing",
    summary: "Interviews and usability tests, so the design is based on what people actually do.",
    points: ["User interviews", "Usability testing", "Findings your team can act on"],
  },
  {
    n: "05",
    name: "Prototyping",
    summary: "Interactive prototypes in code, so you can test an idea with real people before you build it.",
    points: ["Coded, clickable prototypes", "Quick to change", "Ready for user testing"],
  },
  {
    n: "06",
    name: "Accessibility",
    summary: "Built in from the start, not patched on at the end: keyboard use, colour contrast and screen readers.",
    points: ["Keyboard and screen reader support", "Colour contrast", "Reviews of existing interfaces"],
  },
] as const;

export const goodFit = [
  "A new product that needs its first version, designed and built.",
  "An existing product whose front end has outgrown itself, or that has no design system yet.",
  "An idea you want to test with real people before you commit to a full build.",
  "A redesign that needs user research behind it.",
  "A product that uses AI, where the interface has to show what the model did and why.",
  "A charity or community project that needs a site that works for everyone.",
];

export const steps = [
  { n: "1", title: "Talk", text: "A short call to understand the problem, who it is for, and what good looks like." },
  { n: "2", title: "Plan", text: "A clear scope, timeline and price, agreed before any work starts." },
  { n: "3", title: "Design and build", text: "Design and code move together, with regular check-ins so there are no surprises." },
  { n: "4", title: "Hand over", text: "Clean code, notes on the decisions, and a handover so your team can run it." },
];

export const tools = ["Figma", "React", "Next.js", "TypeScript", "Vue", "Tailwind CSS", "Design tokens", "Playwright"];
