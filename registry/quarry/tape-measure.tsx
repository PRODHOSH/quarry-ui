"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/** Calls frame() while the element can be seen. Return true to keep going, or nothing to rest until the next poke(). */
function runner(host: HTMLElement, frame: (dt: number) => boolean | void) {
  let raf = 0, last = 0, seen = false;
  const tick = (now: number) => {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (frame(dt) && seen && !document.hidden) raf ||= requestAnimationFrame(tick);
  };
  const poke = () => {
    if (raf || !seen || document.hidden) return;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  };
  const io = new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    poke();
  });
  const ro = new ResizeObserver(poke);
  io.observe(host);
  ro.observe(host);
  document.addEventListener("visibilitychange", poke);
  return {
    poke,
    stop() {
      cancelAnimationFrame(raf);
      raf = -1;
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", poke);
    },
  };
}

/**
 * A number input you pull out. The steel blade slides from its case, locks where you let go, and droops if you ask for
 * more than there is. Press the button on the case and it whips back in. Underneath it is a normal slider.
 */
export function TapeMeasure({
  label,
  min = 0,
  max = 100,
  step = 1,
  major = 10,
  value,
  defaultValue = min,
  onChange,
  format = String,
  name,
  shell = "#d8402a",
  blade = "#f8cf32",
  className,
}: {
  /** What is being measured. Read out to people who cannot see it. */
  label: string;
  min?: number;
  max?: number;
  step?: number;
  /** How often a number is printed on the blade. */
  major?: number;
  value?: number;
  defaultValue?: number;
  onChange?: (value: number) => void;
  /** Turns the number into words, for example 40 into "£40k". */
  format?: (value: number) => string;
  /** Sends the value along with a form. */
  name?: string;
  /** Colour of the case. */
  shell?: string;
  blade?: string;
  className?: string;
}) {
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [own, setOwn] = useState(defaultValue);
  const [room, setRoom] = useState(900);
  const amount = Math.min(max, Math.max(min, value ?? own));
  const live = useRef({ amount, set: (() => {}) as (v: number) => void, min, max, step });
  const snap = useRef(() => {});
  const wake = useRef(() => {});
  const digits = (String(step).split(".")[1] ?? "").length;

  useEffect(() => {
    live.current = {
      amount,
      min,
      max,
      step,
      set: (v) => {
        const n = Number(Math.min(max, Math.max(min, min + Math.round((v - min) / step) * step)).toFixed(digits));
        if (n === live.current.amount) return;
        live.current.amount = n;
        setOwn(n);
        onChange?.(n);
      },
    };
    wake.current();
  });

  useEffect(() => {
    const el = root.current!, box = el.querySelector<HTMLElement>("[data-case]")!, slot = el.querySelector<HTMLElement>("[data-slot]")!, strip = el.querySelector<HTMLElement>("[data-strip]")!, still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let x = -1, v = 0, held = false, grab = 0, pull = 0, droop = 0, dv = 0, kick = 0, kv = 0, whip = false;
    const ro = new ResizeObserver(() => setRoom(slot.clientWidth));
    ro.observe(slot);
    const run = runner(el, (dt) => {
      const { amount, min, max } = live.current, full = slot.clientWidth - 22, want = held ? pull : ((amount - min) / (max - min)) * full, over = Math.max(0, want - full);
      if (x < 0 || still.matches) [x, v] = [Math.min(want, full), 0];
      const n = Math.max(1, Math.ceil(dt / 0.006)), h = dt / n, target = Math.max(0, Math.min(want, full + (over * 26) / (over + 60)));
      for (let i = 0; i < n; i++) {
        if (whip) v -= 9000 * h;
        else v += ((target - x) * (held ? 1500 : 520) - v * (held ? 70 : 38)) * h;
        x += v * h;
        if (x < 0) {
          // The hook hits the case, and the whole thing jumps.
          kv -= Math.min(900, -v * 0.32);
          x = 0;
          v = whip && v < -300 ? -v * 0.16 : 0;
          if (Math.abs(v) < 60) whip = false;
        }
        dv += ((held ? Math.min(7, over * 0.09) : 0) + (x / full) * 0.7 - droop) * 160 * h - dv * 9 * h;
        droop += dv * h;
        kv += (-kick * 700 - kv * 24) * h;
        kick += kv * h;
      }
      strip.style.transform = `translateX(${(x - full).toFixed(2)}px)`;
      slot.style.transform = `translateX(${kick.toFixed(2)}px) rotate(${droop.toFixed(3)}deg)`;
      box.style.transform = `translateX(${kick.toFixed(2)}px) rotate(${(kick * 0.16).toFixed(3)}deg)`;
      return held || whip || Math.abs(target - x) > 0.1 || Math.abs(v) > 1 || Math.abs(dv) > 0.02 || Math.abs(kick) > 0.05 || Math.abs(kv) > 1;
    });
    const down = (e: PointerEvent) => {
      if (e.button) return;
      e.preventDefault();
      input.current?.focus({ preventScroll: true, focusVisible: false } as FocusOptions);
      const s = slot.getBoundingClientRect();
      held = true;
      whip = false;
      grab = e.clientX - s.left - x;
      // Pressing the empty table past the hook pulls the blade out to the finger.
      if (Math.abs(grab) > 60) grab = 0;
      strip.setPointerCapture?.(e.pointerId);
      move(e);
    };
    const move = (e: PointerEvent) => {
      if (!held) return;
      const { min, max, set } = live.current;
      pull = Math.max(0, e.clientX - slot.getBoundingClientRect().left - grab);
      set(min + (Math.min(1, pull / (slot.clientWidth - 22))) * (max - min));
      run.poke();
    };
    const up = () => {
      held = false;
      run.poke();
    };
    snap.current = () => {
      whip = !still.matches && x > 4;
      live.current.set(live.current.min);
      run.poke();
    };
    wake.current = run.poke;
    const area = el.querySelector<HTMLElement>("[data-area]")!;
    area.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      ro.disconnect();
      run.stop();
      area.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, []);

  // A short blade prints fewer numbers, so they never run into each other.
  const span = max - min, need = (Math.max(String(max).length, 2) * 11 + 12) / ((room * major) / span), gap = major * ([1, 2, 5, 10, 20, 50].find((n) => n >= need) ?? 100);
  const marks = Array.from({ length: Math.floor(span / gap + 1e-6) + 1 }, (_, i) => Number((min + i * gap).toFixed(digits))), fine = (gap / 10 / span) * room < 3.5 ? gap / 5 : gap / 10;
  return (
    <div ref={root} className={cn("relative flex w-full select-none items-end [--h:3rem] [--s:8.5rem] sm:[--h:3.5rem] sm:[--s:11rem]", className)}>
      <div data-case className="relative z-10 shrink-0" style={{ width: "var(--s)", height: "calc(var(--s) * 0.9)" }}>
        <svg aria-hidden viewBox="0 0 200 180" className="absolute inset-0 size-full overflow-visible drop-shadow-[0_12px_12px_rgb(0_0_0/28%)]">
          <path d="M34 4h92c44 0 70 26 70 68v96a8 8 0 0 1-8 8H18a14 14 0 0 1-14-14V38A34 34 0 0 1 38 4Z" fill="#1d1c1b" />
          <path d="M40 14h84c40 0 62 22 62 58v64H60a46 46 0 0 1-46-46V40a26 26 0 0 1 26-26Z" fill={shell} />
          <path d="M40 14h84c40 0 62 22 62 58v8C176 40 150 26 118 26H46c-18 0-30 8-32 24V40a26 26 0 0 1 26-26Z" fill="#fff" opacity=".22" />
          <circle cx="98" cy="84" r="55" fill="#1d1c1b" />
          <circle cx="98" cy="84" r="50" fill="#f3efe6" />
          <circle cx="98" cy="84" r="50" fill="none" stroke="#000" strokeOpacity=".14" strokeWidth="3" />
          {[[28, 160], [172, 160]].map(([x, y]) => <g key={x}><circle cx={x} cy={y} r="6" fill="#8d8a84" /><path d={`M${x - 4} ${y}h8M${x} ${y - 4}v8`} stroke="#3b3935" strokeWidth="1.8" /></g>)}
        </svg>
        <output className="absolute left-[24%] top-[19%] grid h-[56%] w-[50%] place-items-center text-center text-[calc(var(--s)*0.145)] font-bold leading-none tabular-nums tracking-tight text-[#1d1c1b]">{format(amount)}</output>
        <button type="button" aria-label="Let the tape run back" onClick={() => snap.current()} className="absolute left-[30%] top-[-5%] h-[9%] w-[26%] rounded-t-md bg-[#3b3935] shadow-[inset_0_2px_0_rgb(255_255_255/25%)] transition-transform duration-75 before:absolute before:-inset-3 active:translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current" />
      </div>
      <div data-area className="relative -ml-2 min-w-0 flex-1 cursor-grab touch-pan-y pb-1.5 pt-8 active:cursor-grabbing">
        <div data-slot className="relative h-[var(--h)] origin-left" style={{ clipPath: "inset(-10px -40px -60px -14px)" }}>
          <div data-strip className="absolute inset-y-0 left-0 right-[22px]">
            <div className="absolute inset-0 overflow-hidden" style={{ background: `linear-gradient(rgb(255 255 255/45%), transparent 22%, transparent 70%, rgb(0 0 0/22%)), ${blade}` }}>
              {/* Zero is at the hook, like on a real tape, so the number at the mouth of the case is the length. */}
              {(["top", "bottom"] as const).map((side) => <span key={side} className="absolute inset-x-0" style={{ [side]: 0, height: side === "top" ? "24%" : "16%", backgroundImage: `repeating-linear-gradient(to left, #1d1c1b 0 1.5px, transparent 1.5px ${(fine / span) * 100}%)` }} />)}
              {marks.map((m, i) => (
                <span key={m} className="absolute inset-y-0" style={{ right: `${((m - min) / span) * 100}%` }}>
                  <span className="absolute right-0 top-0 h-[46%] w-[2px] bg-[#1d1c1b]" />
                  {i > 0 && <span className={cn("absolute right-1.5 top-[36%] whitespace-nowrap text-[calc(var(--h)*0.32)] font-bold leading-none tabular-nums", i % 5 ? "text-[#1d1c1b]" : "text-[#c1271a]")}>{m}</span>}
                </span>
              ))}
            </div>
            {/* More blade behind the zero mark, for when it is pulled past the end. */}
            <span className="absolute inset-y-0 right-full w-20" style={{ background: `linear-gradient(rgb(255 255 255/45%), transparent 22%, transparent 70%, rgb(0 0 0/22%)), ${blade}` }} />
            <span className="absolute -right-[11px] -top-1 h-[calc(100%+13px)] w-[13px] rounded-[2px_3px_4px_4px] bg-[linear-gradient(90deg,#8d8a84,#f1efea_45%,#a6a39c)] shadow-[2px_3px_5px_rgb(0_0_0/30%)]" />
            <span className="absolute right-1 top-1/2 flex -translate-y-1/2 flex-col gap-2">{[0, 1].map((i) => <span key={i} className="size-1.5 rounded-full bg-[#8d8a84] shadow-[inset_0_1px_1px_rgb(0_0_0/50%)]" />)}</span>
          </div>
        </div>
        <input ref={input} type="range" aria-label={label} aria-valuetext={format(amount)} name={name} min={min} max={max} step={step} value={amount} onChange={(e) => live.current.set(Number(e.target.value))} className="peer pointer-events-none absolute inset-x-0 bottom-0 h-px opacity-0" />
        <span aria-hidden className="pointer-events-none absolute -inset-x-1 bottom-0 top-6 rounded-lg peer-focus-visible:outline-2 peer-focus-visible:outline-current" />
      </div>
    </div>
  );
}
