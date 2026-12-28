"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

export type Pane = { title: string; text: string; image: string; alt: string; href?: string; /** Which part of the picture to keep, as in CSS object-position. */ focus?: string };

/**
 * Two to six features share one frame. The one you point at takes the room it needs and the others give way, showing
 * more or less of their pictures without ever scaling them.
 */
export function ShiftingPanes({
  panes,
  start = 0,
  gap = 10,
  link = "Read more",
  className,
}: {
  panes: Pane[];
  /** Which one is open at first. */
  start?: number;
  /** Space between the panes in pixels. */
  gap?: number;
  /** Words on the link of a pane that has an href. */
  link?: string;
  className?: string;
}) {
  const [at, setAt] = useState(start);
  const half = Math.ceil(panes.length / 2);
  const rows = panes.length > 3 ? [panes.slice(0, half), panes.slice(half)] : [panes];
  const glide = "transition-[flex-grow] duration-700 ease-[cubic-bezier(.25,1,.3,1)] motion-reduce:transition-none";

  return (
    <div className={cn("@container w-full", className)}>
      <div className="flex h-[44rem] w-full flex-col @3xl:h-[min(42rem,62cqw)]" style={{ gap }}>
        {rows.map((row, r) => {
          const first = r * half, here = at >= first && at < first + row.length;
          return (
            <div key={r} className={cn("flex min-h-0 basis-0 flex-col @3xl:flex-row", glide)} style={{ gap, flexGrow: here ? 1.75 : 1 }}>
              {row.map((p, n) => {
                const i = first + n, open = i === at;
                return (
                  <article key={p.title} onPointerEnter={(e) => e.pointerType === "mouse" && setAt(i)} className={cn("group/pane relative min-h-0 min-w-0 basis-0 overflow-hidden rounded-[1.25rem] bg-neutral-900 text-white", glide)} style={{ flexGrow: open ? 2.4 : 1 }}>
                    {/* The picture keeps one size. Only the window onto it changes. */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.image} alt={p.alt} draggable={false} loading="lazy" className={cn("absolute left-1/2 top-1/2 h-[max(100%,24rem)] w-[100cqw] max-w-none -translate-x-1/2 -translate-y-1/2 select-none object-cover transition-[filter] duration-700 @3xl:h-[min(30rem,46cqw)] @3xl:w-[74cqw]", !open && "brightness-[.72]")} style={{ objectPosition: p.focus }} />
                    <span aria-hidden className="absolute inset-0 bg-[linear-gradient(to_top,rgb(0_0_0/78%),rgb(0_0_0/28%)_38%,transparent_70%)]" />
                    <div className="absolute inset-x-0 bottom-0 p-4 @3xl:p-6">
                      <h3 className="text-balance text-lg font-medium leading-tight @3xl:text-[clamp(1.25rem,2.1cqw,1.75rem)]">
                        <button type="button" aria-expanded={open} onFocus={(e) => e.currentTarget.matches(":focus-visible") && setAt(i)} onClick={() => setAt(i)} className="text-left after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:rounded-[1.25rem] focus-visible:after:ring-4 focus-visible:after:ring-inset focus-visible:after:ring-white/85">{p.title}</button>
                      </h3>
                      <div inert={!open} className={cn("grid transition-[grid-template-rows,opacity] ease-[cubic-bezier(.25,1,.3,1)] motion-reduce:transition-none", open ? "grid-rows-[1fr] opacity-100 delay-100 duration-600" : "grid-rows-[0fr] opacity-0 duration-300")}>
                        <div className="overflow-hidden">
                          {/* A set width, so the words do not break again and again while the pane grows. */}
                          <p className="w-[min(26rem,calc(100cqw-2rem))] text-pretty pt-2 text-[0.9375rem] leading-relaxed text-white/85 @3xl:w-[min(26rem,38cqw)]">{p.text}</p>
                          {p.href && <a href={p.href} className="relative z-10 mt-3 inline-block text-sm font-medium underline decoration-white/40 underline-offset-4 transition-colors hover:decoration-white">{link}</a>}
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
