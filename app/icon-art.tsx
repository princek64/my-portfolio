import { ImageResponse } from "next/og";
import { LOGO_P } from "./components/logo-shapes";

// The tab icon: the P from the logo on a dark tile. The tile is 64 by 64 and the P is drawn at
// twice its size, so in a 16px or 32px tab every straight edge lands on a whole pixel.
// It is the same all year. The Santa hat stays in the navbar: at this size it only blurs the P.
export function iconResponse(px: number, { pad = 0, round = 0, tile = false } = {}) {
  const art = px - pad * 2;
  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          width: px,
          height: px,
          padding: pad,
          background: "#121212",
          borderRadius: tile ? 0 : round * (px / 16),
        }}
      >
        <svg width={art} height={art} viewBox="0 0 64 64">
          <path transform="translate(16 12) scale(2)" d={LOGO_P} fill="#ffffff" />
        </svg>
      </div>
    ),
    { width: px, height: px },
  );
}
