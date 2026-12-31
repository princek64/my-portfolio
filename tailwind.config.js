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
      // These read the tokens the pot in the Playground sets (app/lib/clay-wheel.ts). Until someone shapes
      // it, the corners are Tailwind's own sizes and the easing is Tailwind's own curve.
      borderRadius: {
        DEFAULT: "calc(var(--corner) * 0.2)", // 4px
        md: "calc(var(--corner) * 0.3)", // 6px
        lg: "calc(var(--corner) * 0.4)", // 8px
        xl: "calc(var(--corner) * 0.6)", // 12px
        "2xl": "calc(var(--corner) * 0.8)", // 16px
        card: "var(--corner)", // 20px
      },
      transitionTimingFunction: { DEFAULT: "var(--ease, cubic-bezier(0.4, 0, 0.2, 1))" },
      colors: { accent: "var(--accent)", "on-accent": "var(--on-accent)", link: "var(--link)" },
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
