"use client";

import type { ComponentProps } from "react";
import { PeelCompare } from "../quarry/peel-compare";

export default function Demo(props: Partial<ComponentProps<typeof PeelCompare>>) {
  return (
    <div className="w-full self-stretch bg-[#e8e4da] p-[4%]">
      <PeelCompare before="/films/the-long-dusk/noon.webp" after="/films/the-long-dusk/night.webp" beforeAlt="The hotel at noon over turquoise water" afterAlt="The same hotel at night with every window lit" labels={["Noon", "Night"]} className="aspect-[4/3] sm:aspect-[16/9]" {...props} />
    </div>
  );
}
