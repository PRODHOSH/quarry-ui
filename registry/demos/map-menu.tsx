"use client";

import type { ComponentProps } from "react";
import { MapMenu } from "../quarry/map-menu";

const PLACES = [
  { label: "The walks", note: "Three trails, one goat", href: "#", x: 23, y: 13 },
  { label: "The table", note: "Dinner at eight", href: "#", x: 65, y: 17 },
  { label: "Swim", note: "The lake is warmer", href: "#", x: 47, y: 42 },
  { label: "Journal", note: "Notes from the light", href: "#", x: 93.5, y: 27 },
  { label: "Rooms", note: "Eleven, all with a view", href: "#", x: 33, y: 62 },
  { label: "Getting here", note: "Two ferries a day", href: "#", x: 17, y: 87 },
  { label: "Book", note: "From April to October", href: "#", x: 76, y: 71 },
];

export default function Demo(props: Partial<ComponentProps<typeof MapMenu>>) {
  return (
    <div className="@container relative isolate flex min-h-[40rem] w-full flex-col justify-between overflow-hidden bg-[#0f5a5c] p-[clamp(1.25rem,4cqw,3.5rem)] text-[#fff3dc]">
      <svg aria-hidden viewBox="0 0 1200 700" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 -z-10 size-full" fill="none" stroke="#fff3dc" strokeWidth="2.5" strokeLinecap="round" opacity=".3">
        {Array.from({ length: 34 }, (_, i) => {
          const x = (i * 389) % 1180, y = 30 + ((i * 197) % 660), l = 26 + ((i * 53) % 44);
          return <path key={i} d={`M${x} ${y}q${l / 4}-9 ${l / 2} 0t${l / 2} 0`} />;
        })}
      </svg>
      <div className="flex items-start justify-between gap-6">
        <p className="max-w-[16rem] text-base font-medium">A small hotel on a smaller island. Open the map, everything is on it.</p>
        <MapMenu picture="/demo/island.webp" title="Isola Vera" places={PLACES} className="w-[clamp(6rem,12cqw,9.5rem)] font-[family-name:var(--font-caprasimo)]" {...props} />
      </div>
      <h2 className="mt-24 font-[family-name:var(--font-caprasimo)] text-[clamp(3.5rem,15cqw,14rem)] leading-[.82] tracking-[-.03em]">Isola Vera</h2>
    </div>
  );
}
