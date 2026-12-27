"use client";

import { useRef, useEffect, type ComponentProps } from "react";
import { CloudRise } from "../quarry/cloud-rise";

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

const CloudRiseDemo = (props: Partial<ComponentProps<typeof CloudRise>>) => <ScrollBox start={0.34}>{(ref) => <CloudRise {...props} scrollContainer={ref} stageHeight="34rem" />}</ScrollBox>;

export default CloudRiseDemo;
