"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

/** Shows the beginning of something long, with a button for the rest. All of it is in the page, so searching still finds it. */
export function Fold({ label, children }: { label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative" onFocusCapture={(e) => { if (!open && (e.target as HTMLElement).tagName !== "BUTTON") setOpen(true); }}>
      <div className={cn(!open && "max-h-[24rem] overflow-hidden [mask-image:linear-gradient(to_bottom,#000_45%,transparent)]")}>{children}</div>
      {!open && (
        <button type="button" onClick={() => setOpen(true)} className="absolute inset-x-0 bottom-4 mx-auto flex h-10 w-fit items-center gap-2 rounded-xl bg-accent px-4 text-sm font-medium transition-[background-color,scale] duration-150 hover:bg-secondary active:scale-[.98] max-sm:h-11">
          {label} <ChevronDown aria-hidden className="size-4" />
        </button>
      )}
    </div>
  );
}
