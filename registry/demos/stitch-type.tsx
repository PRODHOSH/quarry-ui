"use client";

import type { ComponentProps } from "react";
import { StitchType } from "../quarry/stitch-type";

export default function Demo(props: ComponentProps<typeof StitchType>) {
  return <StitchType className="min-h-[36rem]" textClassName="font-[family-name:var(--font-shrikhand)] font-normal text-[17cqw]" {...props} />;
}
