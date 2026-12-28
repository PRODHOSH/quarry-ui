"use client";

import type { ComponentProps, CSSProperties } from "react";
import { Lookbook } from "../quarry/lookbook";

const PAGES = [
  { ground: "#6d1626", ink: "#f6dfd9", title: "Oyane, the wind issue", text: "Eight pieces cut on the bias. Shot in one morning, between two gusts." },
  { src: "/films/oyane/field.webp", alt: "A person in a wine red slip dress walking away across a pink salt flat" },
  { src: "/films/oyane/slip.webp", alt: "Wine red silk slip dress", fit: "contain" as const, ground: "#ecd9d3" },
  { ground: "#ecd9d3", ink: "#4d101c", title: "The slip", text: "Sand washed silk, 22 momme. It has one seam, and you will not find it.", place: "top" as const },
  { src: "/films/oyane/stairs.webp", alt: "A person in a long cream coat on marble stairs" },
  { src: "/films/oyane/coat.webp", alt: "Cream wool coat with a belt", fit: "contain" as const, ground: "#8b8f86", ink: "#fbf7ee", title: "The coat", text: "Double faced wool. No lining, because it does not need one." },
  { src: "/films/oyane/sixty.webp", alt: "Rose pleated dress with long sleeves", fit: "contain" as const, ground: "#f3eee3" },
  { ground: "#c96f72", ink: "#fff3ec", title: "Sixty pleats", text: "Folded by hand and steamed overnight. Order until the end of March.", place: "top" as const },
];

export default function Demo(props: Partial<ComponentProps<typeof Lookbook>>) {
  return (
    <div className="grid w-full self-stretch place-items-center bg-[#d9d2c6] px-[7%] py-10 text-[#2a1a18] [font-family:var(--font-hanken)]" style={{ "--book-title": "var(--font-instrument)" } as CSSProperties}>
      <Lookbook pages={PAGES} label="Oyane, the wind issue" className="max-w-4xl" {...props} />
    </div>
  );
}
