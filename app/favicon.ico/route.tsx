import { tabIconPng } from "../icon-art";

// Older browsers and crawlers ask for /favicon.ico directly.
// Drawn once, when the site is built.
export const dynamic = "force-static";

export function GET() {
  return tabIconPng();
}
