"use client";

import { useSyncExternalStore } from "react";

const CHANGED = "quarry-query";
const subscribe = (tell: () => void) => {
  window.addEventListener(CHANGED, tell);
  window.addEventListener("popstate", tell);
  return () => {
    window.removeEventListener(CHANGED, tell);
    window.removeEventListener("popstate", tell);
  };
};

/** The filters of a page, kept in its address, so a filtered list can be shared and survives the back button. */
export function useQuery() {
  const query = new URLSearchParams(useSyncExternalStore(subscribe, () => window.location.search, () => ""));
  const set = (next: Record<string, string>) => {
    const q = new URLSearchParams(window.location.search);
    for (const [k, v] of Object.entries(next)) if (v) q.set(k, v); else q.delete(k);
    window.history.replaceState(window.history.state, "", `${window.location.pathname}${q.size ? `?${q}` : ""}`);
    window.dispatchEvent(new Event(CHANGED));
  };
  return [query, set] as const;
}
