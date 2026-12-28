"use client";

import type { ComponentProps } from "react";
import { GuidedZoom } from "../quarry/guided-zoom";

const STOPS = [
  { title: "The lamp stays low", text: "One warm light at table height does more for an evening than four in the ceiling.", x: 0.085, y: 0.62, zoom: 2.7 },
  { title: "A sofa you can sleep on", text: "Rust linen over feather and wool. The covers come off and go in the wash.", x: 0.33, y: 0.62, zoom: 2.1 },
  { title: "One table, cut from one trunk", text: "Oiled three times, so a wet glass leaves nothing behind.", x: 0.565, y: 0.73, zoom: 2.6 },
  { title: "Tiles that move with the sun", text: "Glazed by hand. No two are the same green, and by four o'clock they shine.", x: 0.93, y: 0.52, zoom: 2.3 },
];

export default function Demo(props: Partial<ComponentProps<typeof GuidedZoom>>) {
  return (
    <div className="grid min-h-[40rem] w-full self-stretch items-center bg-[#efe6d8] px-[5%] py-12 text-[#2b1a12]">
      <GuidedZoom image="/films/studio-hessian/home1.webp" alt="A living room with a rust sofa, a round wooden table and a green tiled fireplace" stops={STOPS} {...props}>
        <h2 className="text-balance text-[clamp(2rem,4.2vw,3.5rem)] leading-[1.02] [font-family:var(--font-fraunces)]">A room you can explain</h2>
      </GuidedZoom>
    </div>
  );
}
