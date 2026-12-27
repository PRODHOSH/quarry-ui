"use client";

import { useSyncExternalStore } from "react";
import { ANALYTICS_OFF as KEY } from "@/lib/site";

const read = () => {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
};
const watch = (f: () => void) => {
  addEventListener("storage", f);
  return () => removeEventListener("storage", f);
};

/** Turns Google Analytics and Microsoft Clarity off in this browser, and takes their cookies with them. */
export function AnalyticsSwitch() {
  const off = useSyncExternalStore(watch, read, () => false);
  const flip = () => {
    try {
      if (off) localStorage.removeItem(KEY);
      else {
        localStorage.setItem(KEY, "1");
        for (const c of document.cookie.split("; ")) {
          const name = c.split("=")[0];
          if (!/^_(ga|gid|gat|clck|clsk)/.test(name)) continue;
          for (const domain of ["", `; domain=${location.hostname}`, `; domain=.${location.hostname}`]) document.cookie = `${name}=; path=/; max-age=0${domain}`;
        }
      }
    } catch {
      return;
    }
    // What is already running only stops with a fresh page.
    location.reload();
  };
  return (
    <div className="flex flex-col items-start gap-4 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between">
      <p aria-live="polite">Analytics is <strong>{off ? "off" : "on"}</strong> in this browser.</p>
      <button type="button" onClick={flip} className="min-h-10 shrink-0 rounded-full border px-4 text-sm font-medium text-foreground transition-colors hover:bg-accent">{off ? "Turn it on" : "Turn it off"}</button>
    </div>
  );
}
