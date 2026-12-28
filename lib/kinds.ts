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
    { id: "features", title: "Features", text: "Ways to say what you do without three cards in a row.", names: ["guided-zoom", "shifting-panes", "layer-lift", "peel-compare"] },
    { id: "type", title: "Type", text: "Headlines you can inflate, sew, magnetise and light from the side.", names: ["balloon-type", "stitch-type", "magnet-type", "shadow-type", "text-highlighter"] },
    { id: "navigation", title: "Navigation", text: "Menus and links that take people around a site.", names: ["map-menu", "string-nav", "overlay-menu"] },
    { id: "cards", title: "Cards and galleries", text: "Ways to show a set of things that are not another grid.", names: ["photo-ribbon", "lookbook", "record-crate", "contact-sheet", "clothesline", "lenticular-card", "dot-print", "image-trail", "cert-stack"] },
    { id: "scroll", title: "Scroll stories", text: "Sections that play as you scroll.", names: ["scene-handover", "card-blur-reveal", "service-path", "cloud-rise"] },
    { id: "interactions", title: "Interactions", text: "Things that behave like the real thing when you touch them.", names: ["ridge-clock", "paper-shredder", "pull-cord", "sticker-sheet", "device-shift", "kolam-mark", "flap-board"] },
    { id: "forms", title: "Forms and pricing", text: "Pick a date, type a code, sign, compare plans and pay.", names: ["wall-calendar", "lock-code", "letter-form", "tape-measure", "shy-button", "receipt-builder"] },
    { id: "footers", title: "Footers", text: "A good way to end a page.", names: ["pool-footer", "lantern-footer", "lighthouse-footer", "whale-footer", "maple-footer", "cloud-footer", "harvest-footer", "alpine-footer", "physics-footer"] },
    { id: "not-found", title: "404 pages", text: "What people see when a link leads nowhere.", names: ["not-found-stone", "not-found-poster", "not-found-dots", "not-found-ascii", "not-found-contour"] },
  ],
  templates: [
    { id: "food-and-travel", title: "Food and travel", text: "A café, a pizzeria, a hotel, a night train and trips out of a pop-up book.", names: ["long-pour", "the-long-dusk", "foldaway", "tizzone", "corvelle"] },
    { id: "portfolios", title: "Portfolios", text: "For people who show their own work.", names: ["nila-raman", "ines-varga"] },
    { id: "shops", title: "Fashion and shops", text: "Sites that sell one thing well.", names: ["oyane", "field-day", "tickle"] },
    { id: "business", title: "Business and school", text: "A startup, a machine shop, an event company and a coaching class.", names: ["ninebore", "halfpast", "flockdesk", "proofwell"] },
    { id: "homes", title: "Homes and interiors", text: "Places to live, and people who furnish them.", names: ["sundial-house", "studio-hessian"] },
    { id: "health-and-beauty", title: "Health and beauty", text: "A gym, a salon, a dentist and an eye clinic.", names: ["grunthaus", "ondee", "aperta", "mintwell"] },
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

/** Every template that opens with a scroll film, in the order above. */
export const FILMS = KINDS.templates.filter((k) => k.id !== "apps").flatMap((k) => k.names);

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
