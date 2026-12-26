import { ASSETS } from "./assets";

export const LINKS = [
  { href: "#cabins", label: "Cabins" },
  { href: "#timetable", label: "Timetable" },
  { href: "#on-board", label: "On board" },
];

export type Cabin = { id: string; name: string; price: number; sleeps: number; note: string; image: string; alt: string };

export const CABINS: Cabin[] = [
  { id: "single", name: "The Single", price: 189, sleeps: 1, note: "One berth, one lamp, one window on the forest side.", image: `${ASSETS}/cabin-single.webp`, alt: "A narrow walnut cabin with one made-up berth and a green wool blanket" },
  { id: "double", name: "The Double", price: 264, sleeps: 2, note: "Two bunks, a brass ladder and a washbasin that folds away.", image: `${ASSETS}/cabin-double.webp`, alt: "A two-berth cabin with burgundy blankets, a brass ladder and a small washbasin" },
  { id: "suite", name: "The Suite", price: 495, sleeps: 2, note: "A full bed, an armchair and tea set down at your door.", image: `${ASSETS}/cabin-suite.webp`, alt: "A wide double bed with a midnight blue headboard beside a window with moonlit mountains" },
];

export type Stop = { place: string; time: string; note: string; minutes: number };

/** `minutes` counts from 21:00, so the line in the film and this table always agree. */
export const SOUTH: Stop[] = [
  { place: "Zürich", time: "21:04", note: "Boarding from 20:30", minutes: 4 },
  { place: "Arlberg", time: "23:02", note: "Lounge open until two", minutes: 122 },
  { place: "Villach", time: "01:28", note: "Quiet stop, lights low", minutes: 268 },
  { place: "Udine", time: "05:25", note: "Coffee from here on", minutes: 505 },
  { place: "Trieste", time: "07:32", note: "Breakfast by the water", minutes: 632 },
];

export const NORTH: Omit<Stop, "minutes">[] = [
  { place: "Trieste", time: "20:48", note: "Boarding from 20:15" },
  { place: "Udine", time: "22:51", note: "Dinner is served" },
  { place: "Villach", time: "02:40", note: "Quiet stop, lights low" },
  { place: "Arlberg", time: "05:12", note: "First light on the pass" },
  { place: "Zürich", time: "07:16", note: "Breakfast before you leave" },
];

export const ON_BOARD = [
  { title: "Dinner", text: "Three courses in the dining car, two sittings, at 21:30 and 23:15. It is part of the fare." },
  { title: "Bedding", text: "Linen sheets and a wool blanket. The steward makes the berth up while you eat." },
  { title: "Luggage", text: "Two cases each. Skis and bicycles travel in the last van, so book them with your cabin." },
  { title: "Dogs", text: "Welcome in the Double and the Suite. We keep a water bowl at every door." },
];
