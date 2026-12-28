"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpDown, Pause, Play, Search, X } from "lucide-react";
import { ComponentCard } from "@/components/site/component-card";
import { setPreviews, usePreviews } from "@/components/site/use-previews";
import { useQuery } from "@/components/site/use-query";
import { find } from "@/lib/find";
import { Select } from "@/components/site/select";
import type { Entry } from "@/lib/rank";
import { cn } from "@/lib/utils";

const SORTS = { best: "Recommended", new: "Newest", az: "A to Z" } as const;
const CONTROL = "h-10 rounded-xl bg-card text-sm transition-colors hover:bg-accent";

/**
 * A wall of previews with one bar above it: what to show, a filter, the order and how many there are. Entries arrive in
 * the recommended order. With tabs, the wall mixes sections and the tabs pick one.
 */
export function Gallery({ entries, one, many, tabs, step, wide, lead }: { entries: Entry[]; /** What a single entry is called. */ one: string; many: string; tabs?: { id: string; title: string }[]; /** Show this many first, with a button for the rest. */ step?: number; /** Two across instead of three, for whole sites. */ wide?: boolean; /** Make the first two of the recommended order bigger. */ lead?: boolean }) {
  const [query, set] = useQuery();
    // Where the newest cards begin, so that only those glide in.
  const [from, setFrom] = useState(Infinity);
  const [changed, setChanged] = useState(false);
  const wall = useRef<HTMLUListElement>(null);
  const on = usePreviews();
  const words = query.get("q") ?? "", sort = (query.get("sort") ?? "best") as keyof typeof SORTS, tab = query.get("show") ?? "", bare = query.has("bare");

  // How many are open is in the address too, so coming back from an item finds the same wall.
  const shown = step ? Math.max(step, Number(query.get("more")) || 0) : Infinity;

  const wanted = words.trim();
  const pool = entries.filter((e) => (!tab || e.owner === tab) && (!bare || e.bare));
  const { hits, close } = find(pool, (e) => ({ name: e.name, title: e.title, about: `${e.kind} ${e.owner}`, extra: e.words }), wanted);
  // Nothing at all: show the best of what is here instead of an empty page.
  const found = hits.length ? [...hits] : pool.slice(0, 6), missed = !!wanted && (close || !hits.length);
  if (sort === "new") found.sort((a, b) => a.age - b.age);
  if (sort === "az") found.sort((a, b) => a.title.localeCompare(b.title));
  const list = found.slice(0, shown), some = entries.some((e) => e.bare) && entries.some((e) => !e.bare) && !tabs;
  const big = lead && sort === "best" && !wanted;
  const pick = (next: Record<string, string>) => { set({ ...next, more: "" }); setFrom(Infinity); setChanged(true); };
  const more = () => { setFrom(shown); set({ more: String(shown + (step ?? 0) * 2) }); };

  // The next Tab press carries on at the first new card, not at the button that moved away.
  useEffect(() => {
    if (from !== Infinity) wall.current?.children[from]?.querySelector("a")?.focus({ preventScroll: true });
  }, [from]);

  return (
    <div>
      <div className="z-30 -mx-1 flex flex-wrap items-center gap-2 bg-background px-1 py-3 lg:sticky lg:top-[4.25rem]">
        {tabs && (
          <div role="group" aria-label="Show" className="-mx-4 flex max-w-[100vw] gap-1 overflow-x-auto px-4 scrollbar-none sm:mx-0 sm:px-0">
            {[{ id: "", title: "All" }, ...tabs].map((t) => (
              <button key={t.id} type="button" aria-pressed={tab === t.id} onClick={() => pick({ show: t.id })} className={cn("h-10 shrink-0 rounded-lg px-3.5 text-sm transition-colors", tab === t.id ? "bg-accent font-medium" : "text-muted-foreground hover:text-foreground")}>{t.title}</button>
            ))}
          </div>
        )}
        <label className={cn(CONTROL, "flex min-w-0 flex-1 items-center gap-2 pl-3 pr-1.5 focus-within:ring-2 focus-within:ring-ring sm:max-w-64", tabs && "sm:ml-auto")}>
          <Search aria-hidden className="size-4 shrink-0 text-muted-foreground" />
          <input type="search" value={words} onChange={(e) => pick({ q: e.target.value })} aria-label={`Filter ${many}`} placeholder={`Filter ${many}`} className="h-full min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden" />
          {words && <button type="button" onClick={() => pick({ q: "" })} aria-label="Clear the filter" className="grid size-7 place-items-center rounded-md text-muted-foreground hover:text-foreground"><X className="size-3.5" /></button>}
        </label>
        {some && (
          <button type="button" aria-pressed={bare} onClick={() => pick({ bare: bare ? "" : "1" })} className={cn(CONTROL, "hidden px-3.5 sm:block", bare ? "bg-foreground font-medium text-background hover:bg-foreground" : "text-muted-foreground hover:text-foreground")}>No extra packages</button>
        )}
        <Select label="Order" value={sort} options={Object.entries(SORTS).map(([value, label]) => ({ value, label }))} onChange={(v) => pick({ sort: v === "best" ? "" : v })} icon={<ArrowUpDown aria-hidden className="size-4 text-muted-foreground" />} className={cn(CONTROL, "px-3", !tabs && "ml-auto")} />
        <button type="button" onClick={() => setPreviews(!on)} aria-label={on ? "Pause previews" : "Play previews"} title={on ? "Pause previews" : "Play previews"} className={cn(CONTROL, "grid w-10 shrink-0 place-items-center text-muted-foreground hover:text-foreground")}>
          {on ? <Pause className="size-3.5 fill-current" /> : <Play className="size-3.5 fill-current" />}
        </button>
      </div>

      <p aria-live="polite" className={cn("pb-4 text-sm text-muted-foreground", !wanted && !bare && "sr-only")}>
        {missed ? `We do not have “${wanted}” yet. ${found.length ? "These come closest." : ""}` : `${found.length} ${found.length === 1 ? one : many}`}
        {(wanted || bare) && <button type="button" onClick={() => pick({ q: "", bare: "" })} className="ml-3 text-foreground underline underline-offset-4">Clear</button>}
      </p>

      {list.length > 0 ? (
        <ul key={`${tab} ${sort} ${bare}`} ref={wall} className={cn(changed && "wall-in", "grid gap-x-5 gap-y-7 sm:grid-cols-2", big ? "xl:grid-cols-6" : wide ? "2xl:grid-cols-3" : "xl:grid-cols-3 min-[110rem]:grid-cols-4", one === "loader" && "grid-cols-2 max-sm:gap-x-3")}>
          {list.map((e, i) => (
            <li key={e.name} style={i >= from ? { animationDelay: `${Math.min(i - from, 8) * 45}ms` } : undefined} className={cn("min-w-0", i >= from && "card-in", big && i < 2 && "xl:col-span-3", big && i > 1 && "xl:col-span-2")}>
              <ComponentCard name={e.name} title={e.title} note={e.kind} fresh={e.fresh} stage={e.stage} theme={e.theme} base={`/${e.owner}`} priority={i < 3 && !tabs} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="grid place-items-center rounded-2xl bg-card py-24 text-center">
          <p className="text-lg font-medium">Nothing matches that yet</p>
          <button type="button" onClick={() => pick({ q: "", bare: "", show: "" })} className="mt-4 h-10 rounded-xl bg-accent px-5 text-sm font-medium transition-colors hover:bg-secondary">Show everything</button>
        </div>
      )}
      {found.length > list.length && (
        <button type="button" onClick={more} className="[overflow-anchor:none] mx-auto mt-10 block h-11 rounded-xl bg-card px-6 text-sm font-medium transition-colors hover:bg-accent">Show more, {found.length - list.length} to go</button>
      )}
    </div>
  );
}
