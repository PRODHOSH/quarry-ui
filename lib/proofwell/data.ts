export const LINKS = [
  { href: "#try", label: "Try it" },
  { href: "#classes", label: "Classes" },
  { href: "#join", label: "First class" },
];

export type Group = { id: string; name: string; for: string; days: string; time: string; seats: number; fee: string; topics: string[] };
export const GROUPS: Group[] = [
  { id: "nine", name: "Start again", for: "Class 9 and 10", days: "Mon, Wed, Fri", time: "17:00 to 18:30", seats: 4, fee: "₹2,400", topics: ["Lines and circles", "Algebra you can see", "Motion and force"] },
  { id: "eleven", name: "Go deeper", for: "Class 11", days: "Tue, Thu, Sat", time: "17:30 to 19:30", seats: 2, fee: "₹3,600", topics: ["Trigonometry", "Limits, slowly", "Mechanics"] },
  { id: "twelve", name: "Finish well", for: "Class 12", days: "Mon to Fri", time: "18:30 to 20:30", seats: 0, fee: "₹4,200", topics: ["Calculus", "Vectors", "Light and current"] },
  { id: "sunday", name: "Doubt desk", for: "Anyone, any chapter", days: "Sunday", time: "10:00 to 13:00", seats: 11, fee: "₹0", topics: ["Bring one page", "Leave when it is clear"] },
];

/** When each line of the proof is drawn, in film time. */
export const DRAW = { base: [0.1, 0.16], arc: [0.175, 0.27], left: [0.33, 0.375], right: [0.385, 0.43], radius: [0.5, 0.545], ticks: [0.555, 0.59], a: [0.625, 0.68], b: [0.69, 0.745], corner: [0.775, 0.795], sum: [0.8, 0.875], rest: [0.885, 0.955] } as const;
