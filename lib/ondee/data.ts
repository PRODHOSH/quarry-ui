import { ASSETS } from "./assets";

export const LINKS = [
  { href: "#services", label: "Services" },
  { href: "#prices", label: "Prices" },
  { href: "#team", label: "Stylists" },
];

export const SERVICES = [
  { id: "colour", name: "Colour", text: "Mixed for you at the chair, painted by hand, and planned so the roots grow out softly.", image: `${ASSETS}/waves.webp`, alt: "Long copper waves seen from behind" },
  { id: "cut", name: "Cut", text: "We look at how it falls when you are not trying, then cut for that.", image: `${ASSETS}/bob.webp`, alt: "A sharp honey blonde bob seen from behind" },
  { id: "curl", name: "Curls", text: "Cut dry, curl by curl, by people who have curls themselves.", image: `${ASSETS}/curls.webp`, alt: "Brown curls past the shoulders seen from behind" },
];

export const LENGTHS = ["Short", "To the shoulder", "Long"] as const;

export type Price = { id: string; name: string; time: string; from: [number, number, number] };
/** Prices for short, shoulder and long hair. */
export const PRICES: Price[] = [
  { id: "cut", name: "Cut and finish", time: "60 min", from: [58, 68, 78] },
  { id: "curl", name: "Dry curl cut", time: "90 min", from: [74, 86, 98] },
  { id: "gloss", name: "Gloss", time: "45 min", from: [45, 55, 65] },
  { id: "roots", name: "Root colour", time: "90 min", from: [72, 72, 80] },
  { id: "balayage", name: "Hand-painted lights", time: "3 h", from: [165, 195, 230] },
  { id: "blowout", name: "Wash and blow-dry", time: "45 min", from: [38, 44, 52] },
];

export const TEAM = [
  { name: "Noor", does: "Curls and coils", days: "Tuesday to Friday", swatch: ["#1d0c08", "#6b3522"] },
  { name: "Mathilde", does: "Copper and red", days: "Tuesday to Saturday", swatch: ["#6d1d08", "#e07a3a"] },
  { name: "Ines", does: "Blonde, painted by hand", days: "Wednesday to Saturday", swatch: ["#8a5c2e", "#f3d6a2"] },
  { name: "Jun", does: "Short cuts and fringes", days: "Thursday to Sunday", swatch: ["#17100f", "#4a3b3a"] },
  { name: "Odile", does: "Grey, and growing it out", days: "Tuesday to Thursday", swatch: ["#6e6a6a", "#d9d4d0"] },
];
