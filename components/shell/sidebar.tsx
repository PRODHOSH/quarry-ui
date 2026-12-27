"use client";

import { useEffect, useRef, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { NavIcon } from "@/components/shell/nav-icons";
import { Logo } from "@/components/site/logo";
import type { NavSection } from "@/lib/nav-types";
import { cn } from "@/lib/utils";

function Row({ href, title, on, count, onPick, children }: { href: string; title: string; on: boolean; count?: number; onPick?: () => void; children?: ReactNode }) {
  const pathname = usePathname();
  return (
    <Link
      href={href}
      onClick={onPick}
      aria-current={pathname === href ? "page" : on ? "true" : undefined}
      className={cn("group/row flex h-8 items-center gap-2.5 rounded-lg px-2.5 text-sm transition-colors max-lg:h-11 max-lg:text-base", on ? "bg-accent font-medium text-foreground" : "text-muted-foreground hover:bg-accent/60 hover:text-foreground")}
    >
      {children}
      <span className="min-w-0 flex-1 truncate">{title}</span>
      {count !== undefined && <span className="text-xs font-normal tabular-nums text-muted-foreground">{count}</span>}
    </Link>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-6">
      <h2 className="px-2.5 pb-1.5 text-[0.8125rem] font-medium">{title}</h2>
      <ul className="space-y-px">{children}</ul>
    </section>
  );
}

const ICON = "size-4 shrink-0 max-lg:size-[1.125rem]";

/**
 * Everything the library has, always in the same place. The docs and the design systems are long lists of their own, so
 * inside them the sidebar shows that list, with one row that leads back.
 */
export function SidebarNav({ nav, onPick }: { nav: NavSection[]; onPick?: () => void }) {
  const pathname = usePathname();
  const { bookmarks } = useAuth();
  const section = (id: NavSection["id"]) => nav.find((s) => s.id === id)!;
  const inside = nav.find((s) => (s.id === "docs" || s.id === "design") && pathname.startsWith(`/${s.id}`));
  const size = (s: NavSection) => s.groups.reduce((n, g) => n + g.items.length, 0);

  if (inside)
    return (
      <>
        <ul><li><Row href="/" title="Back to the library" on={false} onPick={onPick}><ArrowLeft aria-hidden strokeWidth={1.6} className={ICON} /></Row></li></ul>
        {inside.id === "design" ? (
          <Group title={inside.title}>
            <li><Row href="/design" title="All" on={pathname === "/design"} count={size(inside)} onPick={onPick} /></li>
            {inside.groups.map((g) => <li key={g.href}><Row href={g.href!} title={g.title} on={pathname === g.href || g.items.some((i) => i.href === pathname)} count={g.items.length} onPick={onPick} /></li>)}
          </Group>
        ) : (
          inside.groups.map((g) => (
            <Group key={g.title} title={g.title}>
              {g.items.map((i) => <li key={i.href}><Row href={i.href} title={i.title} on={pathname === i.href} onPick={onPick} /></li>)}
            </Group>
          ))
        )}
      </>
    );

  const kinds = (s: NavSection) => (
    <>
      <li><Row href={`/${s.id}`} title={s.all!} on={pathname === `/${s.id}`} count={size(s)} onPick={onPick}><NavIcon href={`/${s.id}`} className={ICON} /></Row></li>
      {s.groups.map((g) => (
        <li key={g.href}>
          <Row href={g.href!} title={g.title} on={pathname === g.href || g.items.some((i) => i.href === pathname)} count={g.items.length} onPick={onPick}><NavIcon href={g.href!} className={ICON} /></Row>
        </li>
      ))}
    </>
  );
  const loaders = section("loaders"), design = section("design");

  return (
    <>
      <ul className="space-y-px">
        <li><Row href="/" title="Home" on={pathname === "/"} onPick={onPick}><NavIcon href="/" className={ICON} /></Row></li>
        <li><Row href="/bookmarks" title="Saved" on={pathname === "/bookmarks"} count={bookmarks.size || undefined} onPick={onPick}><NavIcon href="/bookmarks" className={ICON} /></Row></li>
        <li><Row href="/docs/introduction" title="Docs" on={false} onPick={onPick}><NavIcon href="/docs/introduction" className={ICON} /></Row></li>
      </ul>
      <Group title="Templates">{kinds(section("templates"))}</Group>
      <Group title="Components">{kinds(section("components"))}</Group>
      <Group title="Backgrounds">{kinds(section("backgrounds"))}</Group>
      <Group title="More">
        <li><Row href="/loaders" title="Loaders" on={pathname.startsWith("/loaders")} count={size(loaders)} onPick={onPick}><NavIcon href="/loaders" className={ICON} /></Row></li>
        <li><Row href="/design" title="Design systems" on={false} count={size(design)} onPick={onPick}><NavIcon href="/design" className={ICON} /></Row></li>
      </Group>
    </>
  );
}

/** The sidebar on wide screens. */
export function Sidebar({ nav }: { nav: NavSection[] }) {
  const box = useRef<HTMLElement>(null), pathname = usePathname();

  // Arriving from a link or the search, bring the current row into view inside the list.
  useEffect(() => {
    const el = box.current, on = el?.querySelector<HTMLElement>("[aria-current]");
    if (!el || !on) return;
    const top = on.offsetTop, low = el.scrollTop + el.clientHeight - 90;
    if (top > low || top < el.scrollTop + 20) el.scrollTop = Math.max(0, top - el.clientHeight / 2);
  }, [pathname]);

  return (
    <aside className="sticky top-0 hidden h-svh flex-col border-r lg:flex">
      <div className="flex h-14 shrink-0 items-center px-5"><Logo /></div>
      <nav ref={box} aria-label="Library" className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-2.5 pb-16 pt-3 scrollbar-none [mask-image:linear-gradient(to_bottom,transparent,#000_0.75rem,#000_calc(100%-4rem),transparent)]">
        <SidebarNav nav={nav} />
      </nav>
    </aside>
  );
}
