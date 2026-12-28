"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export type ZoomStop = { title: string; text: string; /** Where the detail is in the picture, from 0 to 1. */ x: number; y: number; /** How close to go. 1 is the whole picture. */ zoom?: number };

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const ease = (t: number) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2);

/**
 * One picture and a short list. Choose a line and the camera pulls back, travels and settles on that detail, so four
 * features share one good photograph instead of four small cards.
 */
export function GuidedZoom({
  image,
  alt,
  stops,
  hold = 6,
  children,
  className,
}: {
  image: string;
  /** Describes the whole picture. */
  alt: string;
  stops: ZoomStop[];
  /** Seconds on each detail before it moves on by itself. 0 waits for people to choose. */
  hold?: number;
  /** Goes above the list, usually a heading. */
  children?: ReactNode;
  className?: string;
}) {
  const root = useRef<HTMLDivElement>(null), frame = useRef<HTMLDivElement>(null), picture = useRef<HTMLImageElement>(null);
  const [at, setAt] = useState(0);
  const [auto, setAuto] = useState(hold > 0);
  const [rest, setRest] = useState(true);
  const camera = useRef({ x: 0.5, y: 0.5, z: 1, raf: 0 });

  /** Puts the picture and its dots where the camera says. The picture never shows an edge. */
  const draw = useCallback(() => {
    const box = frame.current, img = picture.current, c = camera.current;
    if (!box || !img) return;
    const w = box.clientWidth, h = box.clientHeight, ratio = (img.naturalWidth || 3) / (img.naturalHeight || 2);
    const iw = Math.max(w, h * ratio) * c.z, ih = iw / ratio;
    const left = clamp(w / 2 - c.x * iw, w - iw, 0), top = clamp(h / 2 - c.y * ih, h - ih, 0);
    img.style.width = `${iw / c.z}px`;
    img.style.height = `${ih / c.z}px`;
    img.style.transform = `translate3d(${left}px,${top}px,0) scale(${c.z})`;
    box.querySelectorAll<HTMLElement>("[data-dot]").forEach((dot, i) => {
      dot.style.transform = `translate3d(${left + stops[i].x * iw}px,${top + stops[i].y * ih}px,0)`;
    });
  }, [stops]);

  useEffect(() => {
    const c = camera.current, to = stops[at], from = { ...c }, zoom = Math.max(1, to.zoom ?? 2.2);
    const far = Math.hypot(to.x - from.x, to.y - from.y);
    // A long way to go means pulling back further on the way, the way a person would look around a room.
    const dip = clamp(far * 0.75, 0, 0.5), time = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1000 + far * 900;
    const begin = performance.now();
    const tick = (now: number) => {
      const t = time ? clamp((now - begin) / time, 0, 1) : 1, k = ease(t);
      c.x = from.x + (to.x - from.x) * k;
      c.y = from.y + (to.y - from.y) * k;
      c.z = Math.max(1, Math.exp(Math.log(from.z) + (Math.log(zoom) - Math.log(from.z)) * k) * (1 - dip * Math.sin(Math.PI * k)));
      draw();
      c.raf = t < 1 ? requestAnimationFrame(tick) : 0;
    };
    c.raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(c.raf);
  }, [at, stops, draw]);

  useEffect(() => {
    const box = frame.current, el = root.current;
    if (!box || !el) return;
    const ro = new ResizeObserver(draw);
    const io = new IntersectionObserver(([e]) => setRest(!e.isIntersecting), { threshold: 0.35 });
    ro.observe(box);
    io.observe(el);
    return () => {
      ro.disconnect();
      io.disconnect();
    };
  }, [draw]);

  const choose = (i: number) => {
    setAuto(false);
    setAt(i);
  };
  const moving = auto && !rest;

  return (
    <div ref={root} className={cn("group/zoom @container w-full", className)}>
      <div className="grid items-center gap-8 @3xl:grid-cols-[minmax(0,.72fr)_minmax(0,1fr)] @3xl:gap-[5cqw]">
        <div className="@max-3xl:order-last">
          {children}
          <ul className={cn("border-b border-current/15", children && "mt-7 @3xl:mt-[3.5cqw]")}>
            {stops.map((s, i) => (
              <li key={s.title} className="relative border-t border-current/15">
                <button type="button" aria-expanded={i === at} onClick={() => choose(i)} className={cn("flex w-full items-center justify-between gap-4 py-4 text-left text-lg font-medium transition-opacity duration-200 @3xl:text-xl", i !== at && "opacity-55 hover:opacity-100")}>
                  {s.title}
                  <svg aria-hidden viewBox="0 0 16 16" className={cn("size-4 shrink-0 transition-transform duration-300", i === at && "rotate-45")} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><path d="M8 3v10M3 8h10" /></svg>
                </button>
                <div inert={i !== at} className={cn("grid transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(.3,.9,.3,1)] motion-reduce:transition-none", i === at ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")}>
                  <p className="overflow-hidden text-pretty pr-8 leading-relaxed opacity-75"><span className="block pb-5">{s.text}</span></p>
                </div>
                {/* The line fills up while the picture rests here, and the next stop starts when it is full. */}
                {moving && i === at && (
                  <span key={at} aria-hidden onAnimationEnd={() => setAt((at + 1) % stops.length)} className="absolute -top-px left-0 h-px w-full origin-left bg-current group-focus-within/zoom:[animation-play-state:paused] group-hover/zoom:[animation-play-state:paused] motion-reduce:hidden" style={{ animation: `guided-zoom-fill ${hold}s linear both` }} />
                )}
              </li>
            ))}
          </ul>
        </div>

        <div ref={frame} className="relative aspect-[5/4] w-full overflow-hidden rounded-[1.25rem] bg-current/10 @3xl:aspect-[1/1] @5xl:aspect-[6/5]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img ref={picture} src={image} alt={alt} draggable={false} onLoad={draw} className="absolute left-0 top-0 size-full max-w-none origin-top-left select-none object-cover will-change-transform" />
          {stops.map((s, i) => (
            <button key={s.title} type="button" data-dot aria-label={`Look at ${s.title}`} aria-pressed={i === at} onClick={() => choose(i)} className="group/dot absolute -left-5 -top-5 grid size-10 place-items-center rounded-full">
              <span className={cn("rounded-full border-2 border-white shadow-[0_1px_10px_rgb(0_0_0/45%)] transition-[width,height,background-color] duration-300", i === at ? "size-8 bg-white/15" : "size-3.5 bg-white group-hover/dot:size-5")} />
            </button>
          ))}
        </div>
      </div>
      <style href="guided-zoom" precedence="default">{"@keyframes guided-zoom-fill{from{transform:scaleX(0)}to{transform:scaleX(1)}}"}</style>
    </div>
  );
}
