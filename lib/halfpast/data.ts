export const LINKS = [
  { href: "#nights", label: "Nights" },
  { href: "#plan", label: "Plan yours" },
  { href: "#ask", label: "Ask us" },
];

/** Film time to the hour of the day. */
export const HOURS = [[0, 17.17], [0.1, 17.3], [0.24, 17.75], [0.36, 18.1], [0.46, 18.5], [0.57, 18.8], [0.66, 19.6], [0.74, 20.3], [0.86, 21.9], [1, 22.5]] as const;
export const clock = (h: number) => { const m = Math.round(h * 60); return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; };

/** What people can add to their night. Times are hours of the day. */
export const EXTRAS = [
  { id: "roof", name: "A roof", from: 14, to: 16.5, color: "#ffb02e", fixed: 2400, each: 9 },
  { id: "dinner", name: "Dinner at one long table", from: 18.5, to: 20.5, color: "#ff5f8f", fixed: 600, each: 58 },
  { id: "band", name: "A band that takes requests", from: 20.5, to: 23.5, color: "#ff7a2e", fixed: 2800, each: 0 },
  { id: "lights", name: "Four hundred bulbs", from: 19.5, to: 24, color: "#ffe08a", fixed: 900, each: 1 },
  { id: "sky", name: "Fireworks", from: 22, to: 22.25, color: "#c98bff", fixed: 3200, each: 0 },
] as const;
