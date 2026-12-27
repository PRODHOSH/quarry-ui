export const LINKS = [
  { href: "#inbox", label: "Try it" },
  { href: "#price", label: "Price" },
  { href: "#start", label: "Start" },
];

/** The six kinds of question. The counts add up to 9,000, and the film stacks exactly that many slips. */
export const KINDS = [
  { id: "where", name: "Where is my order?", count: 3060, color: "#ff5138", dark: false, answer: "It left us on Tuesday and is with the courier now. Here is your live link: [tracking]. If it has not moved by Friday, write back and we send a new one.", asks: [["Mina", "Where is my order?"], ["Tobias", "hello?? order 4471, where is it"], ["Grandma Ruth", "Has my parcel been stolen"], ["Kai", "tracking says nothing since monday"]] },
  { id: "return", name: "Can I send it back?", count: 1980, color: "#ffc21a", dark: false, answer: "Yes, for 60 days, worn or not. Print nothing: show the code [return code] at any post office and they do the rest.", asks: [["Pia", "Too small. Can I return it?"], ["Samir", "how do i send this back"], ["Lotte", "I lost the box, is that ok"], ["Ben", "return label pls"]] },
  { id: "size", name: "Which size am I?", count: 1440, color: "#2148e0", dark: true, answer: "If you are between two sizes, take the bigger one. If it is wrong, the swap is free: [size guide].", asks: [["Joana", "I am between M and L"], ["Dev", "do these run small?"], ["Emre", "size for 42 feet, wide"], ["Anouk", "Is it stretchy"]] },
  { id: "code", name: "My code does not work", count: 1080, color: "#13885a", dark: true, answer: "Sorry about that. We put the discount on your order by hand, so there is nothing left to do: [amount] is on its way back to you.", asks: [["Leo", "code SPRING says invalid"], ["Marta", "The discount is gone??"], ["Oli", "voucher not working"], ["Yuki", "Can I use two codes"]] },
  { id: "address", name: "Wrong address", count: 900, color: "#ff9ec6", dark: false, answer: "Caught it in time. Your parcel now goes to [new address].", asks: [["Noor", "I typed my old address"], ["Greta", "please send it to my work"], ["Ivo", "Wrong house number!!"], ["Sana", "we moved last week"]] },
  { id: "thanks", name: "Just saying thanks", count: 540, color: "#0d1b3d", dark: true, answer: "You made our morning. We printed this and put it on the wall.", asks: [["Hugo", "My dad loves it. Thank you"], ["Carla", "best socks of my life"], ["Femi", "Nothing wrong, just happy"], ["Ada", "you guys are great"]] },
] as const;

/** Four by six cells on one sheet: four messages for each kind. */
export const SHEET = { cols: 4, rows: 6, w: 512, h: 320 } as const;
/** Where the stacks stand on the desk: three across on a wide screen, two across on a phone. */
export const spots = (upright: boolean) => KINDS.map((_, i): readonly [number, number] => (upright ? [((i % 2) - 0.5) * 2.7, (Math.floor(i / 2) - 1) * 2.9] : [((i % 3) - 1) * 3.1, (Math.floor(i / 3) - 0.5) * 3.0]));
export const TALLEST = 3.3;
