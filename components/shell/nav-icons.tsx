import { AppWindow, BookOpen, Bookmark, Briefcase, CircleAlert, CloudSun, Coffee, Compass, Flower2, GalleryHorizontalEnd, Gem, Grip, HeartPulse, House, IdCard, LayoutGrid, LoaderCircle, Mountain, PanelBottom, PanelTop, Pointer, Rotate3d, ScrollText, ScanSearch, ShoppingBag, Sofa, SwatchBook, TextCursorInput, Type, Waves, type LucideIcon } from "lucide-react";

/** One icon for every place in the sidebar, by its address. */
const ICONS: Record<string, LucideIcon> = {
  "/": House,
  "/bookmarks": Bookmark,
  "/docs/introduction": BookOpen,
  "/templates": Rotate3d,
  "/components": LayoutGrid,
  "/backgrounds": Waves,
  "/templates/food-and-travel": Coffee,
  "/templates/portfolios": IdCard,
  "/templates/shops": ShoppingBag,
  "/templates/business": Briefcase,
  "/templates/homes": Sofa,
  "/templates/health-and-beauty": HeartPulse,
  "/templates/apps": AppWindow,
  "/components/heroes": PanelTop,
  "/components/features": ScanSearch,
  "/components/type": Type,
  "/components/navigation": Compass,
  "/components/cards": GalleryHorizontalEnd,
  "/components/scroll": ScrollText,
  "/components/interactions": Pointer,
  "/components/forms": TextCursorInput,
  "/components/footers": PanelBottom,
  "/components/not-found": CircleAlert,
  "/backgrounds/places": Mountain,
  "/backgrounds/sky": CloudSun,
  "/backgrounds/metal-and-glass": Gem,
  "/backgrounds/light-and-cloth": Flower2,
  "/backgrounds/dots-and-lines": Grip,
  "/loaders": LoaderCircle,
  "/design": SwatchBook,
};

export function NavIcon({ href, className }: { href: string; className?: string }) {
  const Icon = ICONS[href];
  return Icon ? <Icon aria-hidden strokeWidth={1.6} className={className} /> : null;
}
