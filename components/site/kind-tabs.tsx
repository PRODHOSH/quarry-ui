"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

/** The kinds of a section as a row you can swipe, for screens without the sidebar. */
export function KindTabs({ base, all, kinds, here }: { base: string; all: string; kinds: { id: string; title: string }[]; here?: string }) {
  const row = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const ul = row.current, on = ul?.querySelector<HTMLElement>("[aria-current]");
    if (ul && on) ul.scrollTo({ left: on.offsetLeft - ul.clientWidth / 2 + on.clientWidth / 2, behavior: "instant" });
  }, [here]);

  return (
    <nav aria-label="Kinds" className="sticky top-14 z-30 -mx-4 mt-4 bg-background sm:-mx-8 lg:hidden">
      <ul ref={row} className="relative flex gap-1.5 overflow-x-auto px-4 py-2.5 scrollbar-none sm:px-8">
        {[{ id: "", title: all }, ...kinds].map((k) => {
          const on = (here ?? "") === k.id;
          return (
            <li key={k.id} className="shrink-0">
              <Link href={k.id ? `${base}/${k.id}` : base} scroll={false} aria-current={on ? "page" : undefined} className={cn("block rounded-xl px-3.5 py-2.5 text-sm transition-colors", on ? "bg-foreground font-medium text-background" : "bg-card text-muted-foreground hover:bg-accent hover:text-foreground")}>
                {k.title}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
