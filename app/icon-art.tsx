import { ImageResponse } from "next/og";
import { LOGO_P } from "./components/logo-shapes";

// The P from the logo, in three places. It is the same all year: the Santa hat stays in the
// navbar, because at tab size it only blurs the P.

// In the tab the P has no background. It is drawn at 1.5 times its size on a 32 by 32 square,
// so its straight edges land on whole pixels at 32px.
const TAB_PLACE = "translate(4 0) scale(1.5)";

/** The tab icon: black on a light system theme, white on a dark one. */
export function tabIcon() {
  return new Response(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><style>path{fill:#111}@media(prefers-color-scheme:dark){path{fill:#fff}}</style><path transform="${TAB_PLACE}" d="${LOGO_P}"/></svg>`,
    { headers: { "Content-Type": "image/svg+xml" } },
  );
}

/** A picture of the tab icon for anything that can't read SVG. It can't change color, so it stays black. */
export function tabIconPng() {
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: 32, height: 32 }}>
        <svg width={32} height={32} viewBox="0 0 32 32">
          <path transform={TAB_PLACE} d={LOGO_P} fill="#111111" />
        </svg>
      </div>
    ),
    { width: 32, height: 32 },
  );
}

/** The iPhone home screen icon. It keeps a dark tile, because iOS fills a see-through icon with black. */
export function homeScreenIcon() {
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: 180, height: 180, padding: 10, background: "#121212" }}>
        <svg width={160} height={160} viewBox="0 0 64 64">
          <path transform="translate(16 12) scale(2)" d={LOGO_P} fill="#ffffff" />
        </svg>
      </div>
    ),
    { width: 180, height: 180 },
  );
}
