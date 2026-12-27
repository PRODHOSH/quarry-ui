"use client";

import { useRef, useEffect } from "react";
import { ServicePath } from "../quarry/service-path";

/** Scroll driven demos need a scroll area of their own, set part way so the still shows the effect. */
function useScrolled(frac: number) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const id = setTimeout(() => { el.scrollTop = (el.scrollHeight - el.clientHeight) * frac; }, 250);
    return () => clearTimeout(id);
  }, [frac]);
  return box;
}

function ServicePathDemo() {
  const box = useScrolled(0.4);
  return <div ref={box} className="h-[34rem] w-full overflow-y-auto scrollbar-none"><ServicePath container={box} /></div>;
}

export default ServicePathDemo;
