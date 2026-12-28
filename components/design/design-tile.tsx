import type { CSSProperties } from "react";
import { BookmarkButton } from "@/components/auth/bookmark-button";
import { BrandLogo } from "@/components/design/brand-logo";
import { IntentLink } from "@/components/site/intent-link";
import type { DesignTone } from "@/lib/design";
import { cn } from "@/lib/utils";

export type DesignCard = { slug: string; name: string; category: string; swatch: string[]; tone: DesignTone };

/**
 * One brand, showing what you are choosing: the page colour, the logo and the palette. `compact` leaves out the bookmark.
 */
export function DesignTile({ card, compact = false }: { card: DesignCard; compact?: boolean }) {
  return (
    <div className="group relative" style={{ "--page": card.tone.page, "--mark": card.tone.mark } as CSSProperties}>
      <div className="overflow-hidden rounded-xl border transition-colors duration-200 group-hover:border-foreground/35">
        <div className="grid aspect-[8/5] place-items-center bg-(--page)"><BrandLogo slug={card.slug} name={card.name} large className="text-(--mark)" /></div>
        <div aria-hidden className={cn("flex", compact ? "h-3" : "h-5")}>{card.swatch.slice(0, 6).map((hex, i) => <span key={hex + i} className="flex-1" style={{ background: hex }} />)}</div>
      </div>
      <div className="flex min-h-9 items-center justify-between gap-2">
        <p className={cn("truncate", compact ? "text-[0.9375rem]" : "text-[0.9375rem] font-medium")}>{card.name}</p>
        {!compact && <BookmarkButton kind="design" slug={card.slug} variant="quiet" className="relative z-20 -mr-2" />}
      </div>
      <IntentLink href={`/design/${card.slug}`} aria-label={card.name} className="absolute inset-0 z-10 rounded-xl" />
    </div>
  );
}

export function DesignGrid({ cards }: { cards: DesignCard[] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
      {cards.map((c) => <li key={c.slug}><DesignTile card={c} /></li>)}
    </ul>
  );
}
