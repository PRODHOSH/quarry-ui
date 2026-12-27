"use client";

import { useRef, useEffect, type ComponentType } from "react";
import { PhysicsFooter } from "../quarry/physics-footer";

function PhysicsFooterDemo(props: Record<string, unknown>) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [props.pile]);
  return (
    <div ref={box} className="h-[34rem] w-full overflow-y-auto scrollbar-none bg-background">
      <div className="grid h-40 place-items-center text-xs uppercase tracking-[0.3em] text-muted-foreground">Scroll up</div>
      <PhysicsFooter
        {...props}
        tagColors={[
          { bg: "#ffffff", fg: "#04232f" },
          { bg: "#005678", fg: "#ffffff" },
          { bg: "#f16436", fg: "#ffffff" },
          { bg: "transparent", fg: "#ffffff", outline: true },
          { bg: "#0097d9", fg: "#ffffff" },
          { bg: "#fdee0d", fg: "#04232f" },
        ]}
        hover="#fdee0d"
        tileColors={[
          { bg: "#005678", fg: "#ffffff" },
          { bg: "#f16436", fg: "#ffffff" },
          { bg: "#fdee0d", fg: "#04232f" },
          { bg: "#0097d9", fg: "#ffffff" },
        ]}
      />
    </div>
  );
}

const Demo = PhysicsFooterDemo as ComponentType;
export default Demo;
