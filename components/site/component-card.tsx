import Link from "next/link";
import { BookmarkButton } from "@/components/auth/bookmark-button";
import { ComponentThumb } from "@/components/site/component-thumb";
import { cn } from "@/lib/utils";
import type { ThemeId } from "@/lib/themes";

/** A picture, a name and a way to save it. The link covers the card as a sibling, so the button stays usable. */
export function ComponentCard({
  name,
  title,
  note,
  stage,
  theme,
  hidden = false,
  base = "/components",
  tall = false,
  className,
}: {
  name: string;
  title: string;
  /** A short second line, such as what a template is for. */
  note?: string;
  stage: "center" | "fill";
  theme?: ThemeId;
  hidden?: boolean;
  /** Route prefix the card links to. */
  base?: string;
  /** Fills the height of its grid cell. */
  tall?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("group relative", tall && "flex h-full flex-col", className)}>
      <div className={cn("overflow-hidden rounded-xl border transition-colors duration-200 group-hover:border-foreground/35", tall && "grow")}>
        <ComponentThumb name={name} stage={stage} theme={theme} zoom={base === "/loaders"} className={tall ? "h-full" : undefined} />
      </div>
      <div className="mt-2 flex min-h-9 items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{title}</p>
          {note && <p className="truncate text-[0.8125rem] text-muted-foreground">{note}</p>}
        </div>
        <BookmarkButton kind={base.replace("/", "") as "components"} slug={name} variant="quiet" className="relative z-20 -mr-2" />
      </div>
      <Link href={`${base}/${name}`} aria-label={title} tabIndex={hidden ? -1 : 0} className="absolute inset-0 z-10 rounded-xl" />
    </div>
  );
}
