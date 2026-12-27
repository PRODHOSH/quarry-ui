"use client";

import type { ComponentProps } from "react";
import { Clothesline } from "../quarry/clothesline";

const PHOTOS = [
  ["dawn", "Gulls over an empty harbour at dawn"],
  ["dog", "A dog asleep in a boat"],
  ["jump", "A boy jumping off a pier"],
  ["quay", "Three people and their long shadows"],
  ["light", "A lighthouse in fog"],
  ["boat", "A rowing boat from above"],
  ["waves", "A wave breaking over the wall"],
  ["cafe", "A cafe window with steam on it"],
].map(([name, alt]) => ({ src: `/demo/roll/${name}.webp`, alt }));

export default function Demo(props: Partial<ComponentProps<typeof Clothesline>>) {
  return (
    <Clothesline photos={PHOTOS} className="h-[38rem] bg-[#c8492c] text-[#ffe9d6]" {...props}>
      <h2 className="absolute bottom-[7%] left-[4cqw] font-[family-name:var(--font-rozha)] text-[clamp(2.5rem,7cqw,6.5rem)] leading-[.95]">Still wet</h2>
      <p className="absolute bottom-[8.5%] right-[4cqw] max-w-[15rem] text-right text-sm leading-snug max-sm:hidden">One roll, one day, one small harbour. Pull the line along.</p>
    </Clothesline>
  );
}
