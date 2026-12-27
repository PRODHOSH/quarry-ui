/** Everything an owner changes: the lifts in the film, classes, prices and hours. */

export type Plate = { kg: number; color: string; ink: string; size: number; thick: number };
/** Real plate sizes. Size is the radius in metres, thick is the width on the bar. */
export const PLATES: Plate[] = [
  { kg: 25, color: "#d8301f", ink: "#fff4ee", size: 0.225, thick: 0.062 },
  { kg: 20, color: "#2146d4", ink: "#f1f4ff", size: 0.225, thick: 0.054 },
  { kg: 15, color: "#f4f1e6", ink: "#15150f", size: 0.225, thick: 0.046 },
  { kg: 10, color: "#15150f", ink: "#dff42e", size: 0.225, thick: 0.04 },
  { kg: 5, color: "#f4f1e6", ink: "#15150f", size: 0.115, thick: 0.028 },
  { kg: 2.5, color: "#d8301f", ink: "#fff4ee", size: 0.098, thick: 0.022 },
];
export const BAR_KG = 20;

/** Each stop in the film adds one plate to each side. The number is the whole bar. */
export const STOPS = [
  { kg: 20, when: "Week one", text: "Just the bar. Nobody is watching. Everybody started here." },
  { kg: 40, when: "Week three", text: "First plates. You learn to breathe before you pull." },
  { kg: 70, when: "Month three", text: "You stop asking which one is the deadlift." },
  { kg: 110, when: "Month nine", text: "Strangers move their bags out of the way." },
  { kg: 160, when: "Year two", text: "You carry the sofa up yourself, for fun." },
] as const;
/** Which plate (by weight) goes on at each stop after the first. */
export const ADDS = [10, 15, 20, 25];

/** Film time. Words, camera and plates all read these. */
export const LOAD = 0.1;
export const STEP = 0.115;
export const LIFT = 0.62;
export const DROP = 0.8;

export const LINKS = [
  { href: "#week", label: "Classes" },
  { href: "#load", label: "Load a bar" },
  { href: "#join", label: "Join" },
];

export const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
export type Session = { time: string; name: string; coach: string; left: number; level: "New" | "Any" | "Strong" };
export const WEEK: Record<(typeof DAYS)[number], Session[]> = {
  Mon: [
    { time: "06:30", name: "Barbell for beginners", coach: "Oona", left: 4, level: "New" },
    { time: "12:15", name: "Lunch deadlifts", coach: "Dov", left: 2, level: "Any" },
    { time: "18:00", name: "Squat night", coach: "Marta", left: 0, level: "Strong" },
    { time: "19:30", name: "Kettlebells", coach: "Oona", left: 7, level: "Any" },
  ],
  Tue: [
    { time: "07:00", name: "Press and pull", coach: "Dov", left: 5, level: "Any" },
    { time: "17:30", name: "Barbell for beginners", coach: "Marta", left: 3, level: "New" },
    { time: "19:00", name: "Snatch school", coach: "Ife", left: 1, level: "Strong" },
  ],
  Wed: [
    { time: "06:30", name: "Kettlebells", coach: "Oona", left: 6, level: "Any" },
    { time: "18:00", name: "Deadlift night", coach: "Dov", left: 2, level: "Strong" },
    { time: "19:30", name: "Strong over fifty", coach: "Marta", left: 5, level: "New" },
  ],
  Thu: [
    { time: "07:00", name: "Press and pull", coach: "Ife", left: 8, level: "Any" },
    { time: "12:15", name: "Lunch squats", coach: "Marta", left: 4, level: "Any" },
    { time: "18:30", name: "Snatch school", coach: "Ife", left: 0, level: "Strong" },
  ],
  Fri: [
    { time: "06:30", name: "Barbell for beginners", coach: "Oona", left: 5, level: "New" },
    { time: "18:00", name: "Friday heavy singles", coach: "Everyone", left: 3, level: "Strong" },
  ],
  Sat: [
    { time: "09:00", name: "Open floor and coffee", coach: "Dov", left: 12, level: "Any" },
    { time: "11:00", name: "Strong over fifty", coach: "Marta", left: 6, level: "New" },
  ],
};

export const PRICES = [
  { name: "One session", price: "€14", text: "Any class, any day. Shoes and chalk are on us." },
  { name: "Twice a week", price: "€62", per: "a month", text: "Eight classes, plus the open floor on Saturdays." },
  { name: "The key", price: "€89", per: "a month", text: "Every class, and the door code. Come at five in the morning if you like." },
];
