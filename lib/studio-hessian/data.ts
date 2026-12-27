export const LINKS = [
  { href: "#materials", label: "Materials" },
  { href: "#homes", label: "Homes" },
  { href: "#start", label: "Start" },
];

export type Swatch = { id: string; name: string; color: string };
export const SOFAS: Swatch[] = [
  { id: "rust", name: "Rust", color: "#a8431b" },
  { id: "olive", name: "Olive", color: "#5d6330" },
  { id: "plum", name: "Plum", color: "#5a2438" },
  { id: "oat", name: "Oat", color: "#cbb892" },
];
export const TILES: Swatch[] = [
  { id: "green", name: "Bottle", color: "#33491a" },
  { id: "milk", name: "Milk", color: "#d8cfb8" },
  { id: "blue", name: "Harbour", color: "#1e4358" },
  { id: "ox", name: "Oxblood", color: "#5c1a16" },
];

/** What the visitor picked. The page writes it, the 3D room listens. */
const picked = { sofa: SOFAS[0].color, tile: TILES[0].color };
const listeners = new Set<() => void>();
export const choice = {
  get: () => picked,
  set(part: Partial<typeof picked>) { Object.assign(picked, part); listeners.forEach((f) => f()); },
  watch(f: () => void) { listeners.add(f); return () => { listeners.delete(f); }; },
};

export const MATERIALS = [
  { id: "oak", name: "Oak blocks", from: "Sawn eighty kilometres away", text: "Laid in herringbone, oiled twice, never varnished. Scratches are allowed.", life: 90, price: "€94" },
  { id: "tile", name: "Glazed tile", from: "Pressed by hand", text: "No two catch the light the same way. We set them without spacers.", life: 70, price: "€138" },
  { id: "linen", name: "Heavy linen", from: "Woven and washed once", text: "It creases on the first day and looks better for it by the tenth.", life: 15, price: "€72" },
  { id: "marble", name: "Plum marble", from: "One quarry, one vein", text: "We choose the slab with you, then draw the table around it.", life: 200, price: "€310" },
  { id: "boucle", name: "Wool bouclé", from: "Undyed", text: "For the chair everybody fights over.", life: 20, price: "€88" },
] as const;
