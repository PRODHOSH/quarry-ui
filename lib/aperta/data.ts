export const LINKS = [
  { href: "#sight", label: "How others see" },
  { href: "#exam", label: "The exam" },
  { href: "#prices", label: "Prices" },
];

/** Ways of seeing for the picture you can wipe. `filter` is plain CSS; `ghost` doubles the image. */
export const SIGHT = [
  { id: "near", name: "Short-sighted", text: "Everything past arm’s length turns soft. It is the most common reason people come to us, and the easiest to fix.", filter: "blur(9px)", ghost: 0, fix: "Glasses or contact lenses" },
  { id: "astigmatism", name: "Astigmatism", text: "The front of the eye is curved like a spoon, so edges double and street lights grow long tails.", filter: "blur(2.5px)", ghost: 16, fix: "Glasses, contact lenses or laser" },
  { id: "cataract", name: "Cataract", text: "The lens inside the eye goes cloudy over the years. Colours yellow and sunlight turns to glare.", filter: "blur(5px) sepia(.5) brightness(1.22) contrast(.62)", ghost: 0, fix: "A fifteen-minute operation" },
] as const;

export const EXAM = [
  { time: "8 min", title: "Outside", text: "Lids, tears, and the clear dome at the front." },
  { time: "12 min", title: "Focus", text: "Lens by lens, until you stop hesitating." },
  { time: "5 min", title: "Pressure", text: "A soft touch, no puff of air." },
  { time: "10 min", title: "Inside", text: "A wide photo of the back of each eye, looked at together." },
  { time: "5 min", title: "Plan", text: "What we saw, what to do, and when to come back." },
];

export const PRICES = [
  { id: "exam", name: "Full eye exam", text: "Forty minutes, photos included", price: "€65" },
  { id: "child", name: "Children’s exam", text: "Up to sixteen", price: "Free" },
  { id: "contacts", name: "Contact lens fitting", text: "With two weeks of trial lenses", price: "€45" },
  { id: "glasses", name: "Glasses", text: "Frame and thin lenses, ready in a week", price: "from €140" },
  { id: "cataract", name: "Cataract operation", text: "Per eye, with all visits after", price: "€1,950" },
];

export const CLINICS = ["Harbour Street", "Old Observatory", "Station Square"];
