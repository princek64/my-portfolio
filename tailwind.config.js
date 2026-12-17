/** @type {import('tailwindcss').Config} */
module.exports = {
  // hover: styles only apply on devices that can really hover. On a phone, a tap otherwise leaves the
  // element stuck in its hover look until you tap somewhere else.
  future: { hoverOnlyWhenSupported: true },
  darkMode: "class",
  content: ["./app/**/*.{js,ts,jsx,tsx,mdx}", "./public/**/*.svg"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-space)"],
        mono: ["var(--font-geist-mono)"],
        display: ["var(--font-space)"],
        pixel: ["var(--font-pixelify)", "var(--font-geist-mono)"],
      },
      typography: {
        quoteless: {
          css: {
            "blockquote p:first-of-type::before": { content: "none" },
            "blockquote p:first-of-type::after": { content: "none" },
          },
        },
      },
    },
  },
  plugins: [require("@tailwindcss/typography")],
};
