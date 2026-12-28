"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, ArrowUpRight, ChevronRight, Lightbulb, Mail } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { NavIcon } from "@/components/shell/nav-icons";
import { IntentLink } from "@/components/site/intent-link";
import { Logo } from "@/components/site/logo";
import { sectionHref, type NavSection } from "@/lib/nav-types";
import { CONTACT_EMAIL, MAKER, SOCIAL } from "@/lib/site";
import { cn } from "@/lib/utils";

const ROW = "flex min-h-9 w-full items-center gap-2.5 rounded-[0.625rem] px-3 text-left text-[0.9375rem] transition-colors max-lg:min-h-12 max-lg:text-base";
const HERE = "bg-foreground font-medium text-background", AWAY = "text-foreground/85 hover:bg-accent hover:text-foreground";

/** One line of the list. With `into` it leads to a list of its own, which the arrow says. */
function Row({ href, title, count, fresh, into, on, icon, onClick }: { href: string; title: string; count?: number; fresh?: boolean; into?: boolean; on: boolean; icon?: boolean; onClick?: (e: React.MouseEvent) => void }) {
  return (
    <li>
      <IntentLink href={href} onClick={onClick} aria-current={on ? "page" : undefined} className={cn("group/row", ROW, on ? HERE : AWAY)}>
        {icon && <NavIcon href={href} className="size-4 shrink-0 opacity-75" />}
        <span className="min-w-0 flex-1 truncate">{title}</span>
        {fresh && <span className={cn("rounded-md px-1.5 text-xs leading-5", on ? "bg-background/15" : "bg-accent text-muted-foreground")}>New</span>}
        {count !== undefined && <span className={cn("text-xs tabular-nums", on ? "opacity-70" : "text-muted-foreground")}>{count}</span>}
        {into && <ChevronRight aria-hidden className={cn("-mr-1 size-4 transition-transform duration-150 group-hover/row:translate-x-0.5", on ? "opacity-70" : "text-muted-foreground")} />}
      </IntentLink>
    </li>
  );
}

function Back({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="group/back mb-2 flex min-h-9 w-full items-center gap-2.5 rounded-[0.625rem] px-3 text-left text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground max-lg:min-h-12 max-lg:text-base">
      <ArrowLeft aria-hidden className="size-4 shrink-0 transition-transform duration-150 group-hover/back:-translate-x-0.5" /> {children}
    </button>
  );
}

/** The part of the site a page belongs to. */
export const sectionOf = (nav: NavSection[], pathname: string) => nav.find((s) => pathname === `/${s.id}` || pathname.startsWith(`/${s.id}/`));

type Place = { section?: string; kind?: string };

/**
 * One list at a time, three steps deep: the parts of the site, the kinds in one part, the pieces of one kind. Choosing
 * something replaces the list, and the row at the top goes back one step. The page and
 * the list move together, except for the last step back to the menu, which leaves the page alone. With `browse`, as in the phone menu, the
 * first two steps move the list too and only the last one opens a page.
 */
