"use client";

import { useRef, useEffect } from "react";
import { CardBlurReveal } from "../quarry/card-blur-reveal";

function ScrollBox({ children, start = 0 }: { children: (ref: React.RefObject<HTMLDivElement | null>) => React.ReactNode; start?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !start) return;
    const r = requestAnimationFrame(() => (el.scrollTop = (el.scrollHeight - el.clientHeight) * start));
    return () => cancelAnimationFrame(r);
  }, [start]);
  return (
    <div ref={ref} className="relative h-[34rem] w-full overflow-y-auto scrollbar-none bg-background">
      {children(ref)}
    </div>
  );
}

const CardBlurRevealDemo = () => <ScrollBox>{(ref) => <CardBlurReveal scrollContainer={ref} stageHeight="34rem" />}</ScrollBox>;

export default CardBlurRevealDemo;
