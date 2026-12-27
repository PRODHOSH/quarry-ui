"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export type FilmContext = {
  canvas: HTMLCanvasElement;
  /** The tall element that gives the film its length. */
  track: HTMLElement;
  /** The pinned screen. Beats and labels live in here. */
  screen: HTMLElement;
  /** Reports how much of the film has loaded, 0 to 1. */
  progress: (n: number) => void;
};
export type FilmMount = (ctx: FilmContext) => Promise<() => void>;

type Props = {
  /** Starts the 3D scene and returns a function that stops it. */
  mount: FilmMount;
  /** The first frame as a picture. It shows at once, and stays if the browser has no WebGL. */
  poster?: string;
  /** For example `object-[72%_50%]`, to keep the subject in view on narrow screens. */
  posterClassName?: string;
  /** Set this when the canvas is see-through: the first picture then leaves once the film runs. */
  clear?: boolean;
  /** Length of the film in screens of scrolling. */
  screens?: number;
  className?: string;
  canvasClassName?: string;
  children: React.ReactNode;
};

/** A pinned, full screen film that plays as the visitor scrolls through it. */
export function Film({ mount, poster, posterClassName, clear, screens = 9, className, canvasClassName, children }: Props) {
  const track = useRef<HTMLElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");

  useEffect(() => {
    let stop: (() => void) | undefined;
    let gone = false;
    const ctx = {
      canvas: canvas.current!, track: track.current!, screen: screen.current!,
      progress: (n: number) => { if (bar.current) bar.current.style.transform = `scaleX(${n})`; },
    };
    document.fonts.ready
      .then(() => (gone ? undefined : mount(ctx)))
      .then((end) => {
        if (gone) { end?.(); return; }
        stop = end;
        setState("ready");
      })
      .catch((error) => { console.warn("Film could not start, showing the poster instead.", error); if (!gone) setState("failed"); });
    return () => { gone = true; stop?.(); };
  }, [mount]);

  return (
    <section ref={track} className={cn("relative", className)} style={{ height: state === "failed" ? "100svh" : `${screens * 100}svh` }}>
      {/* Until the film runs, only the opening words show. Their beat starts below zero, all the others wait. */}
      <div ref={screen} data-film={state} className={cn("group/film sticky top-0 h-svh w-full overflow-hidden", state !== "ready" && "[&_[data-beat]:not([data-beat^='-'])]:invisible")}>
        {poster && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={poster} alt="" fetchPriority="high" className={cn("absolute inset-0 size-full object-cover", clear && "transition-opacity duration-700", clear && state === "ready" && "opacity-0", posterClassName)} />
        )}
        <canvas ref={canvas} aria-hidden className={cn("absolute inset-0 size-full transition-opacity duration-700", state === "ready" ? "opacity-100" : "opacity-0", canvasClassName)} />
        {children}
        <span aria-hidden className={cn("absolute inset-x-0 bottom-0 z-30 h-0.5 overflow-hidden transition-opacity duration-700", state === "loading" ? "opacity-100" : "opacity-0")}>
          <span ref={bar} className="block h-full origin-left scale-x-0 bg-current transition-transform duration-500" />
        </span>
      </div>
    </section>
  );
}
