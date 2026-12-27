"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Deletes things properly. Wrap a card, set gone, and a small shredder clamps on, pulls the real card through and drops
 * it out the bottom in strips. The space closes up and onGone tells you it is done.
 */
export function PaperShredder({
  children,
  gone = false,
  onGone,
  strip = 17,
  speed = 330,
  machine = "#26282b",
  className,
}: {
  /** The thing to delete. Links, pictures and buttons are all fine. */
  children: ReactNode;
  /** Set it to true to shred. Set it back to false and the card returns whole. */
  gone?: boolean;
  /** The strips have landed and the gap has closed. Take the item out of your list here. */
  onGone?: () => void;
  /** Width of one strip in pixels. */
  strip?: number;
  /** How fast the paper goes through, in pixels a second. */
  speed?: number;
  /** Colour of the machine. */
  machine?: string;
  className?: string;
}) {
  const root = useRef<HTMLDivElement>(null);
  const done = useRef(onGone);
  const [cut, setCut] = useState(false);

  useEffect(() => {
    done.current = onGone;
  });

  useEffect(() => {
    const el = root.current;
    if (!gone || !el) return;
    const feed = el.querySelector<HTMLElement>("[data-feed]")!, paper = el.querySelector<HTMLElement>("[data-paper]")!, bar = el.querySelector<HTMLElement>("[data-bar]")!, tray = el.querySelector<HTMLElement>("[data-tray]")!;
    const W = paper.offsetWidth, H = paper.offsetHeight, still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0, live = true;
    const close = () => {
      const a = el.animate([{ height: `${H}px` }, { height: "0px", marginBlock: "0px" }], { duration: still ? 1 : 320, easing: "cubic-bezier(0.77,0,0.175,1)", fill: "forwards" });
      a.onfinish = () => {
        if (!live) return;
        setCut(true);
        a.cancel();
        done.current?.();
      };
      return a;
    };
    let last: Animation | undefined;
    if (still) {
      last = paper.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: "forwards" });
      last.onfinish = () => live && close();
      return () => {
        live = false;
        el.getAnimations({ subtree: true }).forEach((a) => a.cancel());
      };
    }

    // The same card again for each strip, showing only its own few pixels.
    const n = Math.max(6, Math.min(26, Math.round(W / strip))), w = W / n;
    const strips = Array.from({ length: n }, (_, i) => {
      const s = document.createElement("div"), copy = paper.cloneNode(true) as HTMLElement;
      copy.removeAttribute("data-paper");
      copy.querySelectorAll("[id],[name]").forEach((x) => (x.removeAttribute("id"), x.removeAttribute("name")));
      s.style.cssText = `position:absolute;top:0;left:${i * w}px;width:${w + 0.4}px;height:${H}px;overflow:hidden;transform-origin:50% 0;will-change:transform;box-shadow:0 2px 5px rgb(0 0 0/28%)`;
      copy.style.cssText = `position:absolute;top:0;left:${-i * w}px;width:${W}px;height:${H}px;transform:none`;
      s.append(copy);
      tray.append(s);
      return { s, seed: Math.random(), sway: 0, x: 0, y: 0, vy: 0, r: 0, off: 0 };
    });
    el.style.height = `${H}px`;
    feed.style.clipPath = "inset(-60px -60px 0)";
    let t0 = 0, prev = 0, out = 0, closing = false;
    const tick = (now: number) => {
      t0 ||= now;
      const t = (now - t0) / 1000, dt = Math.min(0.04, prev ? (now - prev) / 1000 : 0);
      prev = now;
      // Clamp on, take a breath, bite, pull it through.
      const grip = Math.min(1, t / 0.26), ease = 1 - (1 - grip) ** 3, on = t > 0.4;
      const end = out >= H;
      if (on && !end) out = Math.min(H, out + dt * speed * (0.35 + Math.min(0.65, (t - 0.4) * 1.6)) * (0.86 + 0.14 * Math.sin(t * 23)));
      const hum = on && !end ? Math.sin(now * 0.31) * 0.8 : 0;
      paper.style.transform = `translate(${hum * 0.6}px, ${out}px)`;
      const away = end ? Math.min(1, Math.max(0, strips[0].off - 0.12) / 0.3) : 0;
      bar.style.opacity = String(Math.min(1, grip * 3) * (1 - away));
      bar.style.transform = `translate(${hum}px, ${(1 - ease) * 26 + away * 12}px)`;
      let falling = false;
      for (const [i, p] of strips.entries()) {
        const long = out / H, wave = Math.sin(t * 5.2 + i * 1.9 + p.seed * 6);
        if (end) {
          p.off += dt;
          if (p.off > p.seed * 0.22) {
            p.vy += 1500 * dt;
            p.x += (p.seed - 0.5) * 150 * dt;
            p.r += (p.seed - 0.5) * 210 * dt;
          }
          p.y += p.vy * dt;
          if (p.y < 520) falling = true;
        }
        // Longer strips swing wider, and each one curls towards or away from you.
        p.sway += (wave * long * 5 + (p.seed - 0.5) * long * 13 - p.sway) * Math.min(1, dt * 9);
        p.s.style.transform = `translate(${p.x.toFixed(1)}px, ${(out - H + p.y).toFixed(1)}px) perspective(500px) rotateX(${((p.seed - 0.5) * 46 * long).toFixed(1)}deg) rotateY(${(wave * 34 * long + p.r).toFixed(1)}deg) rotate(${(p.sway + p.r * 0.5).toFixed(2)}deg)`;
        p.s.style.opacity = String(1 - Math.max(0, p.y - 170) / 330);
      }
      if (end && !closing && strips[0].off > 0.3) {
        closing = true;
        last = close();
      }
      if (!end || falling) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      live = false;
      cancelAnimationFrame(raf);
      last?.cancel();
      tray.replaceChildren();
      el.style.height = feed.style.clipPath = paper.style.transform = "";
      bar.style.opacity = "0";
      setCut(false);
    };
  }, [gone, strip, speed]);

  return (
    <div ref={root} inert={gone} className={cn("relative", gone && "z-30", className)} style={cut ? { height: 0, margin: 0, overflow: "hidden" } : undefined}>
      <div data-tray aria-hidden className="pointer-events-none absolute inset-x-0 top-full [clip-path:inset(0_-120px_-900px)]" style={{ height: 1 }} />
      <div data-feed>
        <div data-paper>{children}</div>
      </div>
      <div data-bar aria-hidden className="pointer-events-none absolute -inset-x-3 top-full -mt-3.5 h-8 rounded-[10px] opacity-0 shadow-[0_12px_18px_-6px_rgb(0_0_0/50%)] sm:-inset-x-5" style={{ background: `linear-gradient(color-mix(in oklab, ${machine}, white 30%), ${machine} 24%, color-mix(in oklab, ${machine}, black 35%))` }}>
        <span className="absolute inset-x-3 top-[9px] h-[5px] rounded-full bg-black shadow-[0_1px_0_rgb(255_255_255/22%)] sm:inset-x-5" />
        <span className="absolute bottom-[7px] right-4 size-1.5 rounded-full bg-[#ff5a3c] sm:right-6" />
        <span className="absolute bottom-[7px] left-4 h-1.5 w-10 rounded-full bg-white/15 sm:left-6" />
      </div>
    </div>
  );
}
