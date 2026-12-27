"use client";

import type { ComponentProps, CSSProperties } from "react";
import { RecordCrate } from "../quarry/record-crate";

const RECORDS = [
  { title: "Stone Fruit", artist: "Low Orchard", note: "Recorded in a barn, July 1971", cover: "/demo/sleeves/peach.webp", label: "#f08a3c" },
  { title: "Overlap", artist: "Ninety and Nine", note: "Two drummers, no bass, 1966", cover: "/demo/sleeves/circles.webp", label: "#f4efe2" },
  { title: "Long Way Down", artist: "Ada Mirren", note: "Side B is one held breath, 1974", cover: "/demo/sleeves/diver.webp", label: "#9fb3bd" },
  { title: "Carry Me Home", artist: "The Small Hours", note: "Late songs for early trains, 1979", cover: "/demo/sleeves/house.webp", label: "#e4b024" },
  { title: "Listening Shell", artist: "Dune Choir", note: "Field recordings and brass, 1982", cover: "/demo/sleeves/shell.webp", label: "#c9808f" },
  { title: "Wet Paint", artist: "Verdigris", note: "Loud all the way through, 1977", cover: "/demo/sleeves/paint.webp", label: "#7f9a62" },
];

export default function Demo(props: Partial<ComponentProps<typeof RecordCrate>>) {
  return (
    <div className="grid min-h-[36rem] w-full self-stretch items-center bg-[#e9dfcc] px-[4cqw] py-10 text-[#2a1a10]" style={{ "--crate-font": "var(--font-rammetto, var(--font-anton))", "--crate-title": "var(--font-caprasimo)", "--crate-ground": "#e9dfcc" } as CSSProperties}>
      <RecordCrate records={RECORDS} name="Halfmoon" {...props} />
    </div>
  );
}
