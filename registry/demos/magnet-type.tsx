"use client";

import type { ComponentProps } from "react";
import { MagnetType } from "../quarry/magnet-type";

export default function Demo(props: ComponentProps<typeof MagnetType>) {
  return <MagnetType className="min-h-[36rem]" {...props} />;
}
