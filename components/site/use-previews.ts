"use client";

import { useSyncExternalStore } from "react";

const KEY = "quarry-previews", CHANGED = "quarry-previews";

const subscribe = (tell: () => void) => {
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  calm.addEventListener("change", tell);
  window.addEventListener(CHANGED, tell);
  window.addEventListener("storage", tell);
  return () => {
    calm.removeEventListener("change", tell);
    window.removeEventListener(CHANGED, tell);
    window.removeEventListener("storage", tell);
  };
};

/** Moving previews are on unless someone turned them off, asked for less motion or is saving data. */
const read = () => {
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(KEY);
  } catch {}
  if (saved) return saved === "on";
  const net = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return !matchMedia("(prefers-reduced-motion: reduce)").matches && !net?.saveData;
};

export const usePreviews = () => useSyncExternalStore(subscribe, read, () => false);

export function setPreviews(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {}
  window.dispatchEvent(new Event(CHANGED));
}
