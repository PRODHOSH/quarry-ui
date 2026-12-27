"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { BrandLogo } from "@/components/design/brand-logo";
import type { NavSection } from "@/lib/nav-types";
import { cn } from "@/lib/utils";

/** The links of one section. Also used inside the phone menu. */
export function SectionLinks({ section, onPick }: { section: NavSection; onPick?: () => void }) {
  const pathname = usePathname();
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const total = section.groups.reduce((n, g) => n + g.items.length, 0);
  const groups = section.groups.map((g) => ({ ...g, items: g.items.filter((i) => !q || i.title.toLowerCase().includes(q)) })).filter((g) => g.items.length);
  const folds = total > 20 && section.groups.length > 1;
  const link = (active: boolean) =>
    cn("flex items-center gap-2.5 rounded-md px-3 py-1.5 text-sm transition-colors max-lg:py-2", active ? "bg-accent font-medium text-foreground" : "text-muted-foreground hover:text-foreground");

  return (
    <>
      {total > 20 && (
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter"
          aria-label={`Filter ${section.title.toLowerCase()}`}
          className="mb-4 h-9 w-full rounded-lg border bg-transparent px-3 text-base outline-none transition-colors placeholder:text-muted-foreground focus:border-foreground/40 lg:text-sm"
        />
      )}
      {section.all && !q && (
        <Link href={`/${section.id}`} onClick={onPick} aria-current={pathname === `/${section.id}` ? "page" : undefined} className={link(pathname === `/${section.id}`)}>
          <span className="flex-1">{section.all}</span>
          <span className="text-xs tabular-nums text-muted-foreground">{total}</span>
        </Link>
      )}
      {groups.map((g, i) => {
        const links = (
          <ul>
            {g.items.map((item) => (
              <li key={item.href}>
                <Link href={item.href} onClick={onPick} aria-current={pathname === item.href ? "page" : undefined} className={link(pathname === item.href)}>
                  {item.brand && <BrandLogo slug={item.brand} name={item.title} className="opacity-80 grayscale" />}
                  <span className="truncate">{item.title}</span>
                </Link>
              </li>
            ))}
          </ul>
        );
        if (!g.title) return <div key={i} className="mt-1">{links}</div>;
        if (!folds) return <div key={g.title} className="mt-6 first:mt-0"><h2 className="mb-1.5 px-3 text-[0.8125rem] font-medium">{g.title}</h2>{links}</div>;
        const here = g.items.some((item) => item.href === pathname);
        // Long lists fold. The group you are in is open, and so is every match while you filter.
        return (
          <details key={`${g.title}${here}${!!q}`} open={here || !!q} className="group/fold mt-0.5">
            <summary className="flex cursor-pointer list-none items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-colors hover:bg-accent/60 max-lg:py-2 [&::-webkit-details-marker]:hidden">
              <span className="flex-1">{g.title}</span>
              <span className="text-xs font-normal tabular-nums text-muted-foreground group-open/fold:hidden">{g.items.length}</span>
              <ChevronDown aria-hidden className="size-3.5 text-muted-foreground transition-transform group-open/fold:rotate-180" />
            </summary>
            <div className="mb-3 ml-3 mt-0.5 border-l pl-1">{links}</div>
          </details>
        );
      })}
      {groups.length === 0 && <p className="px-3 text-sm text-muted-foreground">Nothing matches “{query}”.</p>}
    </>
  );
}

/** The one sidebar. It shows the section you are in and nothing else. */
export function SectionSidebar({ section }: { section: NavSection }) {
  const box = useRef<HTMLElement>(null);

  // Arriving from a link or the search, bring the current page into view inside the list.
  useEffect(() => {
    const el = box.current, on = el?.querySelector<HTMLElement>('[aria-current="page"]');
    if (el && on && on.offsetTop > el.clientHeight - 80) el.scrollTop = on.offsetTop - el.clientHeight / 2;
  }, []);

  return (
    <aside className="sticky top-[57px] hidden h-[calc(100svh-57px)] w-60 shrink-0 lg:block">
      <nav ref={box} aria-label={section.title} className="relative h-full overflow-y-auto overscroll-contain px-3 pb-16 pt-6 scrollbar-none [mask-image:linear-gradient(to_bottom,#000_calc(100%-4rem),transparent)]">
        <SectionLinks section={section} />
      </nav>
    </aside>
  );
}
