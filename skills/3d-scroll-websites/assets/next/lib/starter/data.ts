/** Everything the owner may want to change. A made-up salon, so replace all of it. */
export const LINKS = [{ href: "#prices", label: "Prices" }, { href: "#book", label: "Book" }];

export const LENGTHS = ["Short", "Shoulder", "Long"] as const;

/** Prices for short, shoulder and long hair. */
export const PRICES = [
  { name: "Cut and finish", time: "60 minutes", from: [58, 68, 78] },
  { name: "Dry curl cut", time: "90 minutes", from: [74, 86, 98] },
  { name: "Hand-painted lights", time: "3 hours", from: [165, 195, 230] },
  { name: "Wash and blow-dry", time: "45 minutes", from: [38, 44, 52] },
];
