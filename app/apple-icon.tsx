import { iconResponse } from "./icon-art";

// Drawn once, saved, and drawn again at most once an hour. The December hat is decided by the
// date when it is drawn, so on 1 January the plain P is back within the hour. The number has to be
// a plain literal for Next, and the same in the three icon files (tests/cache-settings.test.mjs).
export const revalidate = 3600;
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  // iOS rounds the corners itself, so the tile is square. The art is drawn at 10px per cell.
  return iconResponse(180, { pad: 10, tile: true });
}
