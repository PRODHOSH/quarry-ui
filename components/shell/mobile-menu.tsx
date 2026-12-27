"use client";

import { useRef } from "react";
import Link from "next/link";
import { Bookmark, ChevronRight, Menu, X } from "lucide-react";
import { SectionLinks } from "@/components/shell/section-sidebar";
import { Logo } from "@/components/site/logo";
import { sectionHref, type NavSection } from "@/lib/nav-types";

/** Phones and tablets: a full page menu. The section you are in is listed first. */
export function MobileMenu({ nav, section }: { nav: NavSection[]; section?: NavSection }) {
  const ref = useRef<HTMLDialogElement>(null);
  const close = () => ref.current?.close();
  return (
    <div className="lg:hidden">
      <button type="button" onClick={() => ref.current?.showModal()} aria-label="Open menu" className="grid size-10 place-items-center rounded-lg text-foreground">
        <Menu className="size-5" />
      </button>
      <dialog ref={ref} aria-label="Menu" className="sheet m-0 h-dvh max-h-none w-screen max-w-none bg-background text-foreground">
        <div className="flex h-14 items-center justify-between border-b px-4 sm:px-8">
          <span className="flex" onClick={close}><Logo /></span>
          <button type="button" onClick={close} aria-label="Close menu" className="grid size-10 place-items-center rounded-lg">
            <X className="size-5" />
          </button>
        </div>
        <div className="h-[calc(100dvh-3.5rem)] overflow-y-auto overscroll-contain px-4 pb-16 pt-4 sm:px-8">
          <nav aria-label="Main">
            <ul className="divide-y">
              {nav.map((s) => (
                <li key={s.id}>
                  <Link href={sectionHref(s)} onClick={close} aria-current={section?.id === s.id ? "page" : undefined} className="flex items-center justify-between py-3.5 text-lg font-medium text-muted-foreground aria-[current=page]:text-foreground">
                    {s.title} <ChevronRight className="size-4 opacity-60" />
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/bookmarks" onClick={close} className="flex items-center justify-between py-3.5 text-lg font-medium text-muted-foreground">
                  Saved <Bookmark className="size-4 opacity-60" />
                </Link>
              </li>
            </ul>
          </nav>
          {section && (
            <nav aria-label={section.title} className="-mx-3 mt-8">
              <SectionLinks section={section} onPick={close} />
            </nav>
          )}
        </div>
      </dialog>
    </div>
  );
}
