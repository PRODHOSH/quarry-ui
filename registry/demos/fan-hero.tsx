"use client";

import { FanHero } from "../quarry/fan-hero";
import { type ComponentType } from "react";

function FanHeroDemo(props: Record<string, unknown>) {
  return <FanHero {...props} className="h-[34rem]" />;
}

const Demo = FanHeroDemo as ComponentType;
export default Demo;
