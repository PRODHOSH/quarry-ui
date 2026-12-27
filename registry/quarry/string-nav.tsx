"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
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

const N = 180;
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];

/** One plucked string, worked out the way a real one rings: a burst of noise going round a short loop and losing its edge. */
function ring(ctx: AudioContext, where: number, hard: number) {
  const f = 164.81 * 2 ** (SCALE[Math.min(SCALE.length - 1, Math.floor(where * SCALE.length))] / 12), len = Math.round(ctx.sampleRate / f), out = ctx.createBuffer(1, ctx.sampleRate * 1.8, ctx.sampleRate), d = out.getChannelData(0), loop = new Float32Array(len).map(() => Math.random() * 2 - 1);
  for (let k = 0; k < 2; k++) for (let i = 0; i < len; i++) loop[i] = (loop[i] + loop[(i + 1) % len]) / 2;
  for (let i = 0, p = 0; i < d.length; i++, p = (p + 1) % len) {
    d[i] = loop[p];
    loop[p] = (loop[p] + loop[(p + 1) % len]) * 0.4985;
  }
  const s = ctx.createBufferSource(), g = ctx.createGain();
  s.buffer = out;
  g.gain.setValueAtTime(0.1 + 0.22 * hard, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.7);
  s.connect(g).connect(ctx.destination);
  s.start();
}

/**
 * A navigation bar strung like an instrument. One string runs under the links. Run the cursor across it and it bends,
 * slips off and rings. The current page is where the string is held down.
 */
