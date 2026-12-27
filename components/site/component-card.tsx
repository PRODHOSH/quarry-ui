import { BookmarkButton } from "@/components/auth/bookmark-button";
import { ComponentThumb } from "@/components/site/component-thumb";
import { IntentLink } from "@/components/site/intent-link";
import { cn } from "@/lib/utils";
import type { ThemeId } from "@/lib/themes";

/** The item running, its name and a way to save it. The link covers the card as a sibling, so the button stays usable. */
export function ComponentCard({
  name,
  title,
  note,
  stage,
  theme,
  base = "/components",
  tall = false,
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
  /** Load the picture first. For cards at the top of a page. */
  priority?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("group relative", tall && "flex h-full flex-col", className)}>
      <div className={cn("overflow-hidden rounded-xl border transition-colors duration-200 group-hover:border-foreground/35", tall && "grow")}>
        <ComponentThumb name={name} stage={stage} theme={theme} live={base === "/loaders"} priority={priority} className={tall ? "h-full" : undefined} />
      </div>
      <div className="mt-2 flex min-h-9 items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{title}</p>
          {note && <p className="line-clamp-2 text-[0.8125rem] leading-relaxed text-muted-foreground">{note}</p>}
        </div>
        <BookmarkButton kind={base.replace("/", "") as "components"} slug={name} variant="quiet" className="relative z-20 -mr-2 self-start" />
      </div>
      <IntentLink href={`${base}/${name}`} aria-label={title} className="absolute inset-0 z-10 rounded-xl" />
    </div>
  );
}
