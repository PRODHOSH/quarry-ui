export const LINKS = [
  { href: "#work", label: "Things" },
  { href: "#stickers", label: "Stickers" },
  { href: "#hello", label: "Hello" },
];

/** Twelve stickers on two sheets, three across and two down. `at` is the place on the lid, from the middle, in lid widths. */
export const STICKERS = [
  { name: "Pigeon with headphones", sheet: 1, cell: 0, at: [-0.33, 0.13], size: 0.27, turn: -8 },
  { name: "Soldering iron", sheet: 1, cell: 1, at: [0.34, 0.17], size: 0.25, turn: 12 },
  { name: "Filter coffee", sheet: 1, cell: 2, at: [0.08, 0.16], size: 0.22, turn: 5 },
  { name: "Small robot", sheet: 1, cell: 3, at: [-0.11, -0.14], size: 0.27, turn: 4 },
  { name: "Banana with a plug", sheet: 1, cell: 4, at: [0.37, -0.1], size: 0.23, turn: -14 },
  { name: "Cassette", sheet: 1, cell: 5, at: [0.14, -0.16], size: 0.25, turn: 7 },
  { name: "Cat asleep on a circuit board", sheet: 2, cell: 0, at: [-0.35, -0.13], size: 0.26, turn: 9 },
  { name: "Paper rocket", sheet: 2, cell: 1, at: [-0.12, 0.17], size: 0.24, turn: 10 },
  { name: "Auto rickshaw", sheet: 2, cell: 2, at: [0.22, 0.03], size: 0.21, turn: -6 },
  { name: "Sun with glasses", sheet: 2, cell: 3, at: [0.02, 0.0], size: 0.18, turn: 8 },
  { name: "Hand with a wrench", sheet: 2, cell: 4, at: [-0.22, 0.0], size: 0.18, turn: -11 },
  { name: "Graduate cactus", sheet: 2, cell: 5, at: [0.41, 0.03], size: 0.15, turn: 6 },
] as const;

export const THINGS = [
  { id: "robot", name: "Crumb", line: "A robot that follows me around and stops when I am sad.", made: "ESP32, one camera, two motors from a dead printer", took: "Four months", broke: "It also follows the postman.", back: "#f01a16", ink: "#ffffff" },
  { id: "plant", name: "Basil", line: "A yoghurt pot that smiles when the soil is wet and sulks when it is not.", made: "RP2040, a tiny round display, one basil plant", took: "A weekend", broke: "I am on my third basil plant.", back: "#0143cb", ink: "#ffffff" },
  { id: "bus", name: "Is it late?", line: "One button. It tells you if the 47 is late, so you can finish your tea.", made: "LED matrix, open timetable data, a printed case", took: "Six weeks", broke: "Nothing. The answer is always yes.", back: "#fdcf03", ink: "#1c1033" },
] as const;

/** What appears on the laptop screen, one letter at a time. */
export const TERMINAL = ["$ whoami", "nila, 20, smells of solder", "", "$ ls things", "robot   plant   bus", "toaster_DO_NOT_PLUG_IN", "", "$ ./beep", "beep"] as const;
