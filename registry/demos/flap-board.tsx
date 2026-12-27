"use client";

import type { ComponentProps } from "react";
import { FlapBoard } from "../quarry/flap-board";

const PAGES = [
  [
    "TIME  TO            GATE",
    "09:15 THE MOON        B4",
    "09:40 LAST SUMMER     A1",
    "10:05 GRANDMA'S     *SOON*",
    "10:30 FURTHER NORTH   C7",
    "11:00 BACK TO BED   *LATE*",
  ],
  ["", "   NOTHING IS LATE.", "     *EVERYTHING IS*", "      ON ITS WAY.", "", ""],
  [
    "TIME  TO            GATE",
    "12:20 THE SEASIDE     A2",
    "12:45 SOMEWHERE ELSE  B9",
    "13:10 YOUR DESK     *LAST*",
    "13:35 MARS, VIA LEEDS C1",
    "14:00 HOME          *SOON*",
  ],
];

export default function Demo(props: Partial<ComponentProps<typeof FlapBoard>>) {
  return (
    <div className="grid min-h-[36rem] w-full self-stretch place-items-center bg-[#e4572e] px-[4cqw] py-[clamp(2.5rem,7cqw,6rem)]">
      <FlapBoard pages={PAGES} className="max-w-6xl font-[family-name:var(--font-oswald,var(--font-anton))]" {...props} />
    </div>
  );
}
