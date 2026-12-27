"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bookmark, Search } from "lucide-react";
import { AccountMenu } from "@/components/shell/account-menu";
import { MobileMenu } from "@/components/shell/mobile-menu";
import { useSearch } from "@/components/shell/search";
import { Logo } from "@/components/site/logo";
import { sectionHref, type NavSection } from "@/lib/nav-types";
import { cn } from "@/lib/utils";

/** The only bar on the page: the logo, the sections, search and the account. */
export function TopBar({ nav, section }: { nav: NavSection[]; section?: NavSection }) {
  const pathname = usePathname();
  const { openSearch } = useSearch();

  return (
    <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 w-full max-w-[100rem] items-center gap-3 px-4 sm:px-8 lg:px-6">
        <Logo />
        <nav aria-label="Main" className="ml-2 hidden items-center whitespace-nowrap lg:flex xl:ml-5">
          {nav.map((s) => (
            <Link
              key={s.id}
              href={sectionHref(s)}
              aria-current={section?.id === s.id ? "page" : undefined}
              className={cn("rounded-md px-2.5 py-1.5 text-sm transition-colors xl:px-3", section?.id === s.id ? "font-medium text-foreground" : "text-muted-foreground hover:text-foreground")}
            >
              {s.title}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={openSearch}
            className="mr-1.5 hidden h-9 w-52 items-center gap-2 rounded-lg border bg-card px-3 text-sm text-muted-foreground transition-colors hover:border-foreground/25 hover:text-foreground md:flex lg:w-32 xl:w-64"
          >
            <Search className="size-4" />
            <span className="flex-1 text-left">Search</span>
            <kbd className="font-sans text-xs">⌘K</kbd>
          </button>
          <button type="button" onClick={openSearch} aria-label="Search" className="grid size-10 place-items-center rounded-lg text-muted-foreground transition-colors hover:text-foreground md:hidden">
            <Search className="size-5" />
          </button>
          <Link
            href="/bookmarks"
            aria-label="Saved items"
            title="Saved items"
            aria-current={pathname === "/bookmarks" ? "page" : undefined}
            className="hidden size-9 place-items-center rounded-lg text-muted-foreground transition-colors hover:text-foreground aria-[current=page]:text-foreground lg:grid"
          >
            <Bookmark className={cn("size-[18px]", pathname === "/bookmarks" && "fill-current")} />
          </Link>
          <AccountMenu />
          <MobileMenu nav={nav} section={section} />
        </div>
      </div>
    </header>
  );
}
