"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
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
      {groups.map((g, i) => (
        <div key={g.title || i} className={cn(g.title ? "mt-6 first:mt-0" : "mt-1")}>
          {g.title && <h2 className="mb-1.5 px-3 text-[0.8125rem] font-medium">{g.title}</h2>}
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
        </div>
      ))}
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
