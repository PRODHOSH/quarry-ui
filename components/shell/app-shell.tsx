"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { AuthProvider } from "@/components/auth/auth-provider";
import { SignInDialog } from "@/components/auth/sign-in-dialog";
import { PageFooter } from "@/components/shell/page-footer";
import { SearchProvider } from "@/components/shell/search";
import { SectionSidebar } from "@/components/shell/section-sidebar";
import { TopBar } from "@/components/shell/top-bar";
import type { NavSection } from "@/lib/nav-types";
import { cn } from "@/lib/utils";

/**
 * The frame around every page. One bar across the top, and inside a section one sidebar that lists only
 * that section. Pages outside a section use the full width. App previews render on their own.
 */
export function AppShell({ nav, children }: { nav: NavSection[]; children: ReactNode }) {
  const pathname = usePathname();
  if (pathname.startsWith("/preview") || pathname.startsWith("/thumb")) return <>{children}</>;
  const section = nav.find((s) => pathname === `/${s.id}` || pathname.startsWith(`/${s.id}/`));

  return (
    <AuthProvider>
      <SearchProvider nav={nav}>
        <a href="#content" className="sr-only z-50 rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground focus:not-sr-only focus:fixed focus:left-4 focus:top-3">
          Skip to content
        </a>
        <TopBar nav={nav} section={section} />
        <div className="mx-auto flex w-full max-w-[100rem]">
          {section && <SectionSidebar key={section.id} section={section} />}
          <div className={cn("flex min-h-[calc(100svh-57px)] min-w-0 flex-1 flex-col px-4 sm:px-8", section ? "lg:pl-6 lg:pr-10" : "lg:px-10")}>
            <main id="content" className="min-w-0 flex-1 pb-24 pt-8 lg:pt-10">
              {children}
            </main>
            <PageFooter />
          </div>
        </div>
        <SignInDialog />
      </SearchProvider>
    </AuthProvider>
  );
}
