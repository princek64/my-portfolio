import type { Showcase } from "./project-showcase";

// No fill behind the images: they sit straight on the page.
const stage = "";

export type ShowcaseEntry = Showcase & {
  /** Wider arrangement for the full-width cards on the Work page. */
  wide?: Pick<Showcase, "aspect" | "images">;
};

export const showcases: ShowcaseEntry[] = [
  {
    title: "Community Christmas Map",
    year: 2026,
    description:
      "A site, designed and built with Marmalade Trust, that helps people spending Christmas alone find a lunch, carols or company nearby.",
    tags: ["Product design", "Development", "Accessibility"],
    outcome: "Live now. Hundreds of people have used it to find something to do on Christmas Day.",
    slug: "community-christmas-map",
    url: "https://www.communitychristmas.org.uk",
    linkLabel: "Live site",
    background: stage,
    aspect: "aspect-[640/340]",
    priority: true,
    images: [
      { src: "/work/community-christmas-map/web-visitor.webp", width: 2880, height: 1800, left: 3.5, top: 6, size: 66, sizes: "(max-width: 640px) 66vw, 424px", screen: true },
      { src: "/work/community-christmas-map/mobile-christmas-day.png", width: 802, height: 1626, left: 72, top: 1.7, size: 24.5, sizes: "(max-width: 640px) 25vw, 157px" },
    ],
  },
  {
    title: "GetSociable",
    year: 2026,
    description:
      "Redesigned onboarding, discovery and planning for a social events app, and built an interactive prototype the team could try before building.",
    tags: ["Product design", "Design systems", "Prototyping"],
    outcome: "The main change is live: browsing events and planning a night out now have their own place.",
    slug: "getsociable",
    url: "https://getsociable.app/",
    linkLabel: "Live app",
    background: stage,
    aspect: "aspect-[308/260]",
    images: [
      { src: "/work/getsociable/search-categories.png", width: 802, height: 1626, left: 13, top: 14, size: 33, sizes: "(max-width: 640px) 36vw, 124px", rotate: -5, layer: "back" },
      { src: "/work/getsociable/group-plans.png", width: 802, height: 1626, left: 54, top: 14, size: 33, sizes: "(max-width: 640px) 36vw, 124px", rotate: 5, layer: "back" },
      { src: "/work/getsociable/home.png", width: 802, height: 1626, left: 30.5, top: 3, size: 39, sizes: "(max-width: 640px) 42vw, 148px", layer: "front" },
    ],
    wide: {
      aspect: "aspect-[640/340]",
      images: [
        { src: "/work/getsociable/search-categories.png", width: 802, height: 1626, left: 22, top: 9, size: 21, sizes: "(max-width: 640px) 21vw, 134px", rotate: -4, layer: "back" },
        { src: "/work/getsociable/group-plans.png", width: 802, height: 1626, left: 57, top: 9, size: 21, sizes: "(max-width: 640px) 21vw, 134px", rotate: 4, layer: "back" },
        { src: "/work/getsociable/home.png", width: 802, height: 1626, left: 38, top: 2.5, size: 24, sizes: "(max-width: 640px) 24vw, 154px", layer: "front" },
      ],
    },
  },
  {
    title: "Generative UI for flight search",
    year: 2026,
    description:
      "My MA research: three flight search apps on the same data, tested with nine people, to see who should decide what you see, the designer or an AI.",
    tags: ["UX research", "AI interfaces", "Prototyping"],
    outcome: "People trusted the plain dashboard most. The generative UI split opinion.",
    slug: "flight-search-three-ways",
    background: stage,
    aspect: "aspect-[308/260]",
    images: [
      { src: "/work/flight-search/dashboard.webp", width: 1600, height: 1266, left: 4, top: 5, size: 60, sizes: "(max-width: 640px) 60vw, 190px", screen: true, layer: "back" },
      { src: "/work/flight-search/conversational.webp", width: 1600, height: 1000, left: 17, top: 24, size: 60, sizes: "(max-width: 640px) 60vw, 190px", screen: true, layer: "back" },
      { src: "/work/flight-search/generative-calendar.webp", width: 1600, height: 1000, left: 31, top: 43, size: 62, sizes: "(max-width: 640px) 62vw, 196px", screen: true, layer: "front" },
    ],
    wide: {
      aspect: "aspect-[640/340]",
      images: [
      { src: "/work/flight-search/dashboard.webp", width: 1600, height: 1266, left: 3, top: 6, size: 50, sizes: "(max-width: 640px) 50vw, 320px", screen: true, layer: "back" },
      { src: "/work/flight-search/conversational.webp", width: 1600, height: 1000, left: 25, top: 16, size: 50, sizes: "(max-width: 640px) 50vw, 320px", screen: true, layer: "back" },
      { src: "/work/flight-search/generative-calendar.webp", width: 1600, height: 1000, left: 47, top: 21, size: 50, sizes: "(max-width: 640px) 50vw, 320px", screen: true, layer: "front" },
      ],
    },
  },
  {
    title: "Ichie",
    year: 2026,
    description:
      "Designed and built a personal CRM for remembering the people you meet at events and what you talked about.",
    tags: ["Product design", "Development"],
    outcome: "Live, and I use it after events myself.",
    slug: "ichie",
    url: "https://ichie-web.vercel.app/",
    linkLabel: "Live app",
    background: stage,
    aspect: "aspect-[308/260]",
    images: [
      { src: "/work/ichie/people-redacted.png", width: 802, height: 1626, left: 13, top: 14, size: 33, sizes: "(max-width: 640px) 36vw, 124px", rotate: -5, layer: "back" },
      { src: "/work/ichie/event-detail.png", width: 802, height: 1626, left: 54, top: 14, size: 33, sizes: "(max-width: 640px) 36vw, 124px", rotate: 5, layer: "back" },
      { src: "/work/ichie/moments.png", width: 802, height: 1626, left: 30.5, top: 3, size: 39, sizes: "(max-width: 640px) 42vw, 148px", layer: "front" },
    ],
    wide: {
      aspect: "aspect-[640/340]",
      images: [
        { src: "/work/ichie/people-redacted.png", width: 802, height: 1626, left: 22, top: 9, size: 21, sizes: "(max-width: 640px) 21vw, 134px", rotate: -4, layer: "back" },
        { src: "/work/ichie/event-detail.png", width: 802, height: 1626, left: 57, top: 9, size: 21, sizes: "(max-width: 640px) 21vw, 134px", rotate: 4, layer: "back" },
        { src: "/work/ichie/moments.png", width: 802, height: 1626, left: 38, top: 2.5, size: 24, sizes: "(max-width: 640px) 24vw, 154px", layer: "front" },
      ],
    },
  },
  {
    title: "CC Power Connect",
    year: 2026,
    description:
      "Built the fleet management module, pre-trip inspections and repair orders for an internal app used by an electrical contractor's field crews.",
    tags: ["Vue 3", "TypeScript", "Quasar"],
    outcome: "Live and used by the company's field crews.",
    slug: "ccpower",
    url: "https://www.ccpwr.com/",
    linkLabel: "Company website",
    background: stage,
    aspect: "aspect-[640/340]",
    images: [
      { src: "/work/ccpower/inspection-form.png", width: 1688, height: 1195, left: 5, top: 6, size: 56, sizes: "(max-width: 640px) 56vw, 360px", screen: true, layer: "back" },
      { src: "/work/ccpower/fleet-list.png", width: 1688, height: 1195, left: 37, top: 10, size: 58, sizes: "(max-width: 640px) 58vw, 372px", screen: true, layer: "front" },
    ],
  },
  {
    title: "OrbitFour",
    year: 2025,
    description:
      "Built most of the frontend and much of the backend for a domain registrar: search, checkout, DNS, transfers, billing and an admin portal.",
    tags: ["Vue", "Nuxt", "Node.js"],
    outcome: "A registrar built from scratch, live in production.",
    slug: "orbit-four",
    url: "https://www.orbitfour.com/",
    linkLabel: "Live site",
    background: stage,
    aspect: "aspect-[640/340]",
    images: [
      { src: "/work/orbit-four/domain-search.webp", width: 2000, height: 1108, left: 4, top: 7, size: 62, sizes: "(max-width: 640px) 62vw, 400px", screen: true, layer: "back" },
      { src: "/work/orbit-four/billing.webp", width: 2000, height: 1108, left: 34, top: 15, size: 62, sizes: "(max-width: 640px) 62vw, 400px", screen: true, layer: "front" },
    ],
  },
  {
    title: "Miller Johnson",
    year: 2024,
    description:
      "Built the frontend for a law firm's internal eDiscovery tool, replacing spreadsheets for tracking cases, vendor invoices and approvals.",
    tags: ["React", "Next.js", "Material UI"],
    outcome: "Replaced spreadsheets for the eDiscovery team. Live on the firm's intranet.",
    slug: "miller-johnson",
    url: "https://millerjohnson.com/",
    linkLabel: "Company website",
    background: "overflow-hidden rounded-2xl border border-neutral-200 bg-white dark:border-neutral-700",
    aspect: "aspect-[640/340]",
    images: [
      { src: "/work/logos/miller-johnson.png", width: 273, height: 136, left: 32, top: 16.5, size: 36, sizes: "(max-width: 640px) 36vw, 230px" },
    ],
  },
];

