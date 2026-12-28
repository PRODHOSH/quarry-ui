"use client";

import type { ComponentProps } from "react";
import { LayerLift } from "../quarry/layer-lift";

const LAYERS = [
  { title: "Bouclé cover", text: "Undyed wool from the Pyrenees. It zips off and goes in a cold wash.", top: "/films/studio-hessian/boucle.webp", edge: "#ddd0b4", thick: 22 },
  { title: "Linen lining", text: "Keeps the filling in place and lets the seat breathe in summer.", top: "/films/studio-hessian/linen.webp", edge: "#a63f1c", thick: 8 },
  { title: "Oak deck", text: "Solid herringbone, glued and pegged. It bends a little, so your back does not.", top: "/films/studio-hessian/oak.webp", edge: "#b27a3a", thick: 16 },
  { title: "Marble base", text: "Eighty kilos of Calacatta Viola. This bench is not going anywhere.", top: "/films/studio-hessian/marble.webp", edge: "#c9bcc0", thick: 30 },
];

export default function Demo(props: Partial<ComponentProps<typeof LayerLift>>) {
  return (
    <div className="w-full self-stretch bg-[#20261f] px-[5%] py-12 text-[#f1ead9] [font-family:var(--font-hanken)]">
      <LayerLift layers={LAYERS} {...props}>
        <h2 className="max-w-[14ch] text-balance text-[clamp(2rem,4.2vw,3.5rem)] leading-[1.02] [font-family:var(--font-fraunces)]">What you are sitting on</h2>
      </LayerLift>
    </div>
  );
}
