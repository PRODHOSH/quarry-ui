"use client";

import type { ComponentProps } from "react";
import { OverlayMenu } from "../quarry/overlay-menu";

/** The Reroot and Sunlights style demos. Scroll driven ones get their own scrolling box. */
function OverlayMenuDemo(props: Partial<ComponentProps<typeof OverlayMenu>>) {
  return (
    <div className="relative h-[34rem] w-full overflow-hidden bg-[linear-gradient(160deg,#0d3b2c,#06120d)]">
      <OverlayMenu position="absolute" brand="Northwind" actions={[{ label: "Our work", href: "#" }]} {...props} />
      <div className="grid h-full place-items-center px-8 text-center text-background">
        <h3 className="max-w-[14ch] text-balance text-5xl font-medium tracking-tight sm:text-6xl">Open the menu in the corner.</h3>
      </div>
    </div>
  );
}

export default OverlayMenuDemo;
