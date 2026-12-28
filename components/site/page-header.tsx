import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** The top of every page: what it is, one line about it, and the actions that belong to it. */
export function PageHeader({ title, text, before, children, className }: { title: ReactNode; text?: ReactNode; before?: ReactNode; children?: ReactNode; className?: string }) {
  return (
    <header className={cn("flex flex-col gap-6 md:flex-row md:items-end md:justify-between", className)}>
      <div className="min-w-0">
        {before}
        <h1 className="text-balance text-[2.125rem] font-medium leading-[1.08] tracking-[-0.03em] sm:text-[2.875rem]">{title}</h1>
        {text && <p className="mt-3 max-w-2xl text-pretty leading-relaxed text-muted-foreground">{text}</p>}
      </div>
      {children && <div className="flex shrink-0 flex-wrap items-center gap-2">{children}</div>}
    </header>
  );
}

/** A heading above a group of things, with an optional count or link on the right. */
export function GroupHeading({ id, title, text, aside }: { id?: string; title: ReactNode; text?: string; aside?: ReactNode }) {
  return (
    <div className="mb-5 flex items-end justify-between gap-6">
      <div>
        <h2 id={id} className="scroll-mt-32 text-xl font-medium tracking-[-0.01em]">{title}</h2>
        {text && <p className="mt-1 text-sm text-muted-foreground">{text}</p>}
      </div>
      {aside && <div className="tap shrink-0 text-sm tabular-nums text-muted-foreground">{aside}</div>}
    </div>
  );
}
