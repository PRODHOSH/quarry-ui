"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { copyText } from "@/lib/copy";
import { PACKAGE_MANAGERS, type PackageManager } from "@/lib/site";
import { cn } from "@/lib/utils";

/** The one line that installs an item. Pick your package manager above it, press Copy, paste it in a terminal. */
export function InstallCommand({ name }: { name: string }) {
  const [manager, setManager] = useState<PackageManager>("npm");
  const [copied, setCopied] = useState(false);
  const command = PACKAGE_MANAGERS[manager](name);
  const copy = () => copyText(command).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1600); }, () => {});
  const Icon = copied ? Check : Copy;

  return (
    <div className="overflow-hidden rounded-2xl bg-card">
      <div role="group" aria-label="Package manager" className="flex gap-1 border-b p-1.5">
        {(Object.keys(PACKAGE_MANAGERS) as PackageManager[]).map((pm) => (
          <button key={pm} type="button" aria-pressed={pm === manager} onClick={() => setManager(pm)} className={cn("h-8 rounded-lg px-3 text-sm transition-colors pointer-coarse:h-10", pm === manager ? "bg-accent font-medium" : "text-muted-foreground hover:text-foreground")}>{pm}</button>
        ))}
      </div>
      <div className="flex items-center gap-3 py-2.5 pl-4 pr-2.5">
        <code className="min-w-0 flex-1 font-mono text-sm leading-relaxed [overflow-wrap:anywhere]">{command}</code>
        <button type="button" onClick={copy} aria-label="Copy the install command" className="inline-flex h-9 shrink-0 items-center gap-2 rounded-lg bg-primary px-3.5 text-sm font-medium text-primary-foreground transition-[opacity,scale] duration-150 hover:opacity-85 active:scale-[.97] pointer-coarse:h-11">
          <Icon aria-hidden className="size-4" /> <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
        </button>
      </div>
    </div>
  );
}
