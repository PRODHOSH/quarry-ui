"use client";

import { useId, useRef, type ReactNode } from "react";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

/** A list to pick one thing from. It looks the same in every browser, unlike the built in one. */
export function Select({ label, value, options, onChange, icon, className }: { label: string; value: string; options: { value: string; label: string }[]; onChange: (value: string) => void; icon?: ReactNode; className?: string }) {
  const id = useId(), button = useRef<HTMLButtonElement>(null), list = useRef<HTMLDivElement>(null);
  const now = options.find((o) => o.value === value) ?? options[0];

  const place = () => {
    const b = button.current?.getBoundingClientRect(), m = list.current;
    if (!b || !m) return;
    const room = innerHeight - b.bottom - 16, tall = Math.min(options.length * 44 + 12, 320), up = room < tall && b.top > room;
    m.style.top = up ? "auto" : `${b.bottom + 6}px`;
    m.style.bottom = up ? `${innerHeight - b.top + 6}px` : "auto";
    m.style.right = `${Math.max(12, document.documentElement.clientWidth - b.right)}px`;
    m.style.minWidth = `${b.width}px`;
  };
  const walk = (e: React.KeyboardEvent) => {
    const all = [...(list.current?.querySelectorAll<HTMLElement>("button") ?? [])], at = all.indexOf(document.activeElement as HTMLElement);
    const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: all.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    all.at(to % all.length)?.focus();
  };

  return (
    <>
      <button ref={button} type="button" popoverTarget={id} aria-haspopup="listbox" aria-label={`${label}: ${now.label}`} className={cn("inline-flex items-center gap-2", className)}>
        {icon} {now.label} <ChevronDown aria-hidden className="size-3.5 text-muted-foreground" />
      </button>
      <div ref={list} id={id} popover="auto" role="listbox" aria-label={label} onKeyDown={walk} onBeforeToggle={(e) => { if (e.newState === "open") place(); }} onToggle={(e) => { if (e.newState === "open") list.current?.querySelector<HTMLElement>("[aria-selected=true]")?.focus({ preventScroll: true }); }} className="menu-pop fixed inset-auto m-0 max-h-80 overflow-y-auto rounded-xl border bg-popover p-1 text-popover-foreground shadow-2xl shadow-black/40">
        {options.map((o) => (
          <button key={o.value} type="button" role="option" aria-selected={o.value === value} onClick={() => { onChange(o.value); list.current?.hidePopover(); }} className="flex h-9 w-full items-center justify-between gap-6 rounded-lg px-3 text-left text-sm transition-colors hover:bg-accent focus-visible:bg-accent focus-visible:outline-none pointer-coarse:h-11">
            {o.label} <Check aria-hidden className={cn("size-4", o.value !== value && "invisible")} />
          </button>
        ))}
      </div>
    </>
  );
}
