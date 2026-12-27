import type { RegistryItem } from "@/lib/registry-types";

/** What people come looking for. The listing, the sidebar and the search all follow this order. */
export const PURPOSES: { id: string; title: string; text: string; names: string[] }[] = [
  {
    id: "heroes",
    title: "Heroes",
    text: "The first screen of a page.",
    names: ["night-watch-hero", "hour-fan-hero", "heron-hero", "hero-card-flight", "fan-hero", "mosaic-hero", "hero-split", "hero-centered", "hero-sketch"],
  },
  {
    id: "features",
    title: "Features",
    text: "What it does and how it works.",
    names: ["feature-bento", "feature-tabs", "feature-rows", "tilted-feature-cards", "workflow-grid", "process-steps", "service-path", "service-showcase", "integration-snippet", "compare-table", "sprint-roadmap", "event-cards", "product-card", "rewards-list"],
  },
  {
    id: "scroll",
    title: "Scroll stories",
    text: "Sections that move as you scroll.",
    names: ["scroll-timeline", "journey-timeline", "horizontal-scroll-cards", "sticky-stack", "scene-handover", "card-blur-reveal", "orbit-card-stack", "cert-stack", "card-pile", "parallax-gallery", "scroll-statement", "line-scrub", "cloud-rise", "scroll-reveal-pill"],
  },
  {
    id: "proof",
    title: "Social proof",
    text: "Customers, numbers and the people behind it.",
    names: ["testimonial-marquee", "testimonial-carousel", "testimonial-columns", "testimonial-spotlight", "logo-cloud", "sticker-marquee", "impact-stats", "stair-stats", "team-cards", "avatar-group", "github-heatmap"],
  },
  {
    id: "convert",
    title: "Pricing and sign up",
    text: "Answers, prices and the last nudge.",
    names: ["pricing-cards", "quote-estimator", "faq-accordion", "faq-search", "call-to-action", "cta-banner", "newsletter-reader", "contact-form"],
  },
  {
    id: "footers",
    title: "Footers",
    text: "A good way to end a page.",
    names: ["lantern-footer", "lighthouse-footer", "whale-footer", "maple-footer", "cloud-footer", "harvest-footer", "alpine-footer", "physics-footer", "mega-footer", "wordmark-footer"],
  },
  {
    id: "not-found",
    title: "404 pages",
    text: "For the links that lead nowhere.",
    names: ["not-found-doodle", "not-found-poster", "not-found-dots", "not-found-ascii", "not-found-contour"],
  },
  {
    id: "navigation",
    title: "Navigation",
    text: "Menus, bars and tabs.",
    names: ["morphing-navbar", "mega-menu-navbar", "overlay-menu", "announcement-bar", "command-menu", "dock", "animated-tabs", "floating-socials"],
  },
  {
    id: "media",
    title: "Pictures and video",
    text: "Galleries, sliders and players.",
    names: ["dot-print", "expand-gallery", "perspective-carousel", "drag-carousel", "lightbox-gallery", "card-stack", "image-trail", "image-reveal", "before-after-slider", "spotlight-card", "video-player", "video-dialog", "spot-illustrations", "grid-lines"],
  },
  {
    id: "text",
    title: "Text",
    text: "Words that move, count and stand out.",
    names: ["scroll-text-reveal", "text-scramble", "text-rotator", "text-highlighter", "text-marquee", "velocity-marquee", "number-ticker", "brace-title", "code-tabs"],
  },
  {
    id: "forms",
    title: "Forms and controls",
    text: "Fields, switches and buttons.",
    names: ["multi-step-form", "custom-select", "drop-zone", "auth-modal", "theme-toggle", "like-button", "availability-badge", "countdown-timer"],
  },
  {
    id: "overlays",
    title: "Messages and overlays",
    text: "Things that appear on top of the page.",
    names: ["toast-stack", "cookie-banner", "cart-drawer", "floating-chat", "animated-list", "page-preloader"],
  },
];

/** Components sorted by purpose. Anything not listed yet lands in "More", so a new one can never go missing. */
export function byPurpose(items: RegistryItem[]) {
  const left = new Map(items.map((i) => [i.name, i]));
  const groups = PURPOSES.map(({ names, ...p }) => ({
    ...p,
    items: names.flatMap((n) => {
      const item = left.get(n);
      left.delete(n);
      return item ? [item] : [];
    }),
  }));
  if (left.size) groups.push({ id: "more", title: "More", text: "Everything else.", items: [...left.values()] });
  return groups.filter((g) => g.items.length);
}
