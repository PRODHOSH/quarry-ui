"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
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

type Device = "phone" | "tablet" | "laptop";
/** Screen size in real CSS pixels, then corner, bezel, how much phone it is and how far the keyboard is out. */
const SHAPES: Record<Device, number[]> = {
  phone: [390, 800, 58, 12, 1, 0],
  tablet: [1024, 740, 34, 26, 0, 0],
  laptop: [1280, 800, 20, 16, 0, 1],
};
const NAMES: Record<Device, string> = { phone: "Phone", tablet: "Tablet", laptop: "Laptop" };

/**
 * One device that turns from a phone into a tablet into a laptop, with your real page running inside. The page is not a
 * picture. It is laid out at the true width of each screen, so people can watch it rearrange itself.
 */
export function DeviceShift({
  children,
  src,
  title = "Preview",
  devices = ["phone", "tablet", "laptop"],
  hold = 3.4,
  finish = "#2b2c30",
  className,
}: {
  /** What is on the screen. It sits in a size container, so @sm: and @4xl: follow the device. */
  children?: ReactNode;
  /** Or the address of a page to show. The site has to allow being framed. */
  src?: string;
  title?: string;
  devices?: Device[];
  /** Seconds on each device. 0 and it only changes when someone picks one. */
  hold?: number;
  /** Colour of the metal. */
  finish?: string;
  className?: string;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const goal = useRef<Device>(devices[0]);
  const wake = useRef(() => {});
  const id = useId();
  const [now, pick] = useState<Device>(devices[0]);
  const [auto, setAuto] = useState(hold > 0);

  useEffect(() => {
    goal.current = now;
    wake.current();
  }, [now]);

  const list = devices.join();
  useEffect(() => {
    const el = root.current;
    if (!auto || !el || hold <= 0 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let seen = false;
    const io = new IntersectionObserver(([e]) => (seen = e.isIntersecting), { threshold: 0.3 });
    io.observe(el);
    const all = list.split(",") as Device[], t = setInterval(() => seen && !document.hidden && pick((d) => all[(all.indexOf(d) + 1) % all.length]), hold * 1000);
    return () => {
      io.disconnect();
      clearInterval(t);
    };
  }, [auto, hold, list]);

  useEffect(() => {
    const el = stage.current!, still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const [shell, glass, page, deck, pill, dot, keys] = ["shell", "glass", "page", "deck", "pill", "dot", "keys"].map((n) => el.querySelector<HTMLElement>(`[data-${n}]`)!);
    const at = [...SHAPES[goal.current]], v = at.map(() => 0), tilt = [0, 0], aim = [0, 0];
    let first = true;
    const run = runner(el, (dt) => {
      const to = SHAPES[goal.current], steps = Math.max(1, Math.ceil(dt / 0.008)), h = dt / steps;
      let moving = false;
      for (let i = 0; i < at.length; i++) {
        if (still.matches || first) at[i] = to[i];
        else for (let s = 0; s < steps; s++) {
          v[i] += ((to[i] - at[i]) * 95 - v[i] * 16.5) * h;
          at[i] += v[i] * h;
        }
        if (Math.abs(to[i] - at[i]) > (i > 3 ? 0.002 : 0.2) || Math.abs(v[i]) > 0.5) moving = true;
        else at[i] = to[i];
      }
      first = false;
      for (const i of [0, 1]) {
        tilt[i] += (aim[i] - tilt[i]) * (1 - Math.exp(-dt * 7));
        if (Math.abs(aim[i] - tilt[i]) > 0.01) moving = true;
      }
      const [w, ht, r, b, phone, open] = at, W = el.clientWidth, H = el.clientHeight, k = Math.min((W * 0.96) / ((w + b * 2) * (1 + open * 0.17)), (H * 0.94) / (ht + b * 2 + open * 44));
      const px = (n: number) => `${n.toFixed(2)}px`;
      shell.style.width = px((w + b * 2) * k);
      shell.style.height = px((ht + b * 2) * k);
      shell.style.borderRadius = px(r * k);
      shell.style.transform = `translateY(${px(-open * 20 * k)}) rotateX(${tilt[1].toFixed(2)}deg) rotateY(${tilt[0].toFixed(2)}deg)`;
      glass.style.inset = px(b * k);
      glass.style.borderRadius = px(Math.max(4, r - b) * k);
      page.style.width = px(w);
      page.style.height = px(ht);
      page.style.transform = `scale(${k.toFixed(5)})`;
      pill.style.cssText = `width:${px(112 * k)};height:${px(32 * k)};top:${px(11 * k)};opacity:${Math.max(0, phone * 2 - 1).toFixed(2)};transform:translateX(-50%) scaleX(${(0.3 + 0.7 * phone).toFixed(3)})`;
      dot.style.opacity = String(1 - Math.min(1, phone * 3));
      dot.style.top = px(b * k * 0.5 - Math.max(3, 7 * k) / 2);
      dot.style.width = dot.style.height = px(Math.max(3, 7 * k));
      keys.style.opacity = phone.toFixed(2);
      deck.style.cssText = `background:var(--deck);top:calc(100% - ${px(2 * k)});height:${px(42 * k)};opacity:${Math.min(1, open * 4).toFixed(2)};width:${((0.62 + 0.55 * open) * 100).toFixed(2)}%;transform:translateX(-50%) scaleY(${Math.max(0, open).toFixed(3)});border-radius:${px(4 * k)} ${px(4 * k)} ${px(30 * k)} ${px(30 * k)}`;
      return moving;
    });
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || still.matches) return;
      const b = el.getBoundingClientRect();
      aim[0] = ((e.clientX - b.left) / b.width - 0.5) * 14;
      aim[1] = (0.5 - (e.clientY - b.top) / b.height) * 9;
      run.poke();
    };
    const leave = () => {
      aim[0] = aim[1] = 0;
      run.poke();
    };
    wake.current = run.poke;
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      run.stop();
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
    };
  }, []);

  const metal = `linear-gradient(135deg, color-mix(in oklab, ${finish}, white 34%), ${finish} 28%, color-mix(in oklab, ${finish}, black 32%) 62%, color-mix(in oklab, ${finish}, white 20%))`;
  return (
    <div ref={root} className={cn("flex w-full flex-col items-center gap-6", className)}>
      <div ref={stage} className="relative grid h-[min(36rem,120vw)] w-full place-items-center [perspective:1600px]">
        <div data-shell className="relative h-4/5 w-1/3 [transform-style:preserve-3d] drop-shadow-[0_34px_38px_rgb(0_0_0/28%)]" style={{ background: metal, ["--deck" as string]: `linear-gradient(color-mix(in oklab, ${finish}, white 55%), color-mix(in oklab, ${finish}, white 12%) 26%, color-mix(in oklab, ${finish}, black 38%))` }}>
          <div data-keys aria-hidden className="absolute inset-0">
            {[["-left-[2.5px]", "18%", "5%"], ["-left-[2.5px]", "26%", "9%"], ["-left-[2.5px]", "37%", "9%"], ["-right-[2.5px]", "29%", "13%"]].map(([side, top, height]) => <span key={side + top} className={cn("absolute w-[3px] rounded-sm", side)} style={{ top, height, background: finish }} />)}
          </div>
          <div className="absolute inset-[2.5px] rounded-[inherit] bg-black" />
          <div data-glass className="absolute overflow-hidden bg-black">
            <div data-page className="absolute left-0 top-0 origin-top-left overflow-hidden bg-background text-foreground [container-type:size]">
              {src ? <iframe src={src} title={title} loading="lazy" className="size-full border-0" /> : children}
            </div>
            <span data-pill aria-hidden className="absolute left-1/2 rounded-full bg-black" />
          </div>
          <span aria-hidden className="pointer-events-none absolute inset-0 rounded-[inherit] bg-[linear-gradient(115deg,rgb(255_255_255/9%)_0%,transparent_30%)]" />
          <span data-dot aria-hidden className="absolute left-1/2 -translate-x-1/2 rounded-full bg-[#23303f] ring-1 ring-white/15" />
          <span data-deck aria-hidden className="absolute left-1/2 origin-top opacity-0">
            <span className="absolute left-1/2 top-0 h-[36%] w-[14%] -translate-x-1/2 rounded-b-lg" style={{ background: `color-mix(in oklab, ${finish}, black 26%)` }} />
          </span>
        </div>
      </div>
      {devices.length > 1 && (
        <div role="radiogroup" aria-label="Device" className="flex gap-1 rounded-full bg-current/8 p-1">
          {devices.map((d) => (
            <label key={d} className={cn("cursor-pointer rounded-full px-4 py-2 text-sm font-medium transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-current", now === d ? "bg-foreground text-background" : "opacity-75 hover:opacity-100")}>
              <input type="radio" name={id} value={d} checked={now === d} onChange={() => (setAuto(false), pick(d))} className="sr-only" />
              {NAMES[d]}
            </label>
          ))}
        </div>
      )}
    </div>
  );
}
