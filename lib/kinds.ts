import type { RegistryItem } from "@/lib/registry-types";

export type Kind = { id: string; title: string; text: string; names: string[] };
export type KindGroup = Omit<Kind, "names"> & { items: RegistryItem[] };

/**
 * What people come looking for. Every kind has a page of its own at /<section>/<id>, such as /components/heroes, and the
 * sidebar, the search and the listings all follow this order. An id can never be the name of an item.
 */
export const KINDS: Record<"components" | "templates" | "backgrounds", Kind[]> = {
  components: [
    { id: "heroes", title: "Heroes", text: "The first screen of a page, with one idea people remember.", names: ["zip-reveal", "night-watch-hero", "heron-hero", "hour-fan-hero", "fan-hero"] },
    { id: "type", title: "Type", text: "Headlines you can inflate, sew, magnetise and light from the side.", names: ["balloon-type", "stitch-type", "magnet-type", "shadow-type", "text-highlighter"] },
    { id: "navigation", title: "Navigation", text: "Menus worth opening.", names: ["map-menu", "string-nav", "overlay-menu"] },
    { id: "cards", title: "Cards and galleries", text: "Ways to show a set of things that are not another grid.", names: ["record-crate", "contact-sheet", "clothesline", "lenticular-card", "dot-print", "image-trail", "cert-stack"] },
    { id: "scroll", title: "Scroll stories", text: "Sections that play as you scroll.", names: ["scene-handover", "card-blur-reveal", "service-path", "cloud-rise"] },
    { id: "interactions", title: "Interactions", text: "Things that behave like the real thing when you touch them.", names: ["ridge-clock", "paper-shredder", "pull-cord", "sticker-sheet", "device-shift", "kolam-mark", "flap-board"] },
    { id: "forms", title: "Forms and pricing", text: "The part where people say yes.", names: ["wall-calendar", "lock-code", "letter-form", "tape-measure", "shy-button", "receipt-builder"] },
    { id: "footers", title: "Footers", text: "A good way to end a page.", names: ["pool-footer", "lantern-footer", "lighthouse-footer", "whale-footer", "maple-footer", "cloud-footer", "harvest-footer", "alpine-footer", "physics-footer"] },
    { id: "not-found", title: "404 pages", text: "For the links that lead nowhere.", names: ["not-found-stone", "not-found-poster", "not-found-dots", "not-found-ascii", "not-found-contour"] },
  ],
  templates: [
    { id: "scroll-websites", title: "Scroll websites", text: "Whole landing pages that play a 3D film as you scroll.", names: ["corvelle", "ondee", "tizzone", "aperta", "field-day", "tickle", "mintwell"] },
    { id: "apps", title: "Apps", text: "Screens, routes and state, ready for your own data.", names: ["abyss", "ai-chat", "file-manager", "lms"] },
  ],
  backgrounds: [
    { id: "places", title: "Places", text: "Painted and photographed scenes with weather in them.", names: ["alpine-chapel", "marble-coast", "firefly-valley", "chalk-coast", "blossom-lake", "tall-grass", "sand-table", "engraved-postcard"] },
    { id: "sky", title: "Sky and weather", text: "Clouds, storms, stars and birds.", names: ["cloud-falls", "far-storm", "starfield", "murmuration", "eruption"] },
    { id: "metal-and-glass", title: "Metal and glass", text: "Surfaces that bend the light.", names: ["liquid-chrome", "steel-ribbon", "chrome-silk", "black-gloss", "molten-glass", "ring-caustic", "glass-sash", "fogged-window"] },
    { id: "light-and-cloth", title: "Light and cloth", text: "Soft folds, petals and shadows.", names: ["petal-light", "dark-bouquet", "light-beams", "light-column", "soft-folds", "velvet-curtain", "velvet-glow", "palm-shadow"] },
    { id: "dots-and-lines", title: "Dots and lines", text: "Quiet patterns that answer the pointer.", names: ["ascii-aquarium", "ascii-lagoon", "contour-shader", "dot-ripple", "glow-trail", "square-grid"] },
  ],
};

/** Items sorted by kind. Anything not listed yet lands in "More", so a new one can never go missing. */
export function byKind(owner: keyof typeof KINDS, items: RegistryItem[]): KindGroup[] {
  const left = new Map(items.map((i) => [i.name, i]));
  const groups = KINDS[owner].map(({ names, ...kind }) => ({
    ...kind,
    items: names.flatMap((n) => {
      const item = left.get(n);
      left.delete(n);
      return item ? [item] : [];
    }),
  }));
  if (left.size) groups.push({ id: "more", title: "More", text: "Everything else.", items: [...left.values()] });
  return groups.filter((g) => g.items.length);
}
