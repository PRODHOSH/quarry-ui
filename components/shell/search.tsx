"use client";

import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { FileText, Search } from "lucide-react";
import { BrandLogo } from "@/components/design/brand-logo";
import { find } from "@/lib/find";
import type { NavItem, NavSection } from "@/lib/nav-types";
import { cn } from "@/lib/utils";

const SearchContext = createContext<{ openSearch: () => void }>({ openSearch: () => {} });
export const useSearch = () => useContext(SearchContext);

type Hit = NavItem & { kind: string; words: string };
/** Shown before anything is typed. */
const START = ["/components/night-watch-hero", "/components/hour-fan-hero", "/backgrounds/liquid-chrome", "/components/lantern-footer", "/templates/corvelle", "/design/linear", "/docs/installation", "/docs/mcp"];

/** One search for the whole site. Opens with the button in the top bar, with ⌘K or Ctrl K, or with a slash. */
export function SearchProvider({ nav, children }: { nav: NavSection[]; children: ReactNode }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [query, setQuery] = useState("");
  const [at, setAt] = useState(0);

  // The descriptions are only needed once somebody searches, so they are fetched then.
  const [more, setMore] = useState<Record<string, string>>({});
  const asked = useRef(false);
  const load = () => {
    if (asked.current) return;
    asked.current = true;
    fetch("/search.json").then((r) => (r.ok ? r.json() : Promise.reject())).then(setMore, () => { asked.current = false; });
  };

  const all = useMemo<Hit[]>(() => nav.flatMap((s) => s.groups.flatMap((g) => g.items.map((i) => ({ ...i, kind: s.id === "components" ? g.title : s.one, words: `${i.title} ${s.one} ${s.title} ${g.title}`.toLowerCase() })))), [nav]);
  const { hits, close } = useMemo(() => {
    const good = START.map((h) => all.find((i) => i.href === h)).filter((i): i is Hit => !!i);
    if (!query.trim()) return { hits: good, close: false };
    const found = find(all, (i) => ({ name: i.thumb, title: i.title, about: i.words, extra: more[i.href] ?? "", brand: !!i.brand }), query);
    return found.hits.length ? { hits: found.hits.slice(0, 24), close: found.close } : { hits: good, close: true };
  }, [all, query, more]);

  const openSearch = () => {
    if (dialog.current?.open) return;
    setQuery("");
    setAt(0);
    load();
    dialog.current?.showModal();
  };
  const go = (hit?: Hit) => {
    if (!hit) return;
    dialog.current?.close();
    router.push(hit.href);
  };

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement | null)?.closest?.("input, textarea, select, [contenteditable]");
      if ((e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        if (dialog.current?.open) return;
        setQuery("");
        setAt(0);
        load();
        dialog.current?.showModal();
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);

  useEffect(() => {
    list.current?.children[at]?.scrollIntoView({ block: "nearest" });
  }, [at]);

  return (
    <SearchContext.Provider value={{ openSearch }}>
      {children}
      <dialog
        ref={dialog}
        aria-label="Search"
        onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
        className="pop mx-auto mt-[12svh] w-[min(40rem,calc(100vw-2rem))] max-w-none overflow-hidden rounded-2xl border bg-popover p-0 text-popover-foreground shadow-2xl shadow-black/60"
      >
        <label className="flex items-center gap-3 border-b px-4">
          <Search className="size-4 shrink-0 text-muted-foreground" />
          <input
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setAt(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                e.preventDefault();
                setAt((v) => (hits.length ? (v + (e.key === "ArrowDown" ? 1 : hits.length - 1)) % hits.length : 0));
              } else if (e.key === "Enter") {
                e.preventDefault();
                go(hits[at]);
              }
            }}
            role="combobox"
            aria-expanded
            aria-controls="search-hits"
            aria-activedescendant={hits.length ? `hit-${at}` : undefined}
            aria-label="Search everything"
            placeholder="What are you looking for? Try restaurant, menu or how to install"
            className="h-14 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
          />
          <button type="button" onClick={() => dialog.current?.close()} className="shrink-0 rounded-md border px-2 py-1 text-xs text-muted-foreground transition-colors hover:text-foreground">Esc</button>
        </label>
        {!query.trim() && <p className="px-4 pt-3 text-xs text-muted-foreground">Good places to start</p>}
        {query.trim() && close && <p role="status" className="px-4 pt-3 text-sm text-muted-foreground">We do not have “{query.trim()}” yet. These come closest.</p>}
        <ul ref={list} id="search-hits" role="listbox" aria-label="Results" className="max-h-[min(26rem,60svh)] overflow-y-auto overscroll-contain p-2">
          {hits.map((h, i) => (
            <li
              key={h.href}
              id={`hit-${i}`}
              role="option"
              aria-selected={i === at}
              onPointerMove={() => setAt(i)}
              onClick={() => go(h)}
              className={cn("flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2 text-[0.9375rem]", i === at && "bg-accent")}
            >
              <span className="grid h-8 w-[3.2rem] shrink-0 place-items-center overflow-hidden rounded-md border bg-card text-muted-foreground">
                {h.thumb ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={`/thumbs/${h.thumb}.webp`} alt="" loading="lazy" className="size-full object-cover" />
                ) : h.brand ? (
                  <BrandLogo slug={h.brand} name={h.title} className="grayscale" />
                ) : (
                  <FileText className="size-4" />
                )}
              </span>
              <span className="flex-1 truncate font-medium">{h.title}</span>
              <span className="text-xs text-muted-foreground">{h.kind}</span>
            </li>
          ))}
        </ul>
      </dialog>
    </SearchContext.Provider>
  );
}
