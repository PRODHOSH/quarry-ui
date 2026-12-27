"use client";

import type { ComponentProps } from "react";
import { PullCord } from "../quarry/pull-cord";

export default function Demo(props: Partial<ComponentProps<typeof PullCord>>) {
  return (
    <PullCord {...props}>
      <div className="grid min-h-[44rem] w-full items-end bg-[#e9b44c] bg-[linear-gradient(90deg,rgb(120_60_10/9%)_50%,transparent_0)] bg-[length:clamp(3rem,6cqw,6rem)_100%] px-6 pb-[9cqw] text-center text-[#2b1206]">
        <div>
          <h2 className="font-[family-name:var(--font-bagel)] text-[clamp(3.5rem,14cqw,13rem)] leading-[.88]">Stay up late</h2>
          <p className="mx-auto mt-[4cqw] max-w-sm text-balance text-lg font-medium">Lamps for people who read one more chapter. Give the cord a tug.</p>
        </div>
      </div>
    </PullCord>
  );
}
