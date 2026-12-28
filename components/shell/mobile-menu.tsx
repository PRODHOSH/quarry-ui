"use client";

import { useRef, useState } from "react";
import { Menu, X } from "lucide-react";
import { SidebarFoot, SidebarNav } from "@/components/shell/sidebar";
import { Logo } from "@/components/site/logo";
import type { NavSection } from "@/lib/nav-types";

/** Phones and tablets: the same list as the sidebar, on the whole screen. */
export function MobileMenu({ nav }: { nav: NavSection[] }) {
  const ref = useRef<HTMLDialogElement>(null);
  // Built fresh each time it opens, so it starts at the page you are on.
  const [open, setOpen] = useState(false);
  const close = () => ref.current?.close();
  return (
    <div className="lg:hidden">
      <button type="button" onClick={() => { setOpen(true); ref.current?.showModal(); }} aria-label="Open menu" className="grid size-11 place-items-center rounded-lg text-foreground">
        <Menu className="size-5" />
      </button>
      <dialog ref={ref} onClose={() => setOpen(false)} aria-label="Menu" className="sheet m-0 h-dvh max-h-none w-screen max-w-none bg-background text-foreground">
        <div className="flex h-14 items-center justify-between px-4 sm:px-8">
          <span className="flex" onClick={close}><Logo /></span>
          <button type="button" onClick={close} aria-label="Close menu" className="grid size-11 place-items-center rounded-lg">
            <X className="size-5" />
          </button>
        </div>
        <div className="flex h-[calc(100dvh-3.5rem)] flex-col px-2 pt-1 sm:px-6">
          <nav aria-label="Library" className="flex min-h-0 flex-1 flex-col">{open && <SidebarNav nav={nav} onPick={close} browse />}</nav>
          <SidebarFoot />
        </div>
      </dialog>
    </div>
  );
}
