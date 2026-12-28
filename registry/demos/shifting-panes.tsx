"use client";

import type { ComponentProps } from "react";
import { ShiftingPanes } from "../quarry/shifting-panes";

const PANES = [
  { title: "Swim before breakfast", text: "Steps cut into the rock take you straight into the sea. Towels are already down there.", image: "/films/the-long-dusk/pool.webp", alt: "A rock pool below the hotel with a ladder into clear green water", href: "#pool" },
  { title: "Leave the doors open", text: "Every room faces west. You fall asleep to the water, not to an air conditioner.", image: "/films/the-long-dusk/room.webp", alt: "A bedroom with its doors open to a violet evening sea", href: "#rooms" },
  { title: "Lunch takes three hours", text: "Bread from the wood oven, figs from the terrace and nobody waiting for your table.", image: "/films/the-long-dusk/table.webp", alt: "A long wooden table with figs, bread and coffee under a vine", href: "#table" },
  { title: "Arrive by boat", text: "Marco picks you up at the harbour. It takes eleven minutes, and the light is best at seven.", image: "/films/the-long-dusk/dusk.webp", alt: "The hotel from the water at sunset, with its windows lit", href: "#boat" },
];

export default function Demo(props: Partial<ComponentProps<typeof ShiftingPanes>>) {
  return (
    <div className="w-full self-stretch bg-[#f6f1e8] px-[4%] py-10 text-[#1d2420] [font-family:var(--font-hanken)]">
      <ShiftingPanes panes={PANES} {...props} />
    </div>
  );
}
