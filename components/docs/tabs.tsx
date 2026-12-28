"use client";

import { useId, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** The same steps for different tools. Every panel is in the page, so search and printing still find them. */
export function Tabs({ label, tabs }: { label: string; tabs: { label: string; icon?: ReactNode; content: ReactNode }[] }) {
  const id = useId();
  const [on, setOn] = useState(0);
  const list = useRef<HTMLDivElement>(null);
  const move = (to: number) => {
    const next = (to + tabs.length) % tabs.length;
    setOn(next);
    list.current?.querySelectorAll("button")[next]?.focus();
  };
  return (
    <div>
      <div
        ref={list}
        role="tablist"
        aria-label={label}
        onKeyDown={(e) => {
          const to = { ArrowRight: on + 1, ArrowLeft: on - 1, Home: 0, End: tabs.length - 1 }[e.key];
          if (to === undefined) return;
          e.preventDefault();
          move(to);
        }}
        className="mb-3 flex w-fit max-w-full gap-0.5 overflow-x-auto rounded-xl bg-card p-1 scrollbar-none"
      >
        {tabs.map((t, i) => (
          <button key={t.label} type="button" role="tab" id={`${id}t${i}`} aria-controls={`${id}p${i}`} aria-selected={i === on} tabIndex={i === on ? 0 : -1} onClick={() => setOn(i)} className={cn("flex h-8 shrink-0 items-center gap-2 rounded-lg px-3 text-sm font-medium transition-colors max-lg:h-10", i === on ? "bg-accent text-foreground" : "text-muted-foreground hover:text-foreground")}>
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>
      {tabs.map((t, i) => (
        <div key={t.label} role="tabpanel" id={`${id}p${i}`} aria-labelledby={`${id}t${i}`} hidden={i !== on}>{t.content}</div>
      ))}
    </div>
  );
}
