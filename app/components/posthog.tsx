"use client";

import { Suspense, useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";

// posthog-js is the biggest script on every page (about 78 kB gzipped), and nothing on the page needs it
// to draw. So it is loaded after the page has finished and the browser is idle, not with the page.
//
// A pageview that happens before it has loaded is kept, with the time it happened, and sent once it is
// ready, so the count is the same. The one thing that changes: someone who leaves within a moment of the
// page finishing may go before PostHog has loaded, and is not counted.

const posthogKey = process.env.NEXT_PUBLIC_POSTHOG_KEY;
const posthogHost =
  process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://eu.i.posthog.com";

type PostHogClient = typeof import("posthog-js").default;
type Pageview = { url: string; at: Date };

let client: PostHogClient | null = null;
let scheduled = false;
const waiting: Pageview[] = [];

function send(posthog: PostHogClient, { url, at }: Pageview) {
  posthog.capture("$pageview", { $current_url: url }, { timestamp: at });
}

/** Run once the page has finished loading and the browser has nothing better to do (within 2 seconds). */
function whenIdle(run: () => void) {
  const idle = () => {
    if ("requestIdleCallback" in window) window.requestIdleCallback(run, { timeout: 2000 });
    else setTimeout(run, 200);
  };
  if (document.readyState === "complete") idle();
  else window.addEventListener("load", idle, { once: true });
}

function trackPageview(url: string) {
  if (!posthogKey) return;
  const view = { url, at: new Date() };
  if (client) return send(client, view);
  waiting.push(view);
  if (scheduled) return;
  scheduled = true;
  whenIdle(async () => {
    const { default: posthog } = await import("posthog-js");
    posthog.init(posthogKey, {
      api_host: posthogHost,
      defaults: "2026-05-30",
      // Pageviews are captured manually below so client-side route changes count
      capture_pageview: false,
    });
    client = posthog;
    for (const view of waiting.splice(0)) send(posthog, view);
  });
}

function PageView() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    if (!pathname) return;
    const search = searchParams.toString();
    trackPageview(window.origin + pathname + (search ? `?${search}` : ""));
  }, [pathname, searchParams]);

  return null;
}

export function PostHog() {
  return (
    <Suspense fallback={null}>
      <PageView />
    </Suspense>
  );
}
