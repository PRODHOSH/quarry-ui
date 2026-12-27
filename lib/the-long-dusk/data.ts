export const LINKS = [
  { href: "#day", label: "A day here" },
  { href: "#rooms", label: "Rooms" },
  { href: "#stay", label: "Book" },
];

/** Film time against the clock. */
export const HOURS = [[0, 5.8], [0.12, 6.6], [0.3, 12], [0.4, 14], [0.56, 19.6], [0.64, 20.4], [0.78, 22], [1, 22.4]] as const;

export const DAY = [
  { at: 6, picture: "dawn", name: "Before anyone", text: "The water is flat and the kitchen light is on. Coffee waits on the wall by the boats." },
  { at: 9, picture: "dawn", name: "Long breakfast", text: "Figs from the garden, bread from Vesna. Served until the last person comes down." },
  { at: 12, picture: "noon", name: "Shutters closed", text: "Too hot to do anything well. The stone rooms stay at twenty degrees without a machine." },
  { at: 15, picture: "noon", name: "Swim", text: "Eleven steps from the door to the sea. Towels hang by the ladder." },
  { at: 18, picture: "dusk", name: "The long dusk", text: "It takes almost two hours here. We do nothing else at this time and suggest you don't either." },
  { at: 21, picture: "night", name: "Lamps", text: "Dinner is one table for everybody, or a tray in your room if you would rather." },
] as const;

export type Room = { id: string; name: string; sleeps: string; size: string; price: number; note: string; left: number };
export const ROOMS: Room[] = [
  { id: "boat", name: "Boat room", sleeps: "For two", size: "24 m²", price: 190, note: "On the quay. You hear the ropes at night.", left: 2 },
  { id: "arch", name: "Arch room", sleeps: "For two", size: "31 m²", price: 240, note: "Vaulted ceiling and a door that opens onto the sea.", left: 1 },
  { id: "lemon", name: "Lemon room", sleeps: "For three", size: "38 m²", price: 290, note: "First terrace, under the lemon trees. Shade until four.", left: 3 },
  { id: "roof", name: "Roof room", sleeps: "For two", size: "44 m²", price: 360, note: "The only one with the whole sky. Forty steps up.", left: 0 },
];
