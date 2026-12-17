import "./global.css";
import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import localFont from "next/font/local";
import { Navbar } from "./components/nav";
import { NavHistory } from "./components/nav-history";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/next";
import Footer from "./components/footer";
import { ThemeProvider } from "./components/theme-switch";
import { PostHog } from "./components/posthog";
import { metaData, socialLinks } from "./config";

// Fonts are bundled with the site, not fetched from Google while building.
const spaceGrotesk = localFont({
  src: [
    { path: "./fonts/space-grotesk-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "./fonts/space-grotesk-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "./fonts/space-grotesk-latin-600-normal.woff2", weight: "600", style: "normal" },
    { path: "./fonts/space-grotesk-latin-700-normal.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-space",
  display: "swap",
});

const pixelify = localFont({
  src: [
    { path: "./fonts/pixelify-sans-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "./fonts/pixelify-sans-latin-500-normal.woff2", weight: "500", style: "normal" },
  ],
  variable: "--font-pixelify",
  display: "swap",
});

const ogImageUrl = `${metaData.ogImage}?title=${encodeURIComponent(
  metaData.seoTitle
)}&v=3`;

export const metadata: Metadata = {
  metadataBase: new URL(metaData.baseUrl),
  title: {
    default: metaData.seoTitle,
    template: "%s | Prince Kukreja",
  },
  description: metaData.description,
  keywords: metaData.keywords,
  openGraph: {
    images: ogImageUrl,
    title: metaData.seoTitle,
    description: metaData.description,
    url: metaData.baseUrl,
    siteName: metaData.title,
    locale: "en_US",
    type: "website",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  twitter: {
    title: metaData.seoTitle,
    description: metaData.description,
    card: "summary_large_image",
    images: [ogImageUrl],
  },

};

const cx = (...classes) => classes.filter(Boolean).join(" ");

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    // next-themes sets the theme class on <html> before React loads, so React is told to expect the difference.
    <html lang="en" suppressHydrationWarning className={cx(GeistSans.variable, GeistMono.variable, spaceGrotesk.variable, pixelify.variable)}>
      <head>
        <link
          rel="alternate"
          type="application/rss+xml"
          href="/rss.xml"
          title="RSS Feed"
        />
        <link
          rel="alternate"
          type="application/atom+xml"
          href="/atom.xml"
          title="Atom Feed"
        />
        <link
          rel="alternate"
          type="application/feed+json"
          href="/feed.json"
          title="JSON Feed"
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Person",
              name: "Prince Kukreja",
              jobTitle: "Design Engineer",
              description: metaData.description,
              url: metaData.baseUrl,
              knowsAbout: [
                "Design engineering",
                "Frontend development",
                "Design systems",
                "UX research",
                "Prototyping",
                "Accessibility",
                "React",
                "Next.js",
                "TypeScript",
              ],
              image: `${metaData.baseUrl}/profile.png`,
              address: {
                "@type": "PostalAddress",
                addressLocality: "London",
                addressCountry: "GB",
              },
              sameAs: [
                socialLinks.linkedin,
                socialLinks.github,
                socialLinks.dribbble,
              ],
            }),
          }}
        />
      </head>
      <body className="antialiased flex flex-col items-center justify-center mx-auto mt-2 mb-20 lg:mb-40">
        <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:top-0 focus:left-0 focus:p-4 focus:bg-white focus:text-black focus:z-50 dark:focus:bg-black dark:focus:text-white">
          Skip to content
        </a>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <main id="main-content" className="flex-auto min-w-0 mt-2 md:mt-6 flex flex-col px-6 sm:px-4 md:px-0 max-w-[640px] w-full">
            <NavHistory />
            <Navbar />
            {children}
            <Footer />
            <Analytics />
            <SpeedInsights />
            <PostHog />
          </main>
        </ThemeProvider>
      </body>
    </html>
  );
}
