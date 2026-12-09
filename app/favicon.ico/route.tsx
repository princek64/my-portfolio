import { iconResponse } from "../icon-art";

// Older browsers and crawlers ask for /favicon.ico directly. Same icon, same date rule.
export const dynamic = "force-dynamic";

export function GET() {
  return iconResponse(32, { round: 3 });
}
