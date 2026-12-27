"use client";

import { useState } from "react";
import { Check } from "lucide-react";

/** The palette as a readable list. Small swatches, real names, and a click copies the value. */
export function Palette({ groups }: { groups: { title: string; colors: { key: string; value: string }[] }[] }) {
  const [copied, setCopied] = useState("");
  const copy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(key);
      setTimeout(() => setCopied((c) => (c === key ? "" : c)), 1200);
    } catch {}
  };
  return (
    <div className="gap-x-10 sm:columns-2">
      {groups.map((g) => (
        <section key={g.title} className="mb-8 break-inside-avoid-column">
          <h3 className="mb-2 text-sm font-medium">{g.title}</h3>
          <ul>
            {g.colors.map((c) => (
              <li key={c.key}>
                <button type="button" onClick={() => copy(c.key, c.value)} aria-label={`Copy ${c.key}, ${c.value}`} className="group flex h-9 w-full items-center gap-3 text-left text-sm">
                  <span className="size-5 shrink-0 rounded-md border border-foreground/15" style={{ background: c.value }} />
                  <span className="min-w-0 flex-1 truncate text-muted-foreground transition-colors group-hover:text-foreground">{c.key}</span>
                  <span className="flex items-center gap-1.5 font-mono text-xs text-muted-foreground transition-colors group-hover:text-foreground">
                    {copied === c.key ? <><Check className="size-3.5" /> Copied</> : c.value}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
