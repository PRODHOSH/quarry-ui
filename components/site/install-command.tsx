"use client";

import { useState } from "react";
import { PACKAGE_MANAGERS, type PackageManager } from "@/lib/site";
import { CopyButton } from "@/components/site/copy-button";
import { cn } from "@/lib/utils";

/** One line to copy. The first thing on every item page. */
export function InstallCommand({ name }: { name: string }) {
  const [manager, setManager] = useState<PackageManager>("npm");
  const command = PACKAGE_MANAGERS[manager](name);

  return (
    <div className="flex flex-col rounded-xl border bg-card md:flex-row md:items-center">
      <div role="group" aria-label="Package manager" className="flex shrink-0 gap-0.5 border-b p-1.5 md:border-b-0 md:border-r">
        {(Object.keys(PACKAGE_MANAGERS) as PackageManager[]).map((pm) => (
          <button key={pm} type="button" aria-pressed={manager === pm} onClick={() => setManager(pm)} className={cn("rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors", manager === pm ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground")}>
            {pm}
          </button>
        ))}
      </div>
      <div className="flex min-w-0 flex-1 items-center gap-2 pr-1.5">
        <pre className="min-w-0 flex-1 overflow-x-auto px-4 py-3 font-mono text-[13px] text-card-foreground scrollbar-none"><code>{command}</code></pre>
        <CopyButton value={command} />
      </div>
    </div>
  );
}
