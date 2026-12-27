"use client";

import type { ComponentProps } from "react";
import { ZipReveal } from "../quarry/zip-reveal";

export default function Demo(props: Partial<ComponentProps<typeof ZipReveal>>) {
  return (
    <ZipReveal className="h-[42rem]" {...props}>
      <div className="flex h-full flex-col items-center justify-center px-6 text-center text-[#fff3e2]">
        <p className="text-base">Fell and Down, winter 12</p>
        <h2 className="mt-4 font-[family-name:var(--font-unbounded)] text-[clamp(2.2rem,8cqw,7rem)] font-extrabold leading-[.95] tracking-[-0.04em]">
          Warm on
          <br />
          the inside
        </h2>
        <p className="mt-6 max-w-sm text-balance text-base opacity-80">One jacket, filled by hand, good to minus thirty. Three hundred made each year.</p>
        <a href="#coat" className="mt-8 rounded-full bg-[#ff5a1f] px-6 py-3.5 font-medium text-[#1b0d05] transition-[scale] duration-150 active:scale-[.97]">See the jacket</a>
      </div>
    </ZipReveal>
  );
}
