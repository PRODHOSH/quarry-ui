"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { NavSection } from "@/lib/nav-types";
import { cn } from "@/lib/utils";

/**
 * The links of one section. Big sections list their kinds and nothing else: pick one and the page answers with
 * everything of that kind. Small ones list their pages. Nothing here ever has to be unfolded.
 */
export function SectionLinks({ section, onPick }: { section: NavSection; onPick?: () => void }) {
  const pathname = usePathname();
  const total = section.groups.reduce((n, g) => n + g.items.length, 0);
  const row = (href: string, title: string, on: boolean, count?: number) => (
    <Link
      href={href}
      onClick={onPick}
      prefetch={count === undefined ? null : true}
      aria-current={pathname === href ? "page" : on ? "true" : undefined}
      className={cn("flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors max-lg:py-2.5 max-lg:text-base", on ? "bg-accent font-medium text-foreground" : "text-muted-foreground hover:bg-accent/50 hover:text-foreground")}
    >
      <span className="min-w-0 flex-1 truncate">{title}</span>
      {count !== undefined && <span className="text-xs tabular-nums opacity-70">{count}</span>}
    </Link>
  );

  return (
    <ul className="space-y-0.5">
      {section.all && <li>{row(`/${section.id}`, section.all, pathname === `/${section.id}`, total)}</li>}
      {section.groups.map((g) =>
        g.href ? (
          <li key={g.href}>{row(g.href, g.title, pathname === g.href || g.items.some((i) => i.href === pathname), g.items.length)}</li>
        ) : (
          <li key={g.title || section.id} className={cn(g.title && "pt-5 first:pt-0")}>
            {g.title && <h2 className="px-3 pb-1.5 text-[0.8125rem] font-medium">{g.title}</h2>}
            <ul className="space-y-0.5">{g.items.map((i) => <li key={i.href}>{row(i.href, i.title, pathname === i.href)}</li>)}</ul>
          </li>
        )
      )}
    </ul>
  );
}

/** The one sidebar. It shows the section you are in and nothing else. */
export function SectionSidebar({ section }: { section: NavSection }) {
  const box = useRef<HTMLElement>(null);

  // Arriving from a link or the search, bring the current page into view inside the list.
  useEffect(() => {
    const el = box.current, on = el?.querySelector<HTMLElement>("[aria-current]");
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
