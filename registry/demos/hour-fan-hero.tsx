"use client";

import { type ComponentType } from "react";
import dynamic from "next/dynamic";

const hero = (C: ComponentType<Record<string, unknown>>) =>
  function HeroDemo(props: Record<string, unknown>) {
    return <C {...props} from="/heroes/" />;
  };

const Demo = hero(dynamic(() => import("../quarry/hour-fan-hero").then((m) => m.HourFanHero)));
export default Demo;
