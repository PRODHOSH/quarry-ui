"use client";

import { Bookmark, Search } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { AccountMenu } from "@/components/shell/account-menu";
import { MobileMenu } from "@/components/shell/mobile-menu";
import { useSearch } from "@/components/shell/search";
import { Logo } from "@/components/site/logo";
import { sectionOf } from "@/components/shell/sidebar";
import { sectionHref, type NavSection } from "@/lib/nav-types";
import { SOCIAL } from "@/lib/site";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { usePathname } from "next/navigation";

/** The six parts of the site on the left, search, saved things and the account on the right. Phones get the logo and the menu here. */
export function TopBar({ nav }: { nav: NavSection[] }) {
  const { openSearch } = useSearch(), { bookmarks } = useAuth(), pathname = usePathname(), here = sectionOf(nav, pathname);
  const icon = "relative hidden size-10 place-items-center rounded-xl text-muted-foreground transition-colors hover:bg-accent hover:text-foreground sm:grid";

  return (
    <header className="sticky top-0 z-40 bg-background">
      <div className="mx-auto flex h-14 w-full max-w-[110rem] lg:h-[4.25rem] items-center gap-2 px-4 sm:px-8 lg:px-7 2xl:px-10">
        <Logo className="lg:hidden" />
        <nav aria-label="Site" className="-ml-2 hidden items-center gap-0.5 lg:flex xl:-ml-3">
          {nav.map((s) => (
            <Link key={s.id} href={sectionHref(s)} aria-current={s === here ? "true" : undefined} className={cn("flex h-9 items-center whitespace-nowrap rounded-[0.625rem] px-2 text-sm transition-colors xl:px-3", s === here ? "bg-accent font-medium" : "text-muted-foreground hover:text-foreground")}>{s.title}</Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1">
          <button
            type="button"
            onClick={openSearch}
            className="hidden h-10 w-48 items-center gap-2.5 rounded-xl bg-card px-3.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground max-lg:md:flex xl:flex 2xl:w-64"
          >
            <Search aria-hidden className="size-4" />
            <span className="flex-1 text-left">Search</span>
            <kbd className="font-sans text-xs">⌘K</kbd>
          </button>
          <button type="button" onClick={openSearch} aria-label="Search" className="grid size-11 place-items-center rounded-xl text-muted-foreground transition-colors hover:text-foreground max-lg:md:hidden lg:size-10 xl:hidden">
            <Search className="size-5" />
          </button>
          <Link href="/bookmarks" aria-label={bookmarks.size ? `Saved, ${bookmarks.size}` : "Saved"} title="Saved" aria-current={pathname === "/bookmarks" ? "page" : undefined} className={cn(icon, "aria-[current]:bg-accent aria-[current]:text-foreground")}>
            <Bookmark className={cn("size-[1.125rem]", bookmarks.size > 0 && "fill-current")} />
          </Link>
          <a href={SOCIAL.github} target="_blank" rel="noreferrer" aria-label="GitHub" title="GitHub" className={cn(icon, "mr-1.5")}>
            <svg aria-hidden viewBox="0 0 24 24" className="size-[1.125rem] fill-current"><path d="M12 .5A11.5 11.5 0 0 0 .5 12c0 5.08 3.29 9.39 7.86 10.91.58.1.79-.25.79-.56v-2c-3.2.7-3.87-1.37-3.87-1.37-.52-1.33-1.28-1.68-1.28-1.68-1.04-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.35.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.04 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.58.23 2.75.11 3.04.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.38-5.25 5.67.41.36.78 1.06.78 2.13v3.16c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12 11.5 11.5 0 0 0 12 .5Z" /></svg>
          </a>
          <AccountMenu />
          <MobileMenu nav={nav} />
        </div>
      </div>
    </header>
  );
}
