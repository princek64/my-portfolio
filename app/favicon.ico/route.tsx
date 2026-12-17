import { iconResponse } from "../icon-art";

// Older browsers and crawlers ask for /favicon.ico directly. Same icon, same date rule.
// Drawn once, saved, and drawn again at most once an hour. The December hat is decided by the
// date when it is drawn, so on 1 January the plain P is back within the hour. The number has to be
// a plain literal for Next, and the same in the three icon files (tests/cache-settings.test.mjs).
export const revalidate = 3600;

export function GET() {
  return iconResponse(32, { round: 3 });
}
