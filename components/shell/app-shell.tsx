"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { AuthProvider } from "@/components/auth/auth-provider";
import { SignInDialog } from "@/components/auth/sign-in-dialog";
import { PageFooter } from "@/components/shell/page-footer";
import { SearchProvider } from "@/components/shell/search";
import { Sidebar } from "@/components/shell/sidebar";
import { TopBar } from "@/components/shell/top-bar";
import type { NavSection } from "@/lib/nav-types";

/**
 * The frame around every page: the whole library in a sidebar, search and the account in a bar above the page.
 * App previews render on their own.
 */
export function AppShell({ nav, children }: { nav: NavSection[]; children: ReactNode }) {
  const pathname = usePathname();
  if (pathname.startsWith("/preview") || pathname.startsWith("/thumb")) return <>{children}</>;

  return (
    <AuthProvider>
      <SearchProvider nav={nav}>
        <a href="#content" className="sr-only z-50 rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground focus:not-sr-only focus:fixed focus:left-4 focus:top-3">
          Skip to content
        </a>
        <div className="lg:grid lg:grid-cols-[15.5rem_minmax(0,1fr)]">
          <Sidebar nav={nav} />
          <div className="flex min-h-svh min-w-0 flex-col">
            <TopBar nav={nav} />
            <div className="mx-auto flex w-full max-w-[110rem] flex-1 flex-col px-4 sm:px-8 lg:px-7 2xl:px-10">
              <main id="content" className="min-w-0 flex-1 pb-24 pt-7">
                {children}
              </main>
              <PageFooter />
            </div>
          </div>
        </div>
        <SignInDialog />
      </SearchProvider>
    </AuthProvider>
  );
}
