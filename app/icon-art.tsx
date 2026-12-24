import { ImageResponse } from "next/og";
import { LOGO_MARK } from "./components/logo-shapes";

// The tab icon: the P from the logo on a dark tile. The tile is 64 by 64.
// In December the P wears a Santa hat. On 1 January the hat comes off by itself,
// because the icon is drawn when it is asked for, not saved as a file.

const HAT_RED = "#d8322f";

export function santaSeason(now = new Date()) {
  return now.getUTCMonth() === 11; // December, back to normal on 1 January
}

export function iconResponse(px: number, { pad = 0, round = 0, tile = false } = {}) {
  const hat = santaSeason();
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
          <g transform={hat ? "translate(18 24) scale(1.8)" : "translate(16 12) scale(2)"}>
            <path d={LOGO_MARK} fill="#ffffff" />
          </g>
          {hat && (
            <g transform="translate(28 23.5) rotate(-12) scale(0.64)">
              <path d="M-17 0 C-15 -16 -4 -26 13 -24 C10 -18 13 -8 19 0 Z" fill={HAT_RED} />
              <circle cx="14" cy="-24" r="5.2" fill="#ffffff" />
              <rect x="-20" y="-4" width="42" height="8" rx="4" fill="#ffffff" />
            </g>
          )}
        </svg>
      </div>
    ),
    { width: px, height: px },
  );
}
