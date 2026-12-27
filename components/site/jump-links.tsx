"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/** Links to the groups of a long page. They stay in reach while you scroll and mark where you are. */
export function JumpLinks({ groups, label }: { groups: { id: string; title: string }[]; label: string }) {
  const [here, setHere] = useState("");
  const row = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const heads = groups.map((g) => document.getElementById(g.id)).filter((el): el is HTMLElement => !!el);
    let raf = 0;
    const read = () => {
      raf = 0;
      const passed = heads.filter((el) => el.getBoundingClientRect().top < 190);
      setHere(passed.at(-1)?.id ?? "");
    };
    const queue = () => void (raf ||= requestAnimationFrame(read));
    queue();
    window.addEventListener("scroll", queue, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", queue);
    };
  }, [groups]);

  useEffect(() => {
    const ul = row.current, on = ul?.querySelector<HTMLElement>('[aria-current="true"]');
    if (ul && on) ul.scrollTo({ left: on.offsetLeft - ul.clientWidth / 2 + on.clientWidth / 2, behavior: "instant" });
  }, [here]);

  return (
    <nav aria-label={label} className="sticky top-[57px] z-30 -mx-4 mt-8 border-b bg-background sm:-mx-8 lg:mx-0">
      <ul ref={row} className="relative flex gap-1 overflow-x-auto px-4 py-2.5 scrollbar-none sm:px-8 lg:px-0">
        {groups.map((g) => (
          <li key={g.id} className="shrink-0">
            <a href={`#${g.id}`} aria-current={here === g.id ? "true" : undefined} className={cn("block rounded-md px-2.5 py-1.5 text-sm transition-colors", here === g.id ? "bg-accent font-medium text-foreground" : "text-muted-foreground hover:text-foreground")}>
              {g.title}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
