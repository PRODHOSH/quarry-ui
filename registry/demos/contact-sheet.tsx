"use client";

import type { ComponentProps } from "react";
import { ContactSheet } from "../quarry/contact-sheet";

const FRAMES = [
  ["dawn", "Gulls over an empty harbour at dawn"],
  ["nets", "Rope and nets"],
  ["dog", "A dog asleep in a boat"],
  ["washing", "Washing in the wind"],
  ["fish", "Hands cleaning a fish"],
  ["jump", "A boy jumping off a pier"],
  ["quay", "Three people and their long shadows"],
  ["cafe", "A cafe window with steam on it"],
  ["light", "A lighthouse in fog"],
  ["boat", "A rowing boat from above"],
  ["waves", "A wave breaking over the wall"],
  ["lamp", "A street lamp in the rain"],
].map(([name, alt]) => ({ src: `/demo/roll/${name}.webp`, alt }));

export default function Demo(props: Partial<ComponentProps<typeof ContactSheet>>) {
  return <ContactSheet frames={FRAMES} picks={[5, 8]} {...props} />;
}
