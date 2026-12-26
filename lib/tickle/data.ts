export const LINKS = [
  { href: "#case", label: "Fill a case" },
  { href: "#inside", label: "What’s in it" },
  { href: "#shops", label: "Shops" },
];

/** `back` fills the screen, `word` is the giant type, `soda` is the drink. `can` and `print` are the label. */
export const FLAVOURS = [
  { id: "orange", name: "Blood orange", short: "Orange", text: "Dark, sharp and a little bit bitter.", sugar: "5 g", back: "#ff6a2b", word: "#fff0d6", soda: "#f23a12", can: "#ffb7c9", print: "#e92d12", second: "#ff7a2f" },
  { id: "lime", name: "Lime", short: "Lime", text: "All zest. It makes one eye close.", sugar: "4 g", back: "#bfe534", word: "#0c5a34", soda: "#a5d41c", can: "#0f6a3d", print: "#e4ff7a", second: "#8ed12b" },
  { id: "cherry", name: "Sour cherry", short: "Cherry", text: "Sweet for a second. Then it isn’t.", sugar: "6 g", back: "#ff7f9e", word: "#8f0c30", soda: "#e3144a", can: "#8f0c30", print: "#ffc4d3", second: "#ff4470" },
] as const;
export type Flavour = (typeof FLAVOURS)[number];

export const CASE_SIZE = 12;
export const CASE_PRICE = "€24";

export const INSIDE = [
  { amount: "285 ml", name: "Spring water", text: "From a hill, not a tap." },
  { amount: "40 ml", name: "Pressed fruit", text: "The whole fruit, never a syrup." },
  { amount: "5 g", name: "Cane sugar", text: "About one teaspoon. A cola has nine." },
  { amount: "A pinch", name: "Sea salt", text: "You won’t taste it. You would miss it." },
  { amount: "Too many", name: "Bubbles", text: "We counted once and lost our place." },
];

export const SHOPS = [
  { city: "Lisbon", places: ["Mercado 9", "Loja da Esquina", "Bar Tremoço"] },
  { city: "Antwerp", places: ["Kiosk Zuid", "De Kleine Krat", "Bakkerij Morgen"] },
  { city: "Leeds", places: ["Corner & Sons", "The Pickle Jar", "Station Fridge"] },
];
