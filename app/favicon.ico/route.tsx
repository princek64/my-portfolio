import { iconResponse } from "../icon-art";

// Older browsers and crawlers ask for /favicon.ico directly. Same icon.
// Drawn once, when the site is built.
export const dynamic = "force-static";

export function GET() {
  return iconResponse(32, { round: 3 });
}
