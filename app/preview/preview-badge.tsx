"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft } from "lucide-react";

/** Full screen films use every edge of the window, so the link shrinks to a small tab there. */
const FILMS = ["corvelle", "tizzone", "mintwell", "ondee", "aperta", "field-day", "tickle"];

const subscribe = () => () => {};

/** The link back to the site. It hides itself when the preview is shown inside a frame on the site. */
export function PreviewBadge() {
  const framed = useSyncExternalStore(subscribe, () => window.self !== window.top, () => true);
  const pathname = usePathname();
  if (framed) return null;
  if (FILMS.some((name) => pathname.startsWith(`/preview/${name}`))) {
    return (
      <Link href="/templates" aria-label="Back to Quarry" title="Back to Quarry" className="fixed left-0 top-1/2 z-[80] grid h-11 w-7 -translate-y-1/2 place-items-center rounded-r-lg bg-black/55 text-white/85 transition-[width,background-color] duration-200 hover:w-10 hover:bg-black/80">
        <ArrowLeft className="size-4" />
      </Link>
    );
  }
  return (
    <Link href="/templates" className="fixed bottom-4 right-4 z-[80] inline-flex items-center gap-2 rounded-full border bg-background/90 px-3.5 py-2 text-xs text-foreground shadow-lg backdrop-blur transition-colors hover:bg-accent">
      <span className="size-1.5 rounded-full bg-primary" />
      Preview · Back to Quarry
    </Link>
  );
}
