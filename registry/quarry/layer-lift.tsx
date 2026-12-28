"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export type Layer = { title: string; text: string; /** Seen from above. A picture address, or any CSS background. */ top: string; /** Colour of the cut edge. */ edge: string; /** Thickness in pixels. */ thick?: number };

const TILT = 57;
const RISE = Math.sin((TILT * Math.PI) / 180);
const GLIDE = "duration-800 ease-[cubic-bezier(.22,1,.3,1)] motion-reduce:transition-none";

/**
 * An exploded view for "what is inside". The layers rise off each other when they come into view. Choose one and
 * everything above it turns to glass, so you look straight at it. Lines tie every layer to its name.
 */
export function LayerLift({
  layers,
  size = 300,
  spread = 62,
  children,
  className,
}: {
  /** From the top one down. */
  layers: Layer[];
  /** Width of a layer in pixels. It shrinks on small screens. */
  size?: number;
  /** Space between the layers. */
  spread?: number;
  /** Goes above the names, usually a heading. */
  children?: ReactNode;
  className?: string;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setOpen(true), { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Heights from the ground up. The words of the chosen layer need room, so the gap below it is wider.
  const gap = open ? spread : 1, room = open ? 66 : 0, heights: number[] = [];
  let z = 0;
  for (let i = layers.length - 1; i >= 0; i--) {
    heights[i] = z;
    z += (layers[i].thick ?? 14) + gap + (i - 1 === at ? room : 0);
  }
  const middle = heights[0] / 2;

  return (
    <div ref={root} className={cn("@container w-full", className)}>
      {children && <div className="mb-8 @3xl:mb-0">{children}</div>}
      <div className="relative flex flex-col items-center @3xl:h-[calc(var(--s)*.95+var(--tall))] @3xl:flex-row" style={{ "--s": `min(${size}px,58cqw)`, "--tall": `${(layers.length * (spread + 14) + 66) * RISE}px` } as CSSProperties}>
        <div aria-hidden className="relative h-[calc(var(--s)*.82+var(--tall))] w-full shrink-0 @3xl:h-full @3xl:w-1/2">
          <div className="absolute left-1/2 top-1/2 size-[var(--s)] -translate-x-1/2 -translate-y-1/2">
            <div className="relative size-full [transform-style:preserve-3d]" style={{ transform: `rotateX(${TILT}deg) rotateZ(45deg)` }}>
              <div className={cn("absolute inset-[2%] bg-black/45 blur-2xl transition-transform", GLIDE)} style={{ transform: `translate3d(5%,5%,${-middle - 34}px)` }} />
              {layers.map((l, i) => {
                const thick = l.thick ?? 14, glass = open && i < at, picture = /^(\/|https?:|data:)/.test(l.top);
                const face = cn("absolute transition-opacity", GLIDE);
                return (
                  <div key={l.title} onClick={() => setAt(i)} className={cn("absolute inset-0 cursor-pointer transition-transform [transform-style:preserve-3d]", GLIDE)} style={{ transform: `translateZ(${heights[i] - middle}px)`, transitionDelay: `${(layers.length - 1 - i) * 35}ms` }}>
                    <div className={cn(face, "inset-0 rounded-[2px] border border-white/25 bg-cover")} style={{ transform: `translateZ(${thick}px)`, opacity: glass ? 0.1 : 1, ...(picture ? { backgroundImage: `linear-gradient(135deg,rgb(255 255 255/.16),transparent 45%,rgb(0 0 0/.22)),url("${l.top}")` } : { background: l.top }) }} />
                    <div className={cn(face, "left-0 top-full w-full origin-top")} style={{ height: thick, transform: `translateZ(${thick}px) rotateX(-90deg)`, opacity: glass ? 0.1 : 1, background: `linear-gradient(color-mix(in oklab,${l.edge} 82%,#fff),${l.edge} 30%,color-mix(in oklab,${l.edge} 80%,#000))` }} />
                    <div className={cn(face, "left-full top-0 h-full origin-left")} style={{ width: thick, transform: `translateZ(${thick}px) rotateY(90deg)`, opacity: glass ? 0.1 : 1, background: `linear-gradient(90deg,color-mix(in oklab,${l.edge} 70%,#000),color-mix(in oklab,${l.edge} 58%,#000))` }} />
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <ol className="w-full @max-3xl:mt-2 @3xl:absolute @3xl:inset-0">
          {layers.map((l, i) => {
            const on = i === at, y = -(heights[i] + (l.thick ?? 14) / 2 - middle) * RISE;
            return (
              <li key={l.title} className={cn("group/layer @max-3xl:border-t @max-3xl:border-current/15 @3xl:absolute @3xl:left-[calc(25%+var(--s)*.707)] @3xl:right-0 @3xl:top-1/2 @3xl:h-0 @3xl:transition-transform @3xl:[transform:translateY(var(--y))]", GLIDE)} style={{ "--y": `${y}px`, transitionDelay: `${(layers.length - 1 - i) * 35}ms` } as CSSProperties}>
                <span aria-hidden className={cn("absolute left-1 right-[calc(100%-6cqw)] top-0 h-px origin-left bg-current transition-[opacity,transform] duration-500 @max-3xl:hidden", open ? "scale-x-100" : "scale-x-0", on ? "opacity-90" : "opacity-30")} />
                <div className="@3xl:pl-[8cqw]">
                  <button type="button" aria-expanded={on} onClick={() => setAt(i)} className={cn("w-full py-3.5 text-left text-lg font-medium leading-none transition-opacity duration-200 @3xl:w-auto @3xl:-translate-y-1/2 @3xl:py-2 @3xl:text-[clamp(1.25rem,2.1cqw,1.625rem)]", !on && "opacity-55 hover:opacity-100")}>{l.title}</button>
                  <div inert={!on} className={cn("grid transition-[grid-template-rows,opacity] duration-500 motion-reduce:transition-none", on ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")}>
                    <p className="max-w-sm overflow-hidden text-pretty text-[0.9375rem] leading-relaxed opacity-75 @max-3xl:mb-1 @3xl:-mt-1.5"><span className="block pb-3">{l.text}</span></p>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
