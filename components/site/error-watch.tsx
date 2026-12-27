"use client";

import { useEffect } from "react";
import { reloadIfOutdated, report } from "@/lib/report";

/** Catches what no error page sees, such as a failing click. Errors from browser extensions are left out. */
export function ErrorWatch() {
  useEffect(() => {
    const ours = (text?: string) => !!text && text.includes(location.origin) && !text.includes("-extension://");
    const failed = (e: ErrorEvent) => {
      if (ours(e.filename) && !reloadIfOutdated(e.error)) report(e.error ?? e.message, "window");
    };
    const rejected = (e: PromiseRejectionEvent) => {
      if (reloadIfOutdated(e.reason)) return;
      if (e.reason instanceof Error && ours(e.reason.stack)) report(e.reason, "window");
    };
    addEventListener("error", failed);
    addEventListener("unhandledrejection", rejected);
    return () => {
      removeEventListener("error", failed);
      removeEventListener("unhandledrejection", rejected);
    };
  }, []);
  return null;
}
