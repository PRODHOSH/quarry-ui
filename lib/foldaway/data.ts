export const LINKS = [
  { href: "#trips", label: "Trips" },
  { href: "#card", label: "Make a card" },
  { href: "#go", label: "Come along" },
];

export type Place = "island" | "mountain" | "desert";
export const TRIPS: { id: Place; name: string; when: string; days: number; price: number; left: number; text: string; plan: readonly string[] }[] = [
  { id: "island", name: "The lighthouse week", when: "May to September", days: 7, price: 890, left: 4, text: "Sleep under the lamp, sail to lunch, and learn to read the wind from a man called Stavros.", plan: ["Boat from the mainland, bags go by donkey", "Two days of sailing, nobody has to steer", "Swim at the cove where the dolphins eat"] },
  { id: "mountain", name: "Above the trees", when: "December to April", days: 6, price: 1040, left: 2, text: "A wooden house, a red cable car, and a goat who thinks the path is his. Soup every evening.", plan: ["Last car up at four, then it is only us", "Snowshoes to the ridge and back by lunch", "Bread day with the people next door"] },
  { id: "desert", name: "Lamps and tea", when: "October to March", days: 8, price: 970, left: 6, text: "Walk when it is cool, rest when it is not. The best hour is the one after the sun has gone.", plan: ["Old town first, to get properly lost", "Three slow days with the camels", "A balloon at dawn, if the wind says yes"] },
];

/** Film time for the two page turns. */
export const TURNS = [[0.25, 0.37], [0.55, 0.67]] as const;
