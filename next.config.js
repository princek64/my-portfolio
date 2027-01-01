/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Puts the page's CSS inside the HTML instead of a separate file. First visits on a slow phone paint
  // about 0.5s sooner, but every page's HTML grows (about 25 kB to 78 kB gzipped) and fast connections get a bit slower.
  experimental: { inlineCss: true },
  // The picture route reads its fonts and photo from disk, so they have to travel with it.
  outputFileTracingIncludes: {
    "/og": ["./app/og/*.woff", "./app/og/*.jpg", "./content/*.mdx"],
  },
  images: {
    // 75 is the default for the grid tiles. 90 is for the full-screen photo viewer (app/components/lightbox.tsx),
    // where a photo fills the screen and the extra detail shows.
    qualities: [75, 90],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.pexels.com",
      },
    ],
  },
  // Next 16 sends the tab icons with max-age=0, so a browser would ask again on every page. They
  // change at most once an hour (the December hat), so let browsers and the edge keep them for that long.
  // Keep this number equal to `revalidate` in the three icon files (tests/cache-settings.test.mjs).
  async headers() {
    return [
      {
        // No full script policy: saved pages need Next's inline scripts, so it would have to allow those anyway.
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: "base-uri 'self'; object-src 'none'; form-action 'self'; frame-ancestors 'self'" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      {
        source: "/:icon(icon|apple-icon|favicon.ico)",
        headers: [{ key: "Cache-Control", value: "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400" }],
      },
    ];
  },
  async redirects() {
    return [
      {
        source: '/lanyard',
        destination: '/lanyard-archive',
        permanent: true,
      },
      {
        source: '/projects',
        destination: '/work',
        permanent: true,
      },
      {
        source: '/projects/:slug',
        destination: '/work/:slug',
        permanent: true,
      },
      {
        source: '/design',
        destination: '/work',
        permanent: true,
      },
      {
        source: '/design/:slug',
        destination: '/work/:slug',
        permanent: true,
      },
      {
        source: '/work/:slug(andy-j-egan-co-purchasepointe|jc-electric-inc|andy-j-egan-company|healthopx|gt-independence|element-22|the-kalamazoo-promise|covidindia-org)',
        destination: '/work',
        permanent: false,
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: "/rss.xml",
        destination: "/feed/rss.xml",
      },
      {
        source: "/atom.xml",
        destination: "/feed/atom.xml",
      },
      {
        source: "/feed.json",
        destination: "/feed/feed.json",
      },
      {
        source: "/rss",
        destination: "/feed/rss.xml",
      },
      {
        source: "/feed",
        destination: "/feed/rss.xml",
      },
      {
        source: "/atom",
        destination: "/feed/atom.xml",
      },
      {
        source: "/json",
        destination: "/feed/feed.json",
      },
    ];
  },
};

module.exports = nextConfig;
