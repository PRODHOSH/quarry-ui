"use client";

import { useRef } from "react";
import { Menu, X } from "lucide-react";
import { SidebarNav } from "@/components/shell/sidebar";
import { Logo } from "@/components/site/logo";
import type { NavSection } from "@/lib/nav-types";

/** Phones and tablets: the same sidebar as a full page. */
export function MobileMenu({ nav }: { nav: NavSection[] }) {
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
        <nav aria-label="Library" className="h-[calc(100dvh-3.5rem)] overflow-y-auto overscroll-contain px-2 pb-16 pt-4 sm:px-6">
          <SidebarNav nav={nav} onPick={close} />
        </nav>
      </dialog>
    </div>
  );
}
