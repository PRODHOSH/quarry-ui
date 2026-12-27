"use client";

import type { ComponentProps } from "react";
import { BalloonType } from "../quarry/balloon-type";

export default function Demo(props: ComponentProps<typeof BalloonType>) {
  return <BalloonType className="min-h-[36rem] bg-[#f3d9e4]" textClassName="font-[family-name:var(--font-bagel)] font-normal text-[28cqw]" {...props} />;
}
