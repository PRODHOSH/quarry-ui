"use client";

import type { ComponentProps } from "react";
import { ShadowType } from "../quarry/shadow-type";

export default function Demo(props: ComponentProps<typeof ShadowType>) {
  return <ShadowType className="min-h-[36rem]" hour={16.6} {...props} />;
}
