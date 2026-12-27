"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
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

const LINKS = 15;

/**
 * A lamp on a pull cord hanging over your content. Tug the cord and it clicks, the lamp swings and its light swings
 * with it. The room underneath is really lit, so it doubles as a light and dark switch.
 */
export function PullCord({
  children,
  on,
  defaultOn = false,
  onChange,
  shade = "#e8472b",
  glow = "#ffd9a0",
  night = "#161a3c",
  length = 150,
  className,
}: {
  /** Whatever the lamp shines on. */
  children: ReactNode;
  /** Control it yourself, or leave it out and use defaultOn. */
  on?: boolean;
  defaultOn?: boolean;
  onChange?: (on: boolean) => void;
  /** Colour of the lampshade. */
  shade?: string;
  /** Colour of the light. */
  glow?: string;
  /** Colour of the dark. */
  night?: string;
  /** Length of the cord in pixels. */
  length?: number;
  className?: string;
}) {
  const root = useRef<HTMLDivElement>(null);
  const lamp = useRef<HTMLDivElement>(null);
  const cord = useRef<SVGPathElement>(null);
  const bob = useRef<HTMLButtonElement>(null);
  const [own, setOwn] = useState(defaultOn);
  const lit = on ?? own;
  const live = useRef({ lit, length, change: () => {} });

  useEffect(() => {
    live.current = {
      lit,
      length,
      change: () => {
        setOwn(!lit);
        onChange?.(!lit);
      },
    };
    root.current?.dispatchEvent(new Event("redraw"));
  });

  useEffect(() => {
    const host = root.current, l = lamp.current, c = cord.current, b = bob.current;
    if (!host || !l || !c || !b) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)"), x = new Float32Array(LINKS), y = new Float32Array(LINKS), px = new Float32Array(LINKS), py = new Float32Array(LINKS);
    let W = 0, a = 0, va = 0, power = live.current.lit ? 1 : 0, held = false, armed = true, stretch = 0, ready = false, flick = 1;
    const hand = { x: 0, y: 0, ox: 0, oy: 0, moved: 0 };
    // The cord hangs from the rim of the shade, a little to the right.
    const root_at = () => {
      const s = Math.sin(a), k = Math.cos(a), r = l.offsetHeight, side = l.offsetWidth * 0.17;
      return [W / 2 - s * r + k * side, k * r + s * side - 6];
    };
    const run = runner(host, (dt) => {
      W = host.clientWidth;
      const { length, lit, change } = live.current, rest = length / (LINKS - 1);
      if (!ready) {
        ready = true;
        const [rx, ry] = root_at();
        for (let i = 0; i < LINKS; i++) {
          x[i] = px[i] = rx;
          y[i] = py[i] = ry + i * rest;
        }
        // A breath of air so it is already moving when you see it.
        if (!still.matches) va = 0.35;
      }
      if (still.matches) {
        a = va = 0;
        power = lit ? 1 : 0;
      } else {
        va = (va - a * 15 * dt) * Math.exp(-dt * 0.55);
        const pull = held ? stretch : 0;
        va += ((hand.x - W / 2) / 900 - a) * pull * 0.012 * dt * 60;
        a += va * dt;
        const steps = 3, h = dt / steps;
        for (let s = 0; s < steps; s++) {
          for (let i = 1; i < LINKS; i++) {
            const vx = (x[i] - px[i]) * 0.992, vy = (y[i] - py[i]) * 0.992;
            px[i] = x[i];
            py[i] = y[i];
            x[i] += vx;
            y[i] += vy + 2300 * h * h;
          }
          const [rx, ry] = root_at();
          for (let it = 0; it < 14; it++) {
            x[0] = rx;
            y[0] = ry;
            if (held) {
              x[LINKS - 1] = hand.x;
              y[LINKS - 1] = hand.y;
            }
            for (let i = 1; i < LINKS; i++) {
              const dx = x[i] - x[i - 1], dy = y[i] - y[i - 1], d = Math.hypot(dx, dy) || 1, f = ((d - rest) / d) * (held ? 0.42 : 0.5), first = i === 1 ? 0 : 1, end = i === LINKS - 1 && held ? 0 : 1;
              x[i - 1] += dx * f * first * (end ? 1 : 2);
              y[i - 1] += dy * f * first * (end ? 1 : 2);
              x[i] -= dx * f * end * (first ? 1 : 2);
              y[i] -= dy * f * end * (first ? 1 : 2);
            }
          }
        }
        const [rx, ry] = root_at();
        stretch = Math.max(0, Math.hypot(x[LINKS - 1] - rx, y[LINKS - 1] - ry) - length);
        // The switch clicks once per tug, on the way down.
        if (held && armed && stretch > 26) {
          armed = false;
          change();
          va += Math.random() > 0.5 ? 0.5 : -0.5;
        }
        // Old bulbs warm up. They also stutter as they do.
        const goal = live.current.lit ? 1 : 0;
        power += (goal - power) * (1 - Math.exp(-dt * (goal ? 9 : 16)));
        flick = goal && power < 0.9 ? 0.72 + Math.random() * 0.4 : 1;
      }
      let d = `M${x[0].toFixed(1)} ${y[0].toFixed(1)}`;
      for (let i = 1; i < LINKS - 1; i++) d += `Q${x[i].toFixed(1)} ${y[i].toFixed(1)} ${((x[i] + x[i + 1]) / 2).toFixed(1)} ${((y[i] + y[i + 1]) / 2).toFixed(1)}`;
      c.setAttribute("d", `${d}L${x[LINKS - 1].toFixed(1)} ${y[LINKS - 1].toFixed(1)}`);
      const tip = Math.atan2(x[LINKS - 2] - x[LINKS - 1], y[LINKS - 1] - y[LINKS - 2]);
      b.style.transform = `translate(${x[LINKS - 1]}px, ${y[LINKS - 1]}px) translate(-50%, -14px) rotate(${tip}rad)`;
      l.style.transform = `translateX(-50%) rotate(${a}rad)`;
      const r = l.offsetHeight, s = host.style;
      s.setProperty("--lx", `${W / 2 - Math.sin(a) * r}px`);
      s.setProperty("--ly", `${Math.cos(a) * r}px`);
      s.setProperty("--tilt", `${a}rad`);
      s.setProperty("--on", String(Math.min(1, power * flick)));
      return !still.matches && (held || Math.abs(a) + Math.abs(va) > 0.003 || Math.abs(power - (live.current.lit ? 1 : 0)) > 0.002 || Math.abs(x[LINKS - 1] - px[LINKS - 1]) + Math.abs(y[LINKS - 1] - py[LINKS - 1]) > 0.02);
    });
    const at = (e: PointerEvent) => {
      const r = host.getBoundingClientRect(), k = host.clientWidth / r.width;
      return [(e.clientX - r.left) * k, (e.clientY - r.top) * k];
    };
    const down = (e: PointerEvent) => {
      if (e.button || still.matches) return;
      b.setPointerCapture(e.pointerId);
      const [mx, my] = at(e);
      Object.assign(hand, { ox: x[LINKS - 1] - mx, oy: y[LINKS - 1] - my, x: x[LINKS - 1], y: y[LINKS - 1], moved: 0 });
      held = armed = true;
      run.poke();
    };
    const move = (e: PointerEvent) => {
      if (!held) return;
      const [mx, my] = at(e), [rx, ry] = root_at();
      hand.moved = Math.max(hand.moved, Math.hypot(mx + hand.ox - x[LINKS - 1], my + hand.oy - y[LINKS - 1]));
      // The cord gives a little, then more slowly the further it goes.
      const dx = mx + hand.ox - rx, dy = my + hand.oy - ry, d = Math.hypot(dx, dy) || 1, max = live.current.length, over = Math.max(0, d - max), far = Math.min(d, max) + over / (1 + over / 70);
      hand.x = rx + (dx / d) * far;
      hand.y = ry + (dy / d) * far;
      run.poke();
    };
    const up = () => {
      held = false;
      stretch = 0;
      run.poke();
    };
    // A plain click or the keyboard gives the cord a short tug of its own.
    const click = () => {
      if (!armed) return void (armed = true);
      if (!still.matches) {
        py[LINKS - 1] -= 13;
        px[LINKS - 1] += 3;
        va += 0.45;
      }
      live.current.change();
      run.poke();
    };
    b.addEventListener("pointerdown", down);
    b.addEventListener("pointermove", move);
    b.addEventListener("pointerup", up);
    b.addEventListener("pointercancel", up);
    b.addEventListener("click", click);
    host.addEventListener("redraw", run.poke);
    return () => {
      run.stop();
      b.removeEventListener("pointerdown", down);
      b.removeEventListener("pointermove", move);
      b.removeEventListener("pointerup", up);
      b.removeEventListener("pointercancel", up);
      b.removeEventListener("click", click);
      host.removeEventListener("redraw", run.poke);
    };
  }, []);

  return (
    <div ref={root} data-on={lit || undefined} className={cn("@container relative isolate w-full overflow-hidden", className)} style={{ "--on": lit ? 1 : 0, "--lx": "50%", "--ly": "30%", "--glow": glow, "--night": night } as CSSProperties}>
      {children}
      {/* The dark, with a pool of light cut out of it that follows the lamp. */}
      <div aria-hidden className="pointer-events-none absolute inset-0 z-10 mix-blend-multiply" style={{ background: "color-mix(in srgb, var(--night) 82%, #6b78b8)", opacity: "calc(1 - var(--on))" }} />
      <div aria-hidden className="pointer-events-none absolute -inset-x-1/3 bottom-0 top-0 z-10 mix-blend-multiply" style={{ opacity: "var(--on)", background: "radial-gradient(ellipse 58% 88% at calc(20% + var(--lx) * .6) 74%, #fff 0 34%, color-mix(in srgb,var(--glow) 72%,#7a4a20) 62%, color-mix(in srgb,var(--night) 60%,#4a2a18) 100%)" }} />
      <div
        aria-hidden
        className="pointer-events-none absolute z-10 h-[150%] w-[190cqw] origin-top mix-blend-soft-light"
        style={{ left: "calc(var(--lx) - 95cqw)", top: "calc(var(--ly) - 10px)", rotate: "var(--tilt)", opacity: "calc(var(--on) * .85)", background: "conic-gradient(from 137deg at 50% 0, transparent 0, var(--glow) 9deg 77deg, transparent 86deg)", mask: "linear-gradient(#000, transparent 72%)" }}
      />
      <div ref={lamp} aria-hidden className="pointer-events-none absolute left-1/2 top-0 z-20 w-[clamp(9rem,20cqw,15rem)] origin-top" style={{ transform: "translateX(-50%)" }}>
        <svg viewBox="0 0 240 230" className="block w-full overflow-visible">
          <defs>
            <linearGradient id="cord-shade" x2="1"><stop stopColor={`color-mix(in oklab, ${shade} 60%, #1a0603)`} /><stop offset=".3" stopColor={`color-mix(in oklab, ${shade} 86%, #fff)`} /><stop offset=".55" stopColor={shade} /><stop offset="1" stopColor={`color-mix(in oklab, ${shade} 52%, #1a0603)`} /></linearGradient>
            <radialGradient id="cord-inside" cy=".2"><stop stopColor="#fff" /><stop offset=".5" stopColor={glow} /><stop offset="1" stopColor={`color-mix(in oklab, ${glow} 60%, ${shade})`} /></radialGradient>
          </defs>
          <path d="M120-400V96" stroke="#22242c" strokeWidth="4" />
          <path d="M108 92h24l5 26h-34z" fill="#c9a24e" /><path d="M104 112h32v8h-32z" fill="#8f6d2a" />
          {/* The bulb hangs just below the rim. */}
          <circle cx="120" cy="208" r="20" fill="#54524e" /><circle cx="120" cy="208" r="20" fill="#fff7e4" style={{ opacity: "var(--on)" }} />
          <circle cx="120" cy="210" r="62" fill={glow} className="mix-blend-screen" style={{ opacity: "calc(var(--on) * .75)", filter: "blur(18px)" }} />
          <ellipse cx="120" cy="204" rx="112" ry="15" fill="#2a1410" /><ellipse cx="120" cy="204" rx="112" ry="15" fill="url(#cord-inside)" style={{ opacity: "var(--on)" }} />
          <path d="M103 119h34c8 26 78 38 95 84a112 14 0 0 1-224 0C25 157 95 145 103 119Z" fill="url(#cord-shade)" />
          <path d="M8 203a112 14 0 0 0 224 0" fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth="1.5" />
          <path d="M103 119h34c8 26 78 38 95 84a112 14 0 0 1-224 0C25 157 95 145 103 119Z" fill="#07060c" style={{ opacity: "calc((1 - var(--on)) * .45)" }} />
        </svg>
      </div>
      <svg aria-hidden className="pointer-events-none absolute inset-0 z-20 size-full overflow-visible"><path ref={cord} fill="none" stroke="#efe6d2" strokeWidth="2.2" strokeLinecap="round" strokeDasharray="4 2.2" /></svg>
      <button ref={bob} type="button" role="switch" aria-checked={lit} aria-label="Lamp" className="absolute left-0 top-0 z-20 grid h-16 w-14 origin-[50%_14px] cursor-grab touch-none place-items-start justify-center outline-none active:cursor-grabbing [&:focus-visible>svg]:outline-2">
        <svg viewBox="0 0 26 46" className="mt-2.5 h-11 w-[26px] rounded-full outline-offset-4 outline-white drop-shadow-[0_4px_5px_rgb(0_0_0/50%)]">
          <path d="M13 0c3 4 11 16 11 29a11 14 0 0 1-22 0C2 16 10 4 13 0Z" fill="#c9a24e" /><path d="M9 14c-3 6-4 12-3 18" stroke="#fff" strokeOpacity=".7" strokeWidth="2.4" strokeLinecap="round" fill="none" />
        </svg>
      </button>
    </div>
  );
}
