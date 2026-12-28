"use client";

import { Check, Terminal } from "lucide-react";
import { useState } from "react";
import { BookmarkButton } from "@/components/auth/bookmark-button";
import { ComponentThumb } from "@/components/site/component-thumb";
import { IntentLink } from "@/components/site/intent-link";
import { copyText } from "@/lib/copy";
import { PACKAGE_MANAGERS } from "@/lib/site";
import { cn } from "@/lib/utils";
import type { ThemeId } from "@/lib/themes";

/** Copies the install command straight from the card. It shows on hover, and all the time on a touch screen. */
function QuickCopy({ name, small }: { name: string; /** Only the icon on a touch screen, for tiles too small to share with a word. */ small?: boolean }) {
  const [copied, setCopied] = useState(false);
  const copy = () => copyText(PACKAGE_MANAGERS.npm(name)).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1800); }, () => {});
  const Icon = copied ? Check : Terminal;
  return (
    <button type="button" onClick={copy} aria-label={`Copy the install command for ${name}`} className={cn("absolute bottom-2.5 right-2.5 z-20 flex h-8 items-center gap-1.5 rounded-lg bg-black/80 px-2.5 text-xs font-medium text-white opacity-0 transition-opacity duration-150 hover:bg-black focus-visible:opacity-100 group-hover:opacity-100 any-pointer-coarse:opacity-100 pointer-coarse:bottom-2 pointer-coarse:right-2 pointer-coarse:h-11 pointer-coarse:rounded-xl pointer-coarse:px-3.5", small && "pointer-coarse:size-9 pointer-coarse:justify-center pointer-coarse:rounded-lg pointer-coarse:px-0 pointer-coarse:after:absolute pointer-coarse:after:-inset-1.5")}>
      <Icon className="size-3.5" /> <span className={cn(small && "pointer-coarse:sr-only")}>{copied ? "Copied" : <>Copy<span className="pointer-coarse:sr-only"> command</span></>}</span>
    </button>
  );
}

/** The item running, its name and a way to save it. The link covers the card as a sibling, so the button stays usable. */
export function ComponentCard({
  name,
  title,
  note,
  stage,
  theme,
  base = "/components",
  tall = false,
  fresh = false,
  priority = false,
  className,
}: {
  name: string;
  title: string;
  /** A short second line, such as what a template is for. */
  note?: string;
  stage: "center" | "fill";
  theme?: ThemeId;
  /** Route prefix the card links to. */
  base?: string;
  /** Fills the height of its grid cell. */
  tall?: boolean;
  /** One of the latest arrivals. */
  fresh?: boolean;
  /** Load the picture first. For cards at the top of a page. */
  priority?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("group relative", tall && "flex h-full flex-col", className)}>
      <div className={cn("relative overflow-hidden rounded-2xl border transition-colors duration-200 group-hover:border-foreground/35", tall && "grow")}>
        <ComponentThumb name={name} stage={stage} theme={theme} live={base === "/loaders"} priority={priority} className={tall ? "h-full" : undefined} />
        <QuickCopy name={name} small={base === "/loaders"} />
      </div>
      <div className="mt-2.5 flex min-h-9 items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-[0.9375rem] font-medium"><span className="truncate">{title}</span>{fresh && <span className="rounded-md bg-accent px-1.5 py-px text-xs font-normal text-muted-foreground">New</span>}</p>
          {note && <p className="truncate text-sm leading-relaxed text-muted-foreground">{note}</p>}
        </div>
        <BookmarkButton kind={base.replace("/", "") as "components"} slug={name} variant="quiet" className="relative z-20 -mr-2 -mt-1.5" />
      </div>
      <IntentLink href={`${base}/${name}`} aria-label={title} className="absolute inset-0 z-10 rounded-2xl" />
    </div>
  );
}
