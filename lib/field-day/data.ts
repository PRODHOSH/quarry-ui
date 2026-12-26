export const LINKS = [
  { href: "#build", label: "Build a bunch" },
  { href: "#fridays", label: "Fridays" },
  { href: "#care", label: "Care" },
];

/** `cell` is the place of the stem in flowers.webp, counted left to right and top to bottom. Prices are per stem. */
export const STEMS = [
  { id: "poppy", name: "Poppy", price: 2.5, cell: 0 },
  { id: "peony", name: "Peony", price: 5, cell: 4 },
  { id: "dahlia", name: "Dahlia", price: 3.5, cell: 11 },
  { id: "ranunculus", name: "Ranunculus", price: 3, cell: 2 },
  { id: "tulip", name: "Tulip", price: 2, cell: 6 },
  { id: "cornflower", name: "Cornflower", price: 1.5, cell: 3 },
  { id: "delphinium", name: "Delphinium", price: 4, cell: 7 },
  { id: "cosmos", name: "Cosmos", price: 1.5, cell: 1 },
  { id: "daisy", name: "Daisy", price: 1, cell: 10 },
  { id: "eucalyptus", name: "Eucalyptus", price: 2, cell: 8 },
];
export type StemId = string;

/** What is in the bunch when the page opens, and the most it can hold. */
export const STARTER: StemId[] = ["eucalyptus", "delphinium", "peony", "cornflower", "ranunculus", "cosmos", "dahlia"];
export const MOST = 15;
export const WRAPPING = 4;

export const FRIDAYS = [
  { id: "posy", name: "Posy", stems: "8 stems", text: "For a desk, a bedside or a small kitchen.", price: "€18" },
  { id: "bunch", name: "Bunch", stems: "15 stems", text: "Fills a jug. The one most people take.", price: "€29" },
  { id: "armful", name: "Armful", stems: "30 stems", text: "Needs both arms and your biggest vase.", price: "€52" },
];

export const CARE = [
  { title: "Cut again", text: "Take two centimetres off, at a slant." },
  { title: "Strip the leaves", text: "Nothing green below the water line." },
  { title: "Change the water", text: "Cold and fresh, every second day." },
  { title: "Keep them cool", text: "Away from the sun, the oven and the fruit bowl." },
];

export const euros = (n: number) => `€${n.toFixed(2)}`;
