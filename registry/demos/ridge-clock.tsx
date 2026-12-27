"use client";

import { useState, type ComponentProps } from "react";
import { RidgeClock } from "../quarry/ridge-clock";

const PLACES = [["Fujiyoshida", "Asia/Tokyo"], ["Chennai", "Asia/Kolkata"], ["Lisbon", "Europe/Lisbon"], ["Denver", "America/Denver"]];

export default function Demo(props: Partial<ComponentProps<typeof RidgeClock>>) {
  const [zone, setZone] = useState(PLACES[0][1]);
  return (
    <RidgeClock zone={zone} {...props} className="min-h-[38rem] self-stretch">
      <div className="absolute inset-x-0 top-5 flex flex-wrap justify-center gap-1 px-4 text-sm">
        {PLACES.map(([name, z]) => (
          <button key={z} type="button" aria-pressed={z === zone} onClick={() => setZone(z)} className="rounded-full px-4 py-2 font-medium transition-colors hover:bg-black/20 aria-pressed:bg-white aria-pressed:text-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">{name}</button>
        ))}
      </div>
    </RidgeClock>
  );
}