export function StringNav({
  links,
  active = 0,
  onSelect,
  brand,
  action,
  string = "currentColor",
  accent = "#f2542d",
  sound = false,
  className,
}: {
  links: { label: string; href: string }[];
  /** Index of the current page. */
  active?: number;
  onSelect?: (index: number) => void;
  brand?: ReactNode;
  /** Sits at the far end, usually a button. */
  action?: ReactNode;
  string?: string;
  /** Colour of the held part of the string. */
  accent?: string;
  /** Play the note too. Off unless you ask for it. */
  sound?: boolean;
  className?: string;
}) {
  const nav = useRef<HTMLElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const [here, setHere] = useState(active);
  const [last, setLast] = useState(active);
  const live = useRef({ here, sound });
  if (last !== active) {
    setLast(active);
    setHere(active);
  }

  useEffect(() => {
    live.current = { here, sound };
    svg.current?.dispatchEvent(new Event("redraw"));
  }, [here, sound]);

  useEffect(() => {
    const host = nav.current, el = svg.current;
    if (!host || !el) return;
    const paths = Array.from(el.querySelectorAll("path")), pegs = Array.from(el.querySelectorAll("circle")), y = new Float32Array(N), v = new Float32Array(N), ghosts = [new Float32Array(N), new Float32Array(N)], still = matchMedia("(prefers-reduced-motion: reduce)");
    let W = 0, spot = [0, 0], goal = [0, 0], grab = -1, pull = 0, ctx: AudioContext | null = null, seen = -1;
    const pointer = { x: 0, y: 0, in: false };
    const line = () => el.getBoundingClientRect();
    const measure = () => {
      const a = host.querySelectorAll<HTMLElement>("[data-link]")[live.current.here], b = line(), k = el.clientWidth / b.width, r = a?.getBoundingClientRect();
      goal = r ? [(r.left - b.left) * k, (r.right - b.left) * k] : [0, 0];
    };
    const path = (s: Float32Array, from: number, to: number) => {
      let d = "";
      const step = W / (N - 1), at = (x: number) => {
        const i = Math.max(0, Math.min(N - 2, Math.floor(x / step))), f = x / step - i;
        return s[i] + (s[i + 1] - s[i]) * f;
      };
      d = `M${from.toFixed(1)} ${(20 + at(from)).toFixed(2)}`;
      for (let i = Math.ceil(from / step); i * step < to; i++) d += `L${(i * step).toFixed(1)} ${(20 + s[i]).toFixed(2)}`;
      return d + `L${to.toFixed(1)} ${(20 + at(to)).toFixed(2)}`;
    };
    const let_go = () => {
      if (grab < 0) return;
      const hard = Math.min(1, Math.abs(pull) / 24);
      if (live.current.sound && hard > 0.12) {
        ctx ??= new AudioContext();
        if (ctx.state === "running") ring(ctx, grab / N, hard);
      }
      grab = -1;
    };
    const pluck = (x: number, size: number) => {
      const i = Math.round((x / W) * (N - 1));
      for (let j = 1; j < N - 1; j++) y[j] += size * (j <= i ? j / i : (N - 1 - j) / (N - 1 - i)) ** 1.0 * Math.exp(-(((j - i) / 26) ** 2));
      if (live.current.sound && ctx?.state === "running") ring(ctx, x / W, 0.7);
    };
    const run = runner(host, (dt) => {
      if (el.clientWidth !== W) {
        W = el.clientWidth;
        measure();
        spot = [...goal];
        seen = live.current.here;
      }
      if (seen !== live.current.here) {
        seen = live.current.here;
        measure();
        if (!still.matches) pluck((goal[0] + goal[1]) / 2, 13);
      }
      const k = still.matches ? 1 : 1 - Math.exp(-dt * 14), step = W / (N - 1);
      spot = spot.map((s, i) => s + (goal[i] - s) * k);
      ghosts[1].set(ghosts[0]);
      ghosts[0].set(y);
      let loud = 0;
      if (still.matches) y.fill(0);
      else {
        if (grab >= 0) pull += (pointer.y - pull) * 0.6;
        const steps = 10, h = Math.min(dt, 1 / 60) / steps, c = 5200 * 60;
        const pins = spot.map((s) => Math.round(s / step));
        for (let s = 0; s < steps; s++) {
          for (let i = 1; i < N - 1; i++) v[i] = (v[i] + ((y[i - 1] + y[i + 1] - 2 * y[i]) * c - y[i] * 900) * h) * (1 - 2.4 * h);
          for (let i = 1; i < N - 1; i++) y[i] += v[i] * h;
          // Fingers on both sides of the current link.
          for (const p of pins) if (p > 0 && p < N - 1) {
            y[p] *= 0.86;
            v[p] *= 0.7;
          }
          if (grab >= 0) {
            y[grab] = pull;
            v[grab] = 0;
          }
        }
        for (let i = 0; i < N; i++) loud = Math.max(loud, Math.abs(y[i]) + Math.abs(v[i]) * 0.004);
      }
      paths[0].setAttribute("d", path(ghosts[1], 0, W));
      paths[1].setAttribute("d", path(ghosts[0], 0, W));
      paths[2].setAttribute("d", path(y, 0, W));
      paths[3].setAttribute("d", path(y, Math.max(0, spot[0]), Math.min(W, spot[1])));
      pegs.forEach((p, i) => p.setAttribute("cx", String(spot[i])));
      return grab >= 0 || loud > 0.04 || Math.abs(goal[0] - spot[0]) + Math.abs(goal[1] - spot[1]) > 0.2;
    });
    const move = (e: PointerEvent) => {
      const b = line(), k = el.clientWidth / b.width, x = (e.clientX - b.left) * k, to = (e.clientY - b.top) * k - 20, from = pointer.y;
      const was = pointer.in, side = Math.sign(from), crossed = was && side !== Math.sign(to) && Math.abs(to - from) < 90;
      Object.assign(pointer, { x, y: to, in: true });
      if (still.matches) return;
      if (grab < 0 && crossed && x > 0 && x < W) {
        grab = Math.max(2, Math.min(N - 3, Math.round((x / W) * (N - 1))));
        pull = 0;
      } else if (grab >= 0) {
        // Sliding along the string is allowed. Pull too far and it slips off.
        grab = Math.max(2, Math.min(N - 3, Math.round((x / W) * (N - 1))));
        if (Math.abs(to) > 27) let_go();
      }
      run.poke();
    };
    const leave = () => {
      pointer.in = false;
      let_go();
      run.poke();
    };
    const wake = () => {
      if (!live.current.sound) return;
      ctx ??= new AudioContext();
      void ctx.resume();
    };
    host.addEventListener("pointermove", move);
    host.addEventListener("pointerleave", leave);
    host.addEventListener("pointerdown", wake);
    el.addEventListener("redraw", run.poke);
    document.fonts.ready.then(() => {
      W = 0;
      run.poke();
    });
    // A first strum as it appears, so people know it can be played.
    const hello = setTimeout(() => {
      if (!still.matches && W) pluck(W * 0.72, 13);
      run.poke();
    }, 700);
    return () => {
      clearTimeout(hello);
      run.stop();
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerleave", leave);
      host.removeEventListener("pointerdown", wake);
      el.removeEventListener("redraw", run.poke);
      void ctx?.close();
    };
  }, [links]);

  return (
    <nav ref={nav} aria-label="Main" className={cn("@container relative w-full pb-3 after:absolute after:inset-x-0 after:top-full after:h-6 after:content-['']", className)}>
      <div className="flex items-center justify-between gap-6">
        {brand && <div className="shrink-0">{brand}</div>}
        <ul className="flex min-w-0 flex-1 items-center justify-end gap-[clamp(.25rem,2cqw,1.75rem)] @2xl:justify-center">
          {links.map((l, i) => (
            <li key={l.href + l.label}>
              <a
                href={l.href}
                data-link
                aria-current={i === here ? "page" : undefined}
                onClick={(e) => {
                  if (onSelect) e.preventDefault();
                  setHere(i);
                  onSelect?.(i);
                }}
                className={cn("block px-2.5 py-4 outline-offset-[-4px] outline-current transition-opacity duration-200 focus-visible:outline-2", i === here ? "opacity-100" : "opacity-65 hover:opacity-100")}
              >
                {l.label}
              </a>
            </li>
          ))}
        </ul>
        {action && <div className="hidden shrink-0 @2xl:block">{action}</div>}
      </div>
      <svg ref={svg} aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-10 w-full translate-y-1/4 overflow-visible" fill="none" strokeLinecap="round">
        <path stroke={string} strokeWidth="1.5" strokeOpacity=".16" />
        <path stroke={string} strokeWidth="1.5" strokeOpacity=".28" />
        <path stroke={string} strokeWidth="1.6" strokeOpacity=".7" />
        <path stroke={accent} strokeWidth="3" />
        <circle cy="20" r="4.5" fill={accent} />
        <circle cy="20" r="4.5" fill={accent} />
      </svg>
    </nav>
  );
}
