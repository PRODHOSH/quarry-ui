import type { CSSProperties } from "react";
import { BookmarkButton } from "@/components/auth/bookmark-button";
import { BrandLogo } from "@/components/design/brand-logo";
import { IntentLink } from "@/components/site/intent-link";
import type { DesignTone } from "@/lib/design";
import { cn } from "@/lib/utils";

export type DesignCard = { slug: string; name: string; category: string; swatch: string[]; tone: DesignTone };

/**
 * One design system. At rest every tile is the same quiet black, so a page of them stays calm.
 * Point at one and it turns into that brand's own page colour.
 */
export function DesignTile({ card, compact = false }: { card: DesignCard; compact?: boolean }) {
  return (
    <div className="group relative" style={{ "--page": card.tone.page, "--ink": card.tone.ink, "--mark": card.tone.mark } as CSSProperties}>
      <div className={cn("relative grid place-items-center rounded-xl border bg-card transition-colors duration-200 group-focus-within:bg-(--page) group-hover:bg-(--page)", compact ? "aspect-[4/3]" : "aspect-[8/5]")}>
        <BrandLogo slug={card.slug} name={card.name} large className="text-foreground/85 grayscale transition-[color,filter] duration-200 group-focus-within:grayscale-0 group-hover:grayscale-0 group-focus-within:text-(--mark) group-hover:text-(--mark)" />
        <span aria-hidden className="absolute bottom-3 left-3 flex gap-1 opacity-0 transition-opacity duration-200 group-focus-within:opacity-100 group-hover:opacity-100">
          {card.swatch.slice(0, 5).map((hex, i) => (
            <span key={hex + i} className="size-2.5 rounded-full border border-[color-mix(in_srgb,var(--ink)_22%,transparent)]" style={{ background: hex }} />
          ))}
        </span>
      </div>
      <div className="flex min-h-9 items-center justify-between gap-2">
        <p className="truncate text-sm">{card.name}</p>
        {!compact && <BookmarkButton kind="design" slug={card.slug} variant="quiet" className="relative z-20 -mr-2" />}
      </div>
      <IntentLink href={`/design/${card.slug}`} aria-label={card.name} className="absolute inset-0 z-10 rounded-xl" />
    </div>
  );
}

export function DesignGrid({ cards }: { cards: DesignCard[] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-3 sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
      {cards.map((c) => <li key={c.slug}><DesignTile card={c} /></li>)}
    </ul>
  );
}
