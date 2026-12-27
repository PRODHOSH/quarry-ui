"use client";

import { type ComponentType } from "react";
import { cn } from "@/lib/utils";
import { EngravedPostcard } from "../quarry/engraved-postcard";

/** The picture backgrounds: a headline where the scene is calm, dark on the bright looks and light on the others. */
const PLACE = {
  left: "justify-center",
  right: "items-end justify-end pb-[8%] text-right",
  low: "justify-end pb-[7%]",
  mid: "justify-end pb-[18%]",
  top: "justify-start pt-[9%]",
  card: "justify-end pb-[6%]",
};

const scenic = (C: ComponentType<Record<string, unknown>>, title: string, line: string, dark: string[], place: keyof typeof PLACE, first: string) =>
  function ScenicDemo(props: Record<string, unknown>) {
    const ink = dark.includes((props.look as string) ?? first);
    return (
      <C {...props} className="h-[36rem]">
        <div className={cn("flex h-full min-h-[inherit] flex-col px-[7%]", PLACE[place], ink ? "text-[#17161c]" : "text-white", !ink && (place === "top" || place === "left") && "max-sm:justify-start max-sm:bg-gradient-to-b max-sm:from-black/65 max-sm:to-transparent max-sm:to-60% max-sm:pt-12")}>
          <div className={cn("w-fit", place === "card" && "rounded-3xl bg-white p-7 text-[#17161c] sm:p-9")}>
            <h3 className="max-w-[11ch] text-balance text-4xl font-medium leading-[1.02] tracking-tight sm:text-6xl">{title}</h3>
            <p className="mt-4 max-w-[32ch] text-base sm:text-lg">{line}</p>
          </div>
        </div>
      </C>
    );
  };

const LocalPostcard = (props: Record<string, unknown>) => <EngravedPostcard {...props} image={`/backgrounds/postcard/${props.place ?? "ghats"}.webp`} />;

const Demo = scenic(LocalPostcard as ComponentType<Record<string, unknown>>, "Wish you were here", "Three inks, one river, a rising sun.", ["marigold", "rose", "monsoon"], "left", "marigold");
export default Demo;