const featuredSlugs = ["community-christmas-map", "getsociable", "flight-search-three-ways"];
export const featured = featuredSlugs.map((slug) => showcases.find((x) => x.slug === slug)!);

// London Design Guide has a live site and no case study (yet), so it is not in
// the case study lists above. The home page shows it second, full width.
export const londonDesignGuide: Showcase = {
  title: "London Design Guide",
  year: 2026,
  description:
    "An independent guide to London’s design scene. Find this week’s events, meet a local design community, or browse open roles.",
  tags: ["Product design", "Development"],
  url: "https://www.londondesignguide.co.uk/",
  linkLabel: "Live site",
  background: stage,
  aspect: "aspect-[640/340]",
  images: [
    { src: "/work/london-design-guide/desktop.webp", width: 2880, height: 1800, left: 3.5, top: 6, size: 66, sizes: "(max-width: 640px) 66vw, 424px", screen: true },
    { src: "/work/london-design-guide/mobile.png", width: 802, height: 1626, left: 72, top: 1.7, size: 24.5, sizes: "(max-width: 640px) 25vw, 157px" },
  ],
};

/** The home page's Recent work: the big one, London Design Guide full width under it, then the two case studies. */
export const homeFeatured: Showcase[] = [featured[0], londonDesignGuide, ...featured.slice(1)];
