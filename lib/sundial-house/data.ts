/** The homes. Sun is the hours of direct light on a clear day in spring, from and to. */
export type Home = { id: string; floor: number; side: "East" | "South" | "West" | "Corner"; rooms: string; size: number; price: string; sun: [number, number]; free: boolean };
export const HOMES: Home[] = [
  { id: "1A", floor: 1, side: "East", rooms: "One bedroom", size: 48, price: "€268,000", sun: [7, 11], free: true },
  { id: "1B", floor: 1, side: "South", rooms: "Two bedrooms", size: 71, price: "€372,000", sun: [10, 16], free: false },
  { id: "1C", floor: 1, side: "West", rooms: "One bedroom", size: 52, price: "€284,000", sun: [14, 19], free: true },
  { id: "2A", floor: 2, side: "East", rooms: "One bedroom", size: 48, price: "€276,000", sun: [6.5, 11.5], free: true },
  { id: "2B", floor: 2, side: "South", rooms: "Two bedrooms", size: 71, price: "€384,000", sun: [9.5, 16.5], free: true },
  { id: "2C", floor: 2, side: "West", rooms: "One bedroom", size: 52, price: "€292,000", sun: [13.5, 19.5], free: false },
  { id: "3A", floor: 3, side: "East", rooms: "Two bedrooms", size: 66, price: "€352,000", sun: [6.5, 12], free: true },
  { id: "3B", floor: 3, side: "South", rooms: "Three bedrooms", size: 94, price: "€498,000", sun: [9, 17], free: true },
  { id: "3C", floor: 3, side: "West", rooms: "One bedroom", size: 52, price: "€301,000", sun: [13, 20], free: true },
  { id: "4A", floor: 4, side: "East", rooms: "Two bedrooms", size: 66, price: "€364,000", sun: [6, 12], free: false },
  { id: "4B", floor: 4, side: "South", rooms: "Three bedrooms", size: 94, price: "€517,000", sun: [9, 17.5], free: true },
  { id: "4C", floor: 4, side: "West", rooms: "One bedroom", size: 52, price: "€312,000", sun: [13, 20], free: true },
  { id: "5A", floor: 5, side: "Corner", rooms: "Three bedrooms", size: 108, price: "€640,000", sun: [6, 15], free: true },
  { id: "5B", floor: 5, side: "Corner", rooms: "Three bedrooms", size: 112, price: "€665,000", sun: [11, 20.5], free: false },
];

export const LINKS = [
  { href: "#homes", label: "Homes" },
  { href: "#house", label: "The house" },
  { href: "#see", label: "Come and see" },
];

/** Film time against the clock. The sun, the page colour and the words all follow this. */
export const HOURS = [[0, 6.4], [0.09, 6.9], [0.3, 9.6], [0.44, 12], [0.58, 14.4], [0.74, 19.1], [0.84, 20.4], [0.92, 22], [1, 22.5]] as const;

export const clock = (h: number) => `${String(Math.floor(h)).padStart(2, "0")}:${String(Math.floor((h % 1) * 60)).padStart(2, "0")}`;
