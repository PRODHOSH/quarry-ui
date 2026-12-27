/** The photographs, in the order they are printed. Names, places and prices all live here. */
export type Print = { id: string; name: string; place: string; hour: string; frame: string; alt: string };
export const PRINTS: Print[] = [
  { id: "baker", name: "First dough", place: "Bakery on Orsolya Street", hour: "04:10", frame: "7A", alt: "A baker's hands throwing flour over dough under one bare bulb" },
  { id: "boat", name: "Silver", place: "North harbour", hour: "02:35", frame: "12", alt: "A fisherman hauling a net of silver fish while gulls circle above the boat" },
  { id: "swimmer", name: "Nobody else in", place: "The quarry lake", hour: "00:50", frame: "19A", alt: "A lone swimmer seen from above in black water, with rings spreading out" },
  { id: "platform", name: "Last lamp", place: "Platform two", hour: "03:22", frame: "23", alt: "An empty railway platform in fog with a row of lamps" },
  { id: "horse", name: "Truck lights", place: "Forest road", hour: "05:05", frame: "28A", alt: "A dark horse standing in falling snow, lit by headlights" },
  { id: "stairs", name: "After the show", place: "The old theatre", hour: "01:40", frame: "34", alt: "A spiral staircase seen from the top, with a cleaner far below" },
];

/** The first three develop in the tray. */
export const TRAY = 3;
export const START = 0.1;
export const STEP = 0.145;
/** The moment the door opens and daylight comes in. */
export const DOOR = START + STEP * TRAY + 0.015;
/** When the camera reaches the drying line. */
export const LINE = 0.71;

export const LINKS = [
  { href: "#sheet", label: "Contact sheet" },
  { href: "#hire", label: "Work with me" },
  { href: "#write", label: "Write" },
];

export const WORK = [
  { name: "One night", price: "from €900", text: "I follow one person or one place from dusk to dawn. You get twelve finished photographs and the contact sheet." },
  { name: "A longer story", price: "from €3,800", text: "Five nights or more, for magazines, books and people who care how something is made." },
  { name: "A print for your wall", price: "€240", text: "Hand printed by me on fibre paper, 40 by 30 centimetres, signed on the back in pencil." },
];