export function SidebarNav({ nav, onPick, listRef, browse }: { nav: NavSection[]; onPick?: () => void; listRef?: React.Ref<HTMLDivElement>; browse?: boolean }) {
  const pathname = usePathname(), router = useRouter(), { bookmarks } = useAuth();
  const on = sectionOf(nav, pathname), onKind = on?.groups.find((g) => g.href && (g.href === pathname || g.items.some((i) => i.href === pathname)));
  const [moved, setMoved] = useState<{ from: string; place: Place; back: boolean }>();
  const place: Place = moved?.from === pathname ? moved.place : { section: on?.id, kind: onKind?.href };
  const go = (next: Place, back = false) => setMoved({ from: pathname, place: next, back });

  const section = nav.find((s) => s.id === place.section), kind = section?.groups.find((g) => g.href && g.href === place.kind);
  /** Opens a deeper list. On a wide screen the page opens with it. */
  const into = (next: Place) => (e: React.MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    if (browse) e.preventDefault();
    go(next);
  };
  const size = (s: NavSection) => s.groups.reduce((n, g) => n + g.items.length, 0);

  return (
    <div ref={listRef} className="relative min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain px-2 pb-10 pt-2 scrollbar-none [mask-image:linear-gradient(to_bottom,transparent,#000_0.5rem,#000_calc(100%-2.5rem),transparent)]">
      <div key={`${place.section} ${place.kind}`} className={moved?.from === pathname && moved.back ? "list-back" : "list-in"}>
        {!section ? (
          <ul className="space-y-px">
            <Row href="/" title="Home" icon on={pathname === "/"} onClick={onPick} />
            {nav.map((s) => <Row key={s.id} href={sectionHref(s)} title={s.title} icon into count={s.all ? size(s) : undefined} on={false} onClick={into({ section: s.id })} />)}
            <Row href="/bookmarks" title="Saved" icon count={bookmarks.size || undefined} on={pathname === "/bookmarks"} onClick={onPick} />
          </ul>
        ) : kind ? (
          <>
            <Back onClick={() => { go({ section: section.id }, true); if (!browse) router.push(sectionHref(section)); }}>{section.all ?? section.title}</Back>
            <ul className="space-y-px">
              <Row href={kind.href!} title={`All ${kind.title.replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase())}`} icon={section.id !== "design"} count={kind.items.length} on={pathname === kind.href} onClick={onPick} />
              {kind.items.map((i) => <Row key={i.href} href={i.href} title={i.title} fresh={i.fresh} on={pathname === i.href} onClick={onPick} />)}
            </ul>
          </>
        ) : (
          <>
            <Back onClick={() => go({}, true)}>Menu</Back>
            {section.all && <ul className="mb-px"><Row href={sectionHref(section)} title={section.all} icon={section.id !== "design"} count={size(section)} on={pathname === sectionHref(section)} onClick={onPick} /></ul>}
            {section.groups.some((g) => g.href) ? (
              <ul className="space-y-px">
                {section.groups.map((g) => <Row key={g.href} href={g.href!} title={g.title} icon={section.id !== "design"} into count={g.items.length} on={false} onClick={into({ section: section.id, kind: g.href })} />)}
              </ul>
            ) : (
              section.groups.map((g) => (
                <section key={g.title} className={cn(g.title && "mt-5 first:mt-0")}>
                  {g.title && <h2 className="flex min-h-8 items-center px-3 text-sm text-muted-foreground">{g.title}</h2>}
                  <ul className="space-y-px">{g.items.map((i) => <Row key={i.href} href={i.href} title={i.title} on={pathname === i.href} onClick={onPick} />)}</ul>
                </section>
              ))
            )}
          </>
        )}
      </div>
    </div>
  );
}

/** Always at the bottom, whichever list is open: how to ask for something, and who made this. */
export function SidebarFoot() {
  const row = cn(ROW, "text-sm text-muted-foreground hover:bg-accent hover:text-foreground");
  return (
    <div className="shrink-0 border-t p-2">
      <a href={`${SOCIAL.github}/issues/new/choose`} target="_blank" rel="noreferrer" className={row}><Lightbulb aria-hidden strokeWidth={1.6} className="size-4 shrink-0" /> Request a component</a>
      <a href={`mailto:${CONTACT_EMAIL}`} className={row}><Mail aria-hidden strokeWidth={1.6} className="size-4 shrink-0" /> Contact the developer</a>
      <a href={MAKER.url} target="_blank" rel="noreferrer" className={cn("group/maker", row)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/maker.webp" alt="" width={24} height={24} loading="lazy" className="-mx-1 size-6 shrink-0 rounded-full object-cover" />
        <span className="flex-1">Made by <span className="font-medium text-foreground">{MAKER.name}</span></span>
        <ArrowUpRight aria-hidden className="size-4 shrink-0 opacity-60 transition-opacity group-hover/maker:opacity-100" />
      </a>
    </div>
  );
}

/** The sidebar on wide screens: one quiet panel. */
export function Sidebar({ nav }: { nav: NavSection[] }) {
  const list = useRef<HTMLDivElement>(null), pathname = usePathname();

  // Arriving from a link or the search, bring the current row into view inside the list.
  useEffect(() => {
    const el = list.current, on = el?.querySelector<HTMLElement>("[aria-current=page]");
    if (!el) return;
    if (!on) return void el.scrollTo(0, 0);
    const top = on.getBoundingClientRect().top - el.getBoundingClientRect().top + el.scrollTop;
    if (top > el.scrollTop + el.clientHeight - 90 || top < el.scrollTop + 20) el.scrollTop = Math.max(0, top - el.clientHeight / 2);
  }, [pathname]);

  return (
    <aside className="sticky top-0 hidden h-svh p-3 pr-0 lg:block">
      <div className="flex h-full flex-col overflow-hidden rounded-[1.375rem] bg-card">
        <div className="flex h-14 shrink-0 items-center px-5"><Logo /></div>
        <nav aria-label="Library" className="flex min-h-0 flex-1 flex-col"><SidebarNav nav={nav} listRef={list} /></nav>
        <SidebarFoot />
      </div>
    </aside>
  );
}
