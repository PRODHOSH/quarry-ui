export const LINKS = [
  { href: "#pieces", label: "Pieces" },
  { href: "#cloth", label: "The cloth" },
  { href: "#order", label: "Order" },
];

export type Piece = { id: string; name: string; cloth: string; price: number; sheet: 1 | 2; cell: number; sizes: readonly string[] };
const ALL = ["34", "36", "38", "40", "42"] as const;
/** `sheet` and `cell` say where the cut-out sits in the two picture sheets (three across, two down). */
export const PIECES: Piece[] = [
  { id: "slip", name: "Slip dress", cloth: "Bordeaux satin", price: 340, sheet: 1, cell: 0, sizes: ALL },
  { id: "coat", name: "Belted coat", cloth: "Ivory wool", price: 690, sheet: 1, cell: 1, sizes: ALL },
  { id: "bow", name: "Bow blouse", cloth: "Rose satin", price: 260, sheet: 1, cell: 2, sizes: ["34", "36", "40"] },
  { id: "wide", name: "Wide trousers", cloth: "Ink crêpe", price: 290, sheet: 1, cell: 3, sizes: ALL },
  { id: "pleat", name: "Pleated skirt", cloth: "Bordeaux satin", price: 280, sheet: 1, cell: 4, sizes: ["36", "38", "40", "42"] },
  { id: "shell", name: "Knit shell", cloth: "Ivory silk knit", price: 180, sheet: 1, cell: 5, sizes: ALL },
  { id: "jacket", name: "Long blazer", cloth: "Ink crêpe", price: 520, sheet: 2, cell: 0, sizes: ALL },
  { id: "sixty", name: "Sixty pleats", cloth: "Rose satin", price: 480, sheet: 2, cell: 1, sizes: ["34", "36", "38"] },
  { id: "halter", name: "Halter suit", cloth: "Ivory satin", price: 430, sheet: 2, cell: 2, sizes: ALL },
];

/** The cutting plan for nine metres of satin: which pattern piece belongs to which garment. Units are centimetres. */
export const PLAN = [
  { of: "slip", name: "Slip dress", metres: 2.4, d: ["M4 6L58 6Q66 34 60 66L70 134L-0 134Q6 66 2 40Z", "M76 4Q100 30 126 4L134 66L146 134L74 134L82 66Z"] },
  { of: "bow", name: "Bow blouse", metres: 1.7, d: ["M152 5L200 5Q196 22 206 34L204 72L150 72Z", "M212 5L262 5L266 72L210 72Q214 40 212 5Z", "M152 78L268 78L268 90L152 90Z"] },
  { of: "pleat", name: "Pleated skirt", metres: 2.1, d: ["M152 96L268 96L268 134L152 134Z", "M274 4L352 4L352 60L274 60Z"] },
  { of: "sixty", name: "Sixty pleats", metres: 2.5, d: ["M274 66L394 66L394 134L274 134Z", "M358 4Q372 16 392 4L400 60L356 60Z", "M406 4Q430 12 452 4L446 64L408 64Z", "M400 70L452 70L456 134L400 134Z"] },
  { of: "scarf", name: "Scarf, from what is left", metres: 0.2, d: ["M460 4L478 4L478 134L462 134Z"] },
] as const;

/** Film time for the three cuts: chalk from and to, cut from and to, then when the garment leaves. */
export const CUTS = [
  { chalk: [0.05, 0.115], cut: [0.105, 0.265], leave: [0.355, 0.44] },
  { chalk: [0.375, 0.435], cut: [0.425, 0.545], leave: [0.62, 0.7] },
  { chalk: [0.635, 0.69], cut: [0.68, 0.79], leave: [2, 3] },
] as const;
