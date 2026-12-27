"use client";

import { Search } from "lucide-react";
import { AccountMenu } from "@/components/shell/account-menu";
import { MobileMenu } from "@/components/shell/mobile-menu";
import { useSearch } from "@/components/shell/search";
import { AGENT_ICONS } from "@/components/site/agent-icons";
import { Logo } from "@/components/site/logo";
import type { NavSection } from "@/lib/nav-types";
import { SOCIAL } from "@/lib/site";
import Link from "next/link";

/** Search first, because it is the fastest way to anything. Phones also get the logo and the menu here. */
export function TopBar({ nav }: { nav: NavSection[] }) {
  const { openSearch } = useSearch();
  const quiet = "h-9 items-center gap-2 whitespace-nowrap rounded-lg px-3 text-sm text-muted-foreground transition-colors hover:bg-accent/60 hover:text-foreground";

  return (
    <header className="sticky top-0 z-40 border-b bg-background">
      <div className="mx-auto flex h-14 w-full max-w-[110rem] items-center gap-2 px-4 sm:px-8 lg:px-7 2xl:px-10">
        <Logo className="lg:hidden" />
        <button
          type="button"
          onClick={openSearch}
          className="hidden h-9 w-full max-w-md items-center gap-2.5 rounded-lg border bg-card px-3 text-sm text-muted-foreground transition-colors hover:border-foreground/25 hover:text-foreground md:max-lg:ml-6 md:flex"
        >
          <Search aria-hidden className="size-4" />
          <span className="flex-1 text-left">Search everything</span>
          <kbd className="font-sans text-xs">⌘K</kbd>
        </button>
        <div className="ml-auto flex items-center gap-1">
          <button type="button" onClick={openSearch} aria-label="Search" className="grid size-10 place-items-center rounded-lg text-muted-foreground transition-colors hover:text-foreground md:hidden">
            <Search className="size-5" />
          </button>
          <Link href="/docs/mcp" className={`${quiet} hidden xl:flex`}>{AGENT_ICONS["claude-code"]("size-4")} Use with AI</Link>
          <a href={SOCIAL.github} target="_blank" rel="noreferrer" className={`${quiet} mr-1.5 hidden sm:flex`}>
            <svg aria-hidden viewBox="0 0 24 24" className="size-4 fill-current"><path d="M12 .5A11.5 11.5 0 0 0 .5 12c0 5.08 3.29 9.39 7.86 10.91.58.1.79-.25.79-.56v-2c-3.2.7-3.87-1.37-3.87-1.37-.52-1.33-1.28-1.68-1.28-1.68-1.04-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.35.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.04 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.58.23 2.75.11 3.04.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.38-5.25 5.67.41.36.78 1.06.78 2.13v3.16c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12 11.5 11.5 0 0 0 12 .5Z" /></svg>
            GitHub
          </a>
          <AccountMenu />
          <MobileMenu nav={nav} />
        </div>
      </div>
    </header>
  );
}
