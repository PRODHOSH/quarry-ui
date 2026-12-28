"use client";

import type { ComponentProps } from "react";
import { PhotoRibbon } from "../quarry/photo-ribbon";

const PHOTOS = [
  { src: "/films/oyane/field.webp", alt: "A person in a wine red silk dress on a salt flat, scarf in the wind", title: "Wind, twice", note: "Salt flat, six in the morning" },
  { src: "/films/the-long-dusk/pool.webp", alt: "A rock pool under a stone terrace", title: "Low water", note: "The only shade for a mile" },
  { src: "/films/corvelle/platform.webp", alt: "The last carriage of a night train at a snowy station", title: "Last carriage", note: "Two minutes before it left" },
  { src: "/films/studio-hessian/home2.webp", alt: "A green tiled kitchen with a round window", title: "Round window", note: "Kitchen, late April" },
  { src: "/films/oyane/stairs.webp", alt: "A person in a cream coat climbing marble stairs", title: "Going up", note: "Forty takes, this was the second" },
  { src: "/films/the-long-dusk/table.webp", alt: "A wooden table with figs, bread and coffee", title: "Nobody hurried", note: "Lunch, part one of three" },
  { src: "/films/corvelle/dining.webp", alt: "A dining car with white tablecloths and lamps", title: "Car number four", note: "Dinner somewhere near the border" },
];

export default function Demo(props: Partial<ComponentProps<typeof PhotoRibbon>>) {
  return <PhotoRibbon photos={PHOTOS} {...props} className="self-stretch [font-family:var(--font-instrument)]" />;
}
