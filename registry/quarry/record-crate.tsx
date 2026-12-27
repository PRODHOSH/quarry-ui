"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export type Sleeve = { title: string; artist: string; note?: string; cover: string; /** Colour of the paper label on the record. */ label?: string };

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const smooth = (t: number) => t * t * (3 - 2 * t);

/**
 * A crate of records you flip through with a finger. The sleeves fall forward one at a time, and the one you stop at
 * can be pulled out, with the record sliding from its side and starting to turn.
 */
export function RecordCrate({
  records,
  name = "Records",
  wood = "#c8965a",
  className,
}: {
  records: Sleeve[];
  /** Stencilled on the front of the crate. */
  name?: string;
  wood?: string;
  className?: string;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const world = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const [out, setOut] = useState(false);
  // Position in the crate, its speed, where it is heading, and how far the chosen sleeve has been pulled.
  const s = useRef({ p: -0.6, v: 0, to: 0, held: false, pull: 0, pv: 0, raf: 0, last: 0, seen: false });
  const last = records.length - 1;

  const draw = useCallback(() => {
    const el = world.current;
    if (!el) return;
    const { p, pull } = s.current, size = el.clientWidth;
    const front = clamp(Math.round(s.current.to), 0, records.length - 1);
    el.querySelectorAll<HTMLElement>("[data-sleeve]").forEach((sleeve, i) => {
      const d = i - p, f = smooth(clamp(-d, 0, 1)), chosen = i === front ? pull : 0;
      // Ahead they lean back on each other. Once flipped they tip forward and drop behind the front board.
      const done = clamp(-d - 1, 0, 4), angle = d >= 0 ? 13 + Math.min(d, 7) * 1.3 : 13 - f * 17 - Math.sin(Math.PI * clamp(-d, 0, 1)) * 17;
      const z = d >= 0 ? -d * size * 0.085 : size * (0.05 * f + done * 0.014), sink = f * f * 0.505 + done * 0.012;
      const e = smooth(clamp(chosen, 0, 1)), more = chosen - e;
      sleeve.style.transform = `translate3d(${-size * 0.20 * chosen}px, ${size * (sink - 0.43 * e - 0.05 * more)}px, ${z + size * 0.34 * e}px) rotateX(${angle * (1 - e) + 19 * e}deg) rotateY(${e * 7}deg)`;
      sleeve.style.clipPath = sink > 0.001 ? `inset(-2% -2% ${sink * 100}% -2%)` : "";
      sleeve.style.setProperty("--dim", String(clamp(d > 0 ? 0.10 + d * 0.085 : f * 0.34, 0, 0.62) * (1 - e)));
      sleeve.style.setProperty("--out", String(clamp((chosen - 0.35) / 0.65, 0, 1.1)));
      sleeve.style.visibility = d > 7.5 || d < -7 ? "hidden" : "";
    });
  }, [records.length]);

  const wake = useCallback(() => {
    const m = s.current;
    if (m.raf || !m.seen) return;
    m.last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.032, (now - m.last) / 1000);
      m.last = now;
      const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
      m.v = (m.v + (m.to - m.p) * 150 * dt) * Math.exp(-dt * 17);
      m.p += m.v * dt;
      const goal = Number(stage.current?.dataset.out ?? 0);
      m.pv = (m.pv + (goal - m.pull) * 105 * dt) * Math.exp(-dt * 13);
      m.pull += m.pv * dt;
      if (calm) Object.assign(m, { p: m.to, v: 0, pull: goal, pv: 0 });
      draw();
      const rest = !m.held && Math.abs(m.to - m.p) + Math.abs(m.v) * 0.05 + Math.abs(goal - m.pull) + Math.abs(m.pv) * 0.05 < 0.0015;
      m.raf = rest ? 0 : requestAnimationFrame(tick);
    };
    m.raf = requestAnimationFrame(tick);
  }, [draw]);

  const go = useCallback((i: number) => {
    s.current.to = clamp(i, 0, last);
    setAt(Math.round(s.current.to));
    setOut(false);
  }, [last]);

  useEffect(wake, [wake, at, out]);
  useEffect(() => {
    const el = stage.current, m = s.current;
    if (!el) return;
    draw();
    const io = new IntersectionObserver(([e]) => {
      m.seen = e.isIntersecting;
      if (m.seen) wake();
    }, { threshold: 0.25 });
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

  const grip = useRef<{ x: number; y: number; from: number; moved: number; t: number; speed: number } | null>(null);
  const down = (e: React.PointerEvent) => {
    if (e.button) return;
    grip.current = { x: e.clientX, y: e.clientY, from: s.current.to, moved: 0, t: e.timeStamp, speed: 0 };
  };
  const move = (e: React.PointerEvent) => {
    const g = grip.current;
    if (!g) return;
    // Towards you or to the left flips forward. On touch only sideways, so the page can still scroll.
    const d = (g.x - e.clientX) * 1 + (e.pointerType === "touch" ? 0 : e.clientY - g.y), step = d / 95 - g.moved;
    if (!s.current.held) {
      if (Math.abs(d) < 7) return;
      s.current.held = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      setOut(false);
    }
    g.speed = g.speed * 0.6 + (step / Math.max(0.008, (e.timeStamp - g.t) / 1000)) * 0.4;
    g.t = e.timeStamp;
    g.moved = d / 95;
    s.current.to = clamp(g.from + g.moved, -0.35, last + 0.35);
    setAt(clamp(Math.round(s.current.to), 0, last));
    wake();
  };
  const up = () => {
    const g = grip.current;
    grip.current = null;
    if (!g || !s.current.held) return;
    setTimeout(() => void (s.current.held = false));
    go(Math.round(s.current.to + clamp(g.speed * 0.16, -2, 2)));
    wake();
  };
  const press = (i: number) => {
    if (s.current.held) return;
    if (i !== at) go(i);
    else setOut((o) => !o);
  };
  const key = (e: React.KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (step) {
      e.preventDefault();
      go(at + step);
    } else if (e.key === "Escape") setOut(false);
  };
  const now = records[at];

  return (
    <div className={cn("@container w-full", className)}>
      <div className="flex flex-col items-center gap-[4cqw] @3xl:flex-row @3xl:gap-[3cqw]">
        <div
          ref={stage}
          data-out={out ? 1 : 0}
          role="group"
          aria-label="Crate of records. Use the arrow keys to flip through."
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          onKeyDown={key}
          className="relative flex w-full cursor-grab touch-pan-y select-none justify-center [perspective-origin:50%_12%] [perspective:1500px] active:cursor-grabbing @3xl:w-[62%]"
        >
          <div ref={world} className="relative mb-[7cqw] mt-[20cqw] w-[min(62cqw,25rem)] [transform-style:preserve-3d] @3xl:mt-[13cqw] @3xl:w-[min(36cqw,27rem)]" style={{ transform: "rotateX(-19deg)", aspectRatio: "1/1" }}>
            <Board wood={wood} className="bottom-0 h-[62%]" style={{ transform: "translateZ(calc(min(62cqw,25rem) * -.72))", filter: "brightness(.62)" }} />
            <Side wood={wood} side="left" />
            <Side wood={wood} side="right" />
            {records.map((r, i) => (
              <button
                key={r.title}
                type="button"
                data-sleeve
                tabIndex={i === at ? 0 : -1}
                aria-label={i === at ? `${out ? "Put back" : "Pull out"} ${r.title} by ${r.artist}` : `Flip to ${r.title} by ${r.artist}`}
                aria-pressed={i === at ? out : undefined}
                onClick={() => press(i)}
                className="group/sleeve absolute inset-x-[3.5%] bottom-[2%] aspect-square origin-bottom cursor-[inherit] outline-none will-change-transform [transform-style:preserve-3d]"
              >
                <span aria-hidden className="absolute inset-[2.5%] rounded-full" style={{ transform: "translate3d(calc(var(--out,0)*54%),0,-1px)", opacity: "calc(var(--out,0)*40)", background: "radial-gradient(circle,#0b0b0c 0 17%,#17171a 17.5% 19%,#0e0e10 19.5%)" }}>
                  <span className={cn("absolute inset-0 rounded-full motion-safe:animate-[spin_1.8s_linear_infinite]", !(out && i === at) && "[animation-play-state:paused]")} style={{ background: "repeating-radial-gradient(circle,transparent 0 1.6px,rgb(255 255 255/.045) 2px 2.4px)" }}>
                    <span className="absolute inset-[33%] grid place-items-center rounded-full" style={{ background: r.label ?? "#e9512f" }}>
                      <span className="absolute inset-x-[16%] top-[20%] truncate text-center text-[clamp(5px,1cqw,9px)] font-semibold text-black/75">{r.title}</span>
                      <span className="size-[9%] rounded-full bg-[#efe9dc] shadow-[inset_0_1px_2px_rgb(0_0_0/60%)]" />
                    </span>
                  </span>
                  {/* The shine stays still while the record turns. */}
                  <span className="absolute inset-0 rounded-full mix-blend-screen" style={{ background: "conic-gradient(from 20deg,transparent 0 8%,rgb(255 255 255/.20) 13%,transparent 19% 52%,rgb(255 255 255/.15) 60%,transparent 67%)" }} />
                </span>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={r.cover} alt="" draggable={false} className="absolute inset-0 size-full rounded-[2px] object-cover shadow-[0_1px_0_rgb(255_255_255/45%)_inset,0_10px_30px_-8px_rgb(0_0_0/55%)]" />
                <span aria-hidden className="absolute inset-0 rounded-[2px] bg-black" style={{ opacity: "var(--dim,0)" }} />
                <span aria-hidden className="absolute inset-0 rounded-[2px] bg-[linear-gradient(105deg,rgb(255_255_255/16%),transparent_32%_78%,rgb(0_0_0/16%))] ring-inset ring-white/80 group-focus-visible/sleeve:ring-4" />
              </button>
            ))}
            <Board wood={wood} className="pointer-events-none bottom-[-3%] h-[47%]" style={{ transform: "translateZ(calc(min(62cqw,25rem) * .26))" }}>
              <span className="absolute left-1/2 top-[15%] h-[15%] w-[26%] -translate-x-1/2 rounded-full bg-[#1d120a] shadow-[inset_0_5px_8px_#000,0_1px_0_rgb(255_255_255/35%)]" />
              <span className="absolute inset-x-0 bottom-[13%] text-center font-[family-name:var(--crate-font,inherit)] text-[clamp(1.2rem,4.6cqw,3.25rem)] font-black uppercase leading-none tracking-[.04em] text-[#2a1608]/75 mix-blend-multiply">{name}</span>
            </Board>
          </div>
        </div>
        <div className="flex w-full max-w-md flex-col items-center gap-6 text-center @3xl:w-[38%] @3xl:items-start @3xl:text-left">
          <div aria-live="polite" className="min-h-[7rem] @3xl:min-h-[9.5rem]">
            <div key={at} className="motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-300">
              <p className="text-base opacity-70">{now.artist}</p>
              <p className="mt-2 text-balance text-[clamp(2rem,4.6cqw,3.75rem)] leading-[.98]" style={{ fontFamily: "var(--crate-title, inherit)" }}>{now.title}</p>
              {now.note && <p className="mt-3 text-sm opacity-70">{now.note}</p>}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Step label="Previous record" onClick={() => go(at - 1)} off={at === 0} flip />
            <Step label="Next record" onClick={() => go(at + 1)} off={at === last} />
            <button type="button" onClick={() => setOut((o) => !o)} className="ml-1 h-11 rounded-full bg-current px-5 text-sm font-medium transition-[scale] duration-150 active:scale-[.97]">
              <span className="text-[var(--crate-ground,#fff)]">{out ? "Put it back" : "Pull it out"}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

const grain = (wood: string) =>
  `repeating-linear-gradient(1.5deg,rgb(60 25 0/.10) 0 1px,transparent 1px 7px),repeating-linear-gradient(-.8deg,rgb(255 240 210/.12) 0 2px,transparent 2px 13px),linear-gradient(color-mix(in oklab,${wood} 88%,#fff),${wood} 30%,color-mix(in oklab,${wood} 86%,#2a1200))`;

function Board({ wood, className, style, children }: { wood: string; className?: string; style?: React.CSSProperties; children?: React.ReactNode }) {
  return (
    <div aria-hidden className={cn("absolute inset-x-[-3%] rounded-[3px] border-t-[5px] shadow-[inset_0_0_0_1px_rgb(60_25_0/18%)]", className)} style={{ ...style, background: grain(wood), borderColor: `color-mix(in oklab, ${wood} 55%, #fff1d8)` }}>
      {children}
    </div>
  );
}

function Side({ wood, side }: { wood: string; side: "left" | "right" }) {
  const left = side === "left";
  return (
    <div
      aria-hidden
      className="absolute bottom-[-2%] h-[56%] w-[98%] rounded-[2px] border-t-[5px]"
      style={{ [side]: "-3%", transformOrigin: left ? "0 50%" : "100% 50%", transform: `translateZ(calc(min(62cqw,25rem) * .26)) rotateY(${left ? 90 : -90}deg)`, background: grain(wood), borderColor: `color-mix(in oklab, ${wood} 60%, #fff1d8)`, filter: "brightness(.72)" }}
    />
  );
}

function Step({ label, onClick, off, flip }: { label: string; onClick: () => void; off: boolean; flip?: boolean }) {
  return (
    <button type="button" aria-label={label} onClick={onClick} disabled={off} className="grid size-11 place-items-center rounded-full border border-current/25 transition-[scale,opacity] duration-150 active:scale-[.96] disabled:opacity-35">
      <svg viewBox="0 0 24 24" className={cn("size-5", flip && "-scale-x-100")} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 12h14m-6-6 6 6-6 6" />
      </svg>
    </button>
  );
}
