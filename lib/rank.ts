import type { Owner, RegistryItem } from "@/lib/registry";
import { WORDS } from "@/lib/words";

/** What we would show a friend first. Anything not named here follows in its usual order. */
const BEST = [
  // Websites
  "long-pour", "the-long-dusk", "nila-raman", "foldaway", "ninebore", "oyane", "halfpast", "sundial-house", "grunthaus", "flockdesk", "corvelle", "field-day", "studio-hessian", "tizzone", "ines-varga", "tickle", "proofwell", "ondee", "aperta", "mintwell",
  // Components
  "guided-zoom", "clothesline", "zip-reveal", "layer-lift", "map-menu", "photo-ribbon", "stitch-type", "balloon-type", "shifting-panes", "lookbook", "peel-compare", "image-trail", "lighthouse-footer", "pool-footer", "contact-sheet", "alpine-footer", "night-watch-hero", "harvest-footer", "not-found-stone", "record-crate", "heron-hero", "string-nav", "pull-cord", "whale-footer", "lantern-footer", "hour-fan-hero", "lock-code", "magnet-type", "letter-form", "lenticular-card", "not-found-contour", "sticker-sheet", "service-path", "wall-calendar", "maple-footer", "cloud-footer", "dot-print", "shadow-type",
  // Backgrounds
  "chrome-silk", "ring-caustic", "liquid-chrome", "alpine-chapel", "molten-glass", "steel-ribbon", "firefly-valley", "black-gloss", "dark-bouquet", "petal-light", "marble-coast", "blossom-lake", "chalk-coast", "fogged-window", "cloud-falls", "far-storm",
  // Loaders
  "newtons-cradle", "helix-loader", "morphing-shapes", "cardio-loader", "metronome-loader", "grid-matrix",
];

/** The latest arrivals, newest first. */
const NEWEST = [
  "guided-zoom", "layer-lift", "shifting-panes", "peel-compare", "photo-ribbon", "lookbook",
  "long-pour", "nila-raman", "halfpast", "flockdesk", "ninebore", "studio-hessian", "foldaway", "oyane", "the-long-dusk", "proofwell", "sundial-house", "ines-varga", "grunthaus",
  "lock-code", "wall-calendar", "tape-measure", "kolam-mark", "device-shift", "shy-button", "paper-shredder", "ridge-clock", "clothesline", "zip-reveal", "map-menu", "stitch-type", "balloon-type", "contact-sheet", "record-crate", "string-nav", "pull-cord", "pool-footer", "letter-form", "lenticular-card", "not-found-stone", "sticker-sheet", "magnet-type", "shadow-type", "flap-board", "receipt-builder", "night-watch-hero", "hour-fan-hero", "heron-hero", "dot-print", "lighthouse-footer", "alpine-footer", "harvest-footer", "whale-footer", "lantern-footer", "maple-footer", "cloud-footer",
  "chrome-silk", "ring-caustic", "molten-glass", "black-gloss", "fogged-window", "glass-sash", "firefly-valley", "eruption", "cloud-falls", "far-storm", "chalk-coast", "blossom-lake", "engraved-postcard", "murmuration", "sand-table", "tall-grass", "palm-shadow", "velvet-curtain", "liquid-chrome", "steel-ribbon", "alpine-chapel", "marble-coast", "petal-light", "dark-bouquet", "soft-folds", "light-beams", "light-column", "velvet-glow",
  "tickle", "field-day", "aperta", "ondee", "mintwell", "tizzone", "corvelle", "abyss", "lms", "file-manager", "ai-chat",
];

/** Everything a card in a gallery needs, small enough to send a whole section to the browser. */
export type Entry = {
  name: string;
  title: string;
  owner: Owner;
  kind: string;
  /** Its description and the plain words for it, for the filter. */
  words: string;
  stage: "center" | "fill";
  theme?: import("@/lib/themes").ThemeId;
  /** Needs no package from npm. */
  bare: boolean;
  fresh: boolean;
  /** Place in the "Newest" order. */
  age: number;
};

const place = (list: string[], name: string) => (list.includes(name) ? list.indexOf(name) : list.length);

export const byBest = <T extends { name: string }>(items: T[]) => [...items].sort((a, b) => place(BEST, a.name) - place(BEST, b.name));

export const isFresh = (name: string) => NEWEST.slice(0, 13).includes(name);

export const toEntry = (i: RegistryItem, owner: Owner, kind: string): Entry => ({
  name: i.name,
  title: i.title,
  owner,
  kind,
  words: `${WORDS[i.name] ?? ""} ${(i.meta.tags ?? []).join(" ")} ${i.description}`.toLowerCase(),
  stage: i.meta.stage,
  theme: i.meta.theme,
  bare: i.dependencies.length === 0,
  fresh: isFresh(i.name),
  age: place(NEWEST, i.name),
});
