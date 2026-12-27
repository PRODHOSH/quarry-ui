"use client";

import type { ComponentProps } from "react";
import { StickerSheet } from "../quarry/sticker-sheet";

const STICKERS = [
  { src: "/demo/stickers/sardines.webp", alt: "Tin of sardines", x: 17, y: 27, size: 230, turn: -9 },
  { src: "/demo/stickers/cat.webp", alt: "Cat in a scarf", x: 84, y: 34, size: 215, turn: 7 },
  { src: "/demo/stickers/tomato.webp", alt: "Tomato", x: 50, y: 18, size: 205, turn: 4 },
  { src: "/demo/stickers/match.webp", alt: "Lit match", x: 14, y: 74, size: 190, turn: -6 },
  { src: "/demo/stickers/snail.webp", alt: "Snail with a lighthouse", x: 48, y: 77, size: 225, turn: -5 },
  { src: "/demo/stickers/moon.webp", alt: "Moon eating cheese", x: 82, y: 79, size: 205, turn: 11 },
];

export default function Demo(props: Partial<ComponentProps<typeof StickerSheet>>) {
  return (
    <StickerSheet {...props} stickers={STICKERS} className="grid min-h-[44rem] place-items-center bg-[#a8cbe0] text-[#12263a]">
      <h2 className="px-[5cqw] text-center font-[family-name:var(--font-caprasimo)] text-[clamp(3rem,13cqw,12rem)] leading-[.92] tracking-[-0.02em]">
        Stick with us
      </h2>
    </StickerSheet>
  );
}
