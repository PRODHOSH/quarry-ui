"use client";

import { DEMOS } from "@/registry/demos";
import { cn } from "@/lib/utils";
import { themeStyle, type ThemeId } from "@/lib/themes";

/** Renders one demo at the fixed size the thumbnail generator screenshots. Site tooling only. */
export function ThumbStage({ name, stage, theme, wide }: { name: string; stage: "center" | "fill"; theme?: ThemeId; wide?: boolean }) {
  const Demo = DEMOS[name];
  // Wide items, such as footers with a scene, are shot at desktop width.
  const zoom = wide ? 0.625 : stage === "center" ? 1.6 : 1;
  const w = 900 / zoom;
  return (
    <div id="thumb" className={cn("relative h-[563px] w-[900px] overflow-hidden bg-background text-foreground", stage === "center" && "bg-dots")} style={themeStyle(theme)}>
      <div className={cn("absolute left-0 top-0 flex origin-top-left", wide ? "items-start" : "items-center", stage === "center" && "justify-center")} style={{ width: w, height: (w * 10) / 16, transform: `scale(${zoom})` }}>
        {Demo ? <Demo /> : null}
      </div>
    </div>
  );
}
