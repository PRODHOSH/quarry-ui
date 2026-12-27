"use client";

import type { ComponentProps } from "react";
import { LenticularCard } from "../quarry/lenticular-card";

export default function Demo(props: Partial<ComponentProps<typeof LenticularCard>>) {
  return (
    <div className="grid min-h-[36rem] w-full self-stretch place-items-center bg-[#d9cbb2] px-6 py-16">
      <LenticularCard from="/demo/hare-day.webp" to="/demo/hare-night.webp" alt="The Duke of Thistle, a hare in a velvet coat, calm by day and winking by candlelight" className="w-[min(24rem,78vw)]" {...props} />
    </div>
  );
}
