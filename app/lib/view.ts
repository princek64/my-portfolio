import { useSyncExternalStore } from "react";

/**
 * Which side of the Design / Code switch the home page is showing.
 * The switch lives in the hero; Inspect reads it to decide how to read the page
 * (like a design tool in Design, like browser devtools in Code).
 */
export type View = "design" | "code";

const EVENT = "pp:view";

export function publishView(view: View) {
  document.documentElement.dataset.view = view;
  window.dispatchEvent(new Event(EVENT));
}

export function clearView() {
  delete document.documentElement.dataset.view;
  window.dispatchEvent(new Event(EVENT));
}

const current = (): View => (document.documentElement.dataset.view === "code" ? "code" : "design");

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  return () => window.removeEventListener(EVENT, cb);
}

export function useView(): View {
  return useSyncExternalStore(subscribe, current, () => "design");
}
