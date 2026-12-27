export const LINKS = [
  { href: "#warm", label: "Warm now" },
  { href: "#pour", label: "Pour one" },
  { href: "#table", label: "A table" },
];

/** Six pastries on one picture sheet, three across and two down. */
export const PASTRY = [
  { cell: 0, name: "Butter croissant", price: 3.4, out: "07:10", back: "#f2c14b" },
  { cell: 1, name: "Cardamom knot", price: 3.9, out: "07:40", back: "#f3a7a0" },
  { cell: 2, name: "Almond tart", price: 4.6, out: "08:15", back: "#f6ead2" },
  { cell: 3, name: "Salted cookie", price: 2.9, out: "10:00", back: "#f3a7a0" },
  { cell: 4, name: "Banana bread, buttered", price: 3.6, out: "08:30", back: "#f6ead2" },
  { cell: 5, name: "Cinnamon coil", price: 3.8, out: "09:05", back: "#f2c14b" },
] as const;

export const HOURS = [["Monday", "We sleep"], ["Tuesday to Friday", "07:00 to 17:00"], ["Saturday", "08:00 to 18:00"], ["Sunday", "08:00, until the buns run out"]] as const;
