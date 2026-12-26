import { ASSETS } from "./assets";

export const LINKS = [
  { href: "#menu", label: "Menu" },
  { href: "#oven", label: "The oven" },
  { href: "#visit", label: "Visit" },
];

/** The four colours of the table. `ink` is what reads on top of each. */
export const TABLE = {
  tomato: { cloth: "#c42f1c", ink: "#fdf0da" },
  mustard: { cloth: "#eeb03c", ink: "#2a120a" },
  basil: { cloth: "#1d5535", ink: "#fdf0da" },
  cream: { cloth: "#f6e3c3", ink: "#a32313" },
} as const;

export type Plate = { id: string; word: string; name: string; text: string; price: number; image: string; cloth: keyof typeof TABLE };

/** The plates on the table in the film, in order. `word` is painted on the cloth. */
export const PLATES: Plate[] = [
  { id: "margherita", word: "Margherita", name: "Margherita", text: "San Marzano, fior di latte, basil. The one we are judged by.", price: 11, image: `${ASSETS}/margherita.webp`, cloth: "tomato" },
  { id: "spaghetti", word: "Pomodoro", name: "Spaghetti al pomodoro", text: "Four hours of tomato, one minute of spaghetti.", price: 13, image: `${ASSETS}/spaghetti.webp`, cloth: "mustard" },
  { id: "burrata", word: "Burrata", name: "Burrata e pomodori", text: "Cold burrata, warm tomatoes, a lot of good oil.", price: 14, image: `${ASSETS}/burrata.webp`, cloth: "basil" },
  { id: "gnocchi", word: "Gnocchi", name: "Gnocchi al pesto", text: "Rolled by hand at three, usually gone by nine.", price: 15, image: `${ASSETS}/gnocchi.webp`, cloth: "tomato" },
  { id: "lasagne", word: "Lasagne", name: "Lasagne della nonna", text: "Ask for the corner piece.", price: 16, image: `${ASSETS}/lasagne.webp`, cloth: "cream" },
  { id: "calamari", word: "Calamari", name: "Calamari e zucchine", text: "Fried to order, salted once, eaten with your fingers.", price: 15, image: `${ASSETS}/calamari.webp`, cloth: "basil" },
  { id: "tiramisu", word: "Tiramisù", name: "Tiramisù", text: "One bowl, two spoons.", price: 8, image: `${ASSETS}/tiramisu.webp`, cloth: "mustard" },
];

/** Film time (0 to 1) at which the film leaves the oven and lands on the table, and how long each plate gets. */
export const LAND = 0.5;
export const STEP = (1 - LAND - 0.04) / PLATES.length;
/** Film time at which plate `i` sits in the middle. */
export const plateAt = (i: number) => LAND + 0.035 + STEP * (i + 0.5);

export type Dish = { id: string; name: string; text: string; price: number; veg?: boolean };

export const MENU: { title: string; dishes: Dish[] }[] = [
  {
    title: "Pizza",
    dishes: [
      { id: "margherita", name: "Margherita", text: "San Marzano, fior di latte, basil", price: 11, veg: true },
      { id: "marinara", name: "Marinara", text: "Tomato, garlic, oregano, no cheese", price: 9, veg: true },
      { id: "diavola", name: "Diavola", text: "Spicy salame, chilli oil, honey", price: 14 },
      { id: "ortolana", name: "Ortolana", text: "Grilled courgette, aubergine, smoked scamorza", price: 13, veg: true },
      { id: "salsiccia", name: "Salsiccia e friarielli", text: "Sausage, bitter greens, provola", price: 15 },
    ],
  },
  {
    title: "Pasta",
    dishes: [
      { id: "spaghetti", name: "Spaghetti al pomodoro", text: "Slow tomato, basil, parmesan", price: 13, veg: true },
      { id: "gnocchi", name: "Gnocchi al pesto", text: "Hand rolled, pine nuts", price: 15, veg: true },
      { id: "lasagne", name: "Lasagne della nonna", text: "Beef ragù, béchamel", price: 16 },
    ],
  },
  {
    title: "To share",
    dishes: [
      { id: "burrata", name: "Burrata e pomodori", text: "Heirloom tomatoes, olive oil", price: 14, veg: true },
      { id: "calamari", name: "Calamari e zucchine", text: "Fried to order, lemon", price: 15 },
      { id: "tiramisu", name: "Tiramisù", text: "Mascarpone, espresso, cocoa", price: 8, veg: true },
    ],
  },
];

export const HOURS = [
  ["Tuesday to Thursday", "18:00 to 23:00"],
  ["Friday and Saturday", "12:00 to midnight"],
  ["Sunday", "12:00 to 22:00"],
  ["Monday", "The oven rests"],
];
