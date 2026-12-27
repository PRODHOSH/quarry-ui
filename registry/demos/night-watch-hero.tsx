"use client";

import { type ComponentType } from "react";
import dynamic from "next/dynamic";

const hero = (C: ComponentType<Record<string, unknown>>) =>
  function HeroDemo(props: Record<string, unknown>) {
    return <C {...props} from="/heroes/" />;
  };

const Demo = hero(dynamic(() => import("../quarry/night-watch-hero").then((m) => m.NightWatchHero)));
export default Demo;
