"use client";

import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

/** The line above every preview: how to look at it on the left, what to do with it on the right. */
export function ToolBar({ left, right }: { left: ReactNode; right: ReactNode }) {
  return (
    <div className="flex h-12 items-center justify-between gap-3 px-2">
      <div role="group" aria-label="View" className="flex min-w-0 items-center gap-0.5">{left}</div>
      <div className="flex shrink-0 items-center gap-0.5">{right}</div>
    </div>
  );
}

/** One control with its name beside it. `quiet` ones show only the icon, and their name on hover and focus. */
export function Tool({ label, active, quiet, className, children, href, ...rest }: { label: string; active?: boolean; quiet?: boolean; href?: string } & Omit<ComponentProps<"button">, "aria-label">) {
  const look = cn("group/tool relative flex h-8 min-w-9 shrink-0 items-center justify-center gap-2 rounded-lg text-sm text-muted-foreground transition-[color,background-color,scale] duration-150 hover:text-foreground active:scale-[.96] disabled:pointer-events-none disabled:opacity-40 pointer-coarse:h-10 pointer-coarse:min-w-10", !quiet && "px-2.5", active && "bg-accent text-foreground", className);
  const inside = (
    <>
      {children}
      {quiet ? <span aria-hidden className="pointer-events-none absolute right-0 top-full z-40 mt-2 whitespace-nowrap rounded-md bg-foreground px-2 py-1 text-xs font-medium text-background opacity-0 transition-opacity duration-150 group-hover/tool:opacity-100 group-hover/tool:delay-300 group-focus-visible/tool:opacity-100 pointer-coarse:hidden">{label}</span> : <span aria-hidden className="max-md:hidden">{label}</span>}
    </>
  );
  if (href) return <a href={href} target="_blank" rel="noreferrer" aria-label={label} className={look}>{inside}</a>;
  return <button type="button" aria-label={label} aria-pressed={active} className={look} {...rest}>{inside}</button>;
}
