"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/**
 * Before and after as two prints, one lying on the other. Pull and the top sheet rolls up under your hand: it gets
 * thicker as more paper is on the roll, leans when you go fast, and settles when you stop.
 */
export function PeelCompare({
  before,
  after,
  beforeAlt,
  afterAlt,
  labels = ["Before", "After"],
  start = 0.62,
  paper = "#f4efe4",
  className,
}: {
  /** The sheet on top. */
  before: string;
  /** The one underneath. Take both from the same spot. */
  after: string;
  beforeAlt: string;
  afterAlt: string;
  labels?: [string, string];
  /** How much of the top sheet lies flat at first, from 0 to 1. */
  start?: number;
  /** The back of the top sheet. */
  paper?: string;
  className?: string;
}) {
  const root = useRef<HTMLDivElement>(null), sheet = useRef<HTMLDivElement>(null), roll = useRef<HTMLDivElement>(null), ghost = useRef<HTMLImageElement>(null);
  const [value, setValue] = useState(Math.round(start * 100));
  const s = useRef({ x: 1, v: 0, to: start, lean: 0, raf: 0, last: 0, seen: false });

  const draw = useCallback(() => {
    const el = root.current, flat = sheet.current, tube = roll.current;
    if (!el || !flat || !tube) return;
    const w = el.clientWidth, h = el.clientHeight, m = s.current;
    // The roll grows with the paper on it, and there is none left to see when the sheet lies flat.
    const r = clamp(Math.sqrt(Math.max(0, 1 - m.x)) * w * 0.062, 0, 64) * clamp((1 - m.x) * 14, 0, 1);
    const x = m.x * w, lean = clamp(m.lean, -0.09, 0.09) * h * 0.5;
    flat.style.clipPath = `polygon(0 0,${x + lean}px 0,${x - lean}px 100%,0 100%)`;
    tube.style.width = `${r * 2}px`;
    tube.style.transform = `translate3d(${x - r}px,0,0) skewX(${-Math.atan2(lean * 2, h)}rad)`;
    tube.style.opacity = r < 0.5 ? "0" : "1";
    if (ghost.current) {
      ghost.current.style.width = `${w}px`;
      ghost.current.style.transform = `translateX(${-(w - x) + r * 2}px) scaleX(-1)`;
    }
    el.style.setProperty("--first", String(clamp((x - 70) / 60, 0, 1)));
    el.style.setProperty("--second", String(clamp((w - x - r - 70) / 60, 0, 1)));
  }, []);

  const wake = useCallback(() => {
    const m = s.current;
    if (m.raf || !m.seen) return;
    m.last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.032, (now - m.last) / 1000);
      m.last = now;
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) Object.assign(m, { x: m.to, v: 0, lean: 0 });
      else {
        m.v = (m.v + (m.to - m.x) * 190 * dt) * Math.exp(-dt * 19);
        m.x += m.v * dt;
        m.lean += (m.v * 0.075 - m.lean) * Math.min(1, dt * 9);
      }
      draw();
      m.raf = Math.abs(m.to - m.x) + Math.abs(m.v) * 0.05 + Math.abs(m.lean) * 0.2 < 0.0004 ? 0 : requestAnimationFrame(tick);
    };
    m.raf = requestAnimationFrame(tick);
  }, [draw]);

  const go = (to: number) => {
    s.current.to = clamp(to, 0, 1);
    setValue(Math.round(s.current.to * 100));
    wake();
  };

  useEffect(() => {
    const el = root.current, m = s.current;
    if (!el) return;
    draw();
    const io = new IntersectionObserver(([e]) => {
      m.seen = e.isIntersecting;
      wake();
    }, { threshold: 0.3 });
    const ro = new ResizeObserver(draw);
    io.observe(el);
    ro.observe(el);
    return () => {
      io.disconnect();
      ro.disconnect();
      cancelAnimationFrame(m.raf);
      m.raf = 0;
    };
  }, [draw, wake]);

  const grip = useRef<number | null>(null);
  const spot = (e: React.PointerEvent) => {
    const b = e.currentTarget.getBoundingClientRect();
    return (e.clientX - b.left) / b.width;
  };
  const picture = "absolute inset-0 size-full select-none object-cover";
  const tag = "pointer-events-none absolute bottom-4 rounded-full bg-black/55 px-3 py-1.5 text-sm font-medium text-white";

  return (
    <div
      ref={root}
      onPointerDown={(e) => {
        if (e.button) return;
        const x = spot(e);
        // Taking the roll keeps it under the same part of the hand. Anywhere else, it comes to you.
        grip.current = Math.abs(x - s.current.x) < 0.09 ? s.current.x - x : 0;
        e.currentTarget.setPointerCapture(e.pointerId);
        go(x + grip.current);
      }}
      onPointerMove={(e) => grip.current !== null && go(spot(e) + grip.current)}
      onPointerUp={() => void (grip.current = null)}
      onPointerCancel={() => void (grip.current = null)}
      className={cn("group/peel relative isolate aspect-[16/10] w-full cursor-ew-resize touch-pan-y overflow-hidden rounded-[1.25rem] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-4", className)}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={after} alt={afterAlt} draggable={false} className={picture} />
      <div ref={sheet} className="absolute inset-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={before} alt={beforeAlt} draggable={false} className={picture} />
      </div>
      <div ref={roll} aria-hidden className="pointer-events-none absolute inset-y-[-2%] left-0 will-change-transform">
        <span className="absolute inset-y-0 right-full w-[130%] bg-[linear-gradient(to_left,rgb(0_0_0/42%),transparent)]" />
        <span className="absolute inset-y-0 left-full w-[230%] bg-[linear-gradient(to_right,rgb(0_0_0/62%),rgb(0_0_0/22%)_38%,transparent)]" />
        <span className="absolute inset-0 overflow-hidden" style={{ background: paper }}>
          {/* The print shows through the back a little. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img ref={ghost} src={before} alt="" draggable={false} className="absolute left-0 top-0 h-full max-w-none object-cover opacity-20 mix-blend-multiply" />
          <span className="absolute inset-0 bg-[linear-gradient(to_right,rgb(58_40_20/46%),rgb(58_40_20/14%)_18%,rgb(255_255_255/38%)_40%,transparent_60%,rgb(58_40_20/18%)_82%,rgb(40_26_12/50%))]" />
          {/* Where the sheet ends, lying on the roll. */}
          <span className="absolute inset-y-0 left-[64%] w-px bg-[rgb(70_50_28/45%)] shadow-[2px_0_5px_rgb(40_26_12/30%)]" />
        </span>
      </div>
      <span className={cn(tag, "left-4")} style={{ opacity: "var(--first,1)" }}>{labels[0]}</span>
      <span className={cn(tag, "right-4")} style={{ opacity: "var(--second,1)" }}>{labels[1]}</span>
      <input type="range" min={0} max={100} value={value} aria-label={`${labels[0]} and ${labels[1]}`} aria-valuetext={`${value}% ${labels[0]}`} onChange={(e) => go(Number(e.target.value) / 100)} className="pointer-events-none absolute inset-x-0 bottom-0 h-px w-full opacity-0" />
    </div>
  );
}
