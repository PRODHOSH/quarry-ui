"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpDown, Pause, Play, Search, X } from "lucide-react";
import { ComponentCard } from "@/components/site/component-card";
import { setPreviews, usePreviews } from "@/components/site/use-previews";
import { useQuery } from "@/components/site/use-query";
import type { Entry } from "@/lib/rank";
import { cn } from "@/lib/utils";

const SORTS = { best: "Recommended", new: "Newest", az: "A to Z" } as const;
const CONTROL = "h-10 rounded-lg border bg-card text-sm transition-colors hover:border-foreground/25";

/**
 * A wall of previews with one bar above it: what to show, a filter, the order and how many there are. Entries arrive in
 * the recommended order. With tabs, the wall mixes sections and the tabs pick one.
 */
export function Gallery({ entries, one, many, tabs, step, wide, lead }: { entries: Entry[]; /** What a single entry is called. */ one: string; many: string; tabs?: { id: string; title: string }[]; /** Show this many first, with a button for the rest. */ step?: number; /** Two across instead of three, for whole sites. */ wide?: boolean; /** Make the first two of the recommended order bigger. */ lead?: boolean }) {
  const [query, set] = useQuery();
  const [shown, setShown] = useState(step ?? Infinity);
  // Where the newest cards begin, so that only those glide in.
  const [from, setFrom] = useState(Infinity);
  const [changed, setChanged] = useState(false);
  const wall = useRef<HTMLUListElement>(null);
  const on = usePreviews();
  const words = query.get("q") ?? "", sort = (query.get("sort") ?? "best") as keyof typeof SORTS, tab = query.get("show") ?? "", bare = query.has("bare");

  const wanted = words.toLowerCase().split(/\s+/).filter(Boolean);
  const found = entries.filter((e) => (!tab || e.owner === tab) && (!bare || e.bare) && wanted.every((w) => e.words.includes(w)));
  if (sort === "new") found.sort((a, b) => a.age - b.age);
  if (sort === "az") found.sort((a, b) => a.title.localeCompare(b.title));
  const list = found.slice(0, shown), some = entries.some((e) => e.bare) && entries.some((e) => !e.bare) && !tabs;
  const big = lead && sort === "best" && !wanted.length;
  const pick = (next: Record<string, string>) => { set(next); setShown(step ?? Infinity); setFrom(Infinity); setChanged(true); };
  const more = () => { setFrom(shown); setShown(shown + (step ?? 0) * 2); };

  // The next Tab press carries on at the first new card, not at the button that moved away.
  useEffect(() => {
    if (from !== Infinity) wall.current?.children[from]?.querySelector("a")?.focus({ preventScroll: true });
  }, [from]);

  return (
    <div>
      <div className="z-30 -mx-1 flex flex-wrap items-center gap-2 bg-background px-1 py-3 lg:sticky lg:top-[57px]">
        {tabs && (
          <div role="group" aria-label="Show" className="-mx-4 flex max-w-[100vw] gap-1 overflow-x-auto px-4 scrollbar-none sm:mx-0 sm:px-0">
            {[{ id: "", title: "All" }, ...tabs].map((t) => (
              <button key={t.id} type="button" aria-pressed={tab === t.id} onClick={() => pick({ show: t.id })} className={cn("h-10 shrink-0 rounded-lg px-3.5 text-sm transition-colors", tab === t.id ? "bg-accent font-medium" : "text-muted-foreground hover:text-foreground")}>{t.title}</button>
            ))}
          </div>
        )}
        <label className={cn(CONTROL, "flex min-w-0 flex-1 items-center gap-2 pl-3 pr-1.5 focus-within:border-foreground/40 sm:max-w-64", tabs && "sm:ml-auto")}>
          <Search aria-hidden className="size-4 shrink-0 text-muted-foreground" />
          <input type="search" value={words} onChange={(e) => pick({ q: e.target.value })} aria-label={`Filter ${many}`} placeholder="Filter" className="h-full min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden" />
          {words && <button type="button" onClick={() => pick({ q: "" })} aria-label="Clear the filter" className="grid size-7 place-items-center rounded-md text-muted-foreground hover:text-foreground"><X className="size-3.5" /></button>}
        </label>
        {some && (
          <button type="button" aria-pressed={bare} onClick={() => pick({ bare: bare ? "" : "1" })} className={cn(CONTROL, "hidden px-3.5 sm:block", bare ? "border-foreground font-medium" : "text-muted-foreground hover:text-foreground")}>No extra packages</button>
        )}
        <label className={cn(CONTROL, "relative flex items-center gap-2 pl-3 focus-within:border-foreground/40", !tabs && "ml-auto")}>
          <ArrowUpDown aria-hidden className="size-4 text-muted-foreground" />
          <select value={sort} onChange={(e) => pick({ sort: e.target.value === "best" ? "" : e.target.value })} aria-label="Order" className="h-full cursor-pointer appearance-none rounded-lg bg-transparent pr-3.5 outline-none">
            {Object.entries(SORTS).map(([id, title]) => <option key={id} value={id} className="bg-popover text-popover-foreground">{title}</option>)}
          </select>
        </label>
        <button type="button" onClick={() => setPreviews(!on)} aria-label={on ? "Pause previews" : "Play previews"} title={on ? "Pause previews" : "Play previews"} className={cn(CONTROL, "grid w-10 shrink-0 place-items-center text-muted-foreground hover:text-foreground")}>
          {on ? <Pause className="size-3.5 fill-current" /> : <Play className="size-3.5 fill-current" />}
        </button>
      </div>

      <p aria-live="polite" className={cn("pb-4 text-sm text-muted-foreground", !wanted.length && !bare && "sr-only")}>
        {found.length} {found.length === 1 ? one : many}
        {(wanted.length > 0 || bare) && <button type="button" onClick={() => pick({ q: "", bare: "" })} className="ml-3 text-foreground underline underline-offset-4">Clear</button>}
      </p>

      {list.length > 0 ? (
        <ul key={`${tab} ${sort} ${bare}`} ref={wall} className={cn(changed && "wall-in", "grid gap-x-5 gap-y-7 sm:grid-cols-2", big ? "xl:grid-cols-6" : wide ? "2xl:grid-cols-3" : "xl:grid-cols-3 min-[110rem]:grid-cols-4", one === "loader" && "grid-cols-2 gap-x-3")}>
          {list.map((e, i) => (
            <li key={e.name} style={i >= from ? { animationDelay: `${Math.min(i - from, 8) * 45}ms` } : undefined} className={cn("min-w-0", i >= from && "card-in", big && i < 2 && "xl:col-span-3", big && i > 1 && "xl:col-span-2")}>
              <ComponentCard name={e.name} title={e.title} note={e.kind} fresh={e.fresh} stage={e.stage} theme={e.theme} base={`/${e.owner}`} priority={i < 3 && !tabs} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="grid place-items-center rounded-2xl border py-24 text-center">
          <p className="text-lg font-medium">Nothing matches that yet</p>
          <button type="button" onClick={() => pick({ q: "", bare: "", show: "" })} className="mt-4 h-10 rounded-full border px-5 text-sm font-medium transition-colors hover:bg-muted">Show everything</button>
        </div>
      )}
      {found.length > list.length && (
        <button type="button" onClick={more} className="[overflow-anchor:none] mx-auto mt-10 block h-11 rounded-full border px-6 text-sm font-medium transition-colors hover:bg-muted">Show more, {found.length - list.length} to go</button>
      )}
    </div>
  );
}
