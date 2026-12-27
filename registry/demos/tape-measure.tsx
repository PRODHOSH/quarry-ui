"use client";

import { useState, type ComponentProps } from "react";
import { TapeMeasure } from "../quarry/tape-measure";

export default function Demo(props: Partial<ComponentProps<typeof TapeMeasure>>) {
  const [cm, setCm] = useState(120);
  return (
    <div className="@container flex min-h-[36rem] w-full self-stretch overflow-hidden bg-[#d9c7a8] text-[#2b2016]">
      <div className="m-auto w-full max-w-5xl px-4 py-10 @3xl:px-10">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <h2 className="max-w-[14ch] text-4xl font-semibold leading-none tracking-tight @3xl:text-6xl">How long should your shelf be?</h2>
          <p className="tabular-nums @3xl:text-right"><span className="block text-sm">Solid oak, cut on Friday</span><b className="text-3xl font-semibold">£{Math.round(18 + cm * 0.62)}</b></p>
        </div>
        <div className="mt-10 h-7 @3xl:mt-14">
          <div className="h-full min-w-2 rounded-[3px] bg-[linear-gradient(#a8703c,#8a5627_70%,#5f3a19)] shadow-[0_14px_16px_-8px_rgb(0_0_0/45%)]" style={{ width: `${(cm / 200) * 100}%` }} />
        </div>
        <div className="mt-12 @3xl:mt-16">
          <TapeMeasure label="Length of the shelf" max={200} major={10} step={1} format={(n) => `${n} cm`} {...props} value={cm} onChange={setCm} />
        </div>
      </div>
    </div>
  );
}
