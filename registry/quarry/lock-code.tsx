"use client";

import { useEffect, useId, useRef, useState } from "react";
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

/** What is printed round each wheel. The dot is where it rests before anything is typed. */
const FACES = "·0123456789", TURN = 360 / FACES.length;

/**
 * A code field that is a combination lock. Type or paste the code and the brass wheels roll to it. Get it right and the
 * shackle springs open, get it wrong and the lock rattles and clears. Wheels can be turned by hand too.
 */
export function LockCode({
  length = 6,
  label = "Code",
  onComplete,
  name = "code",
  engraving,
  metal = "#c9973f",
  openText = "Unlocked",
  wrongText = "That code did not work",
  className,
}: {
  /** How many digits the code has. */
  length?: number;
  label?: string;
  /** Called with the full code. Return true to open the lock and false to refuse it. It can be async. */
  onComplete?: (code: string) => boolean | void | Promise<boolean | void>;
  name?: string;
  /** A few letters stamped into the metal. */
  engraving?: string;
  /** Colour of the metal. */
  metal?: string;
  openText?: string;
  wrongText?: string;
  className?: string;
}) {
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const id = useId();
  const [code, setCode] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "wrong" | "open">("idle");
  const live = useRef({ code, state, put: (() => {}) as (v: string) => void });
  const wake = useRef(() => {});

  const put = async (next: string) => {
    if (state === "busy" || state === "open") return;
    const clean = next.replace(/\D/g, "").slice(0, length);
    setCode(clean);
    if (state === "wrong") setState("idle");
    if (clean.length < length || clean === code) return;
    setState("busy");
    const [ok] = await Promise.all([onComplete?.(clean), new Promise((r) => setTimeout(r, 750))]);
    if (ok === undefined) return setState("idle");
    setState(ok ? "open" : "wrong");
    if (!ok) setTimeout(() => setCode((c) => (c === clean ? "" : c)), 650);
  };

  useEffect(() => {
    live.current = { code, state, put };
    wake.current();
  });

  useEffect(() => {
    const el = root.current!, wheels = Array.from(el.querySelectorAll<HTMLElement>("[data-wheel]")), drums = wheels.map((w) => w.querySelector<HTMLElement>("[data-drum]")!), lock = el.querySelector<HTMLElement>("[data-lock]")!, bow = el.querySelector<SVGElement>("[data-bow]")!, still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const at = wheels.map(() => 0), v = wheels.map(() => 0);
    let lift = 0, lv = 0, rattle = 0, was = "idle", held = -1, startY = 0, startAt = 0, moved = false;
    const run = runner(el, (dt) => {
      const { code, state } = live.current, h = dt / 4;
      if (state !== was) {
        if (state === "wrong") rattle = still.matches ? 0 : 1;
        was = state;
      }
      let moving = held >= 0;
      for (let i = 0; i < at.length; i++) {
        // Always the short way round, so 9 to 0 is a nudge and not a full turn.
        const goal = i === held ? at[i] : FACES.indexOf(code[i] ?? "·"), way = ((((goal - at[i]) % 11) + 16.5) % 11) - 5.5;
        if (still.matches && i !== held) at[i] = goal;
        else if (i !== held) for (let s = 0; s < 4; s++) {
          const left = ((((goal - at[i]) % 11) + 16.5) % 11) - 5.5;
          v[i] += (left * 190 - v[i] * 17) * h;
          at[i] += v[i] * h;
        }
        if (Math.abs(way) > 0.002 || Math.abs(v[i]) > 0.02) moving = true;
        drums[i].style.transform = `translateZ(calc(var(--r) * -1)) rotateX(${(-at[i] * TURN).toFixed(2)}deg)`;
      }
      const up = state === "open" ? 1 : 0;
      for (let s = 0; s < 4; s++) {
        lv += ((up - lift) * 340 - lv * 15) * h;
        lift += lv * h;
      }
      if (still.matches) [lift, lv] = [up, 0];
      rattle = Math.max(0, rattle - dt * 1.9);
      const t = rattle * rattle * Math.sin(rattle * 52);
      bow.style.transform = `translateY(${(-lift * 21).toFixed(2)}%)`;
      lock.style.transform = `translateX(${(t * 9).toFixed(2)}px) rotate(${(t * 1.6 - lift * 1.2).toFixed(2)}deg)`;
      return moving || rattle > 0 || Math.abs(up - lift) > 0.001 || Math.abs(lv) > 0.01;
    });
    const down = (e: PointerEvent) => {
      const i = wheels.findIndex((w) => w.contains(e.target as Node)), { state } = live.current;
      e.preventDefault();
      input.current?.focus({ preventScroll: true });
      if (i < 0 || state === "open" || state === "busy") return;
      [held, startY, startAt, moved] = [i, e.clientY, at[i], false];
      v[i] = 0;
    };
    const move = (e: PointerEvent) => {
      if (held < 0) return;
      const by = (startY - e.clientY) / (wheels[held].clientHeight * 0.36);
      if (Math.abs(by) > 0.15) moved = true;
      at[held] = startAt + by;
      run.poke();
    };
    const up = () => {
      if (held < 0) return;
      const i = held, face = ((Math.round(at[i]) % 11) + 11) % 11;
      held = -1;
      if (moved) {
        const { code, put } = live.current;
        put(code.slice(0, i).padEnd(i, "0") + (face ? FACES[face] : "0") + code.slice(i + 1));
      }
      run.poke();
    };
    wake.current = run.poke;
    el.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      run.stop();
      el.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [length]);

  const mix = (what: string, n: number) => `color-mix(in oklab, ${metal}, ${what} ${n}%)`;
  const W = 60 + length * 56, words = state === "open" ? openText : state === "wrong" ? wrongText : "";
  return (
    <div ref={root} className={cn("w-full select-none [container-type:inline-size]", className)} style={{ maxWidth: W * 1.25 }}>
      <div data-lock className="relative w-full" style={{ ["--u" as string]: `calc(100cqw / ${W})`, ["--r" as string]: "calc(var(--u) * 58)", aspectRatio: `${W} / 262` }}>
        <svg aria-hidden viewBox={`0 0 ${W} 262`} className="absolute inset-0 size-full overflow-visible">
          <defs>
            <linearGradient id={`${id}s`} x1="0" x2="1"><stop stopColor="#6d7175" /><stop offset=".25" stopColor="#f4f6f7" /><stop offset=".5" stopColor="#a6abb0" /><stop offset=".78" stopColor="#eceef0" /><stop offset="1" stopColor="#6d7175" /></linearGradient>
            <linearGradient id={`${id}b`} x2="0" y2="1"><stop stopColor={mix("white", 46)} /><stop offset=".1" stopColor={metal} /><stop offset=".55" stopColor={mix("white", 14)} /><stop offset="1" stopColor={mix("black", 34)} /></linearGradient>
            <filter id={`${id}g`} x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".004 .9" numOctaves="2" seed="4" /><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -.9 .62" /><feComposite in2="SourceGraphic" operator="in" /></filter>
          </defs>
          <g data-bow style={{ transformBox: "view-box" }}>
            <path d={`M${W * 0.22} 190V74a${W * 0.28} 62 0 0 1 ${W * 0.56} 0V${state === "open" ? 112 : 190}`} fill="none" stroke="#54585c" strokeWidth="29" />
            <path d={`M${W * 0.22} 190V74a${W * 0.28} 62 0 0 1 ${W * 0.56} 0V${state === "open" ? 112 : 190}`} fill="none" stroke="#c3c7ca" strokeWidth="25" />
            <path d={`M${W * 0.22 - 5} 190V72a${W * 0.28 + 5} 66 0 0 1 ${W * 0.56 + 8} 0`} fill="none" stroke="#fff" strokeOpacity=".75" strokeWidth="5" />
          </g>
          <rect x="1" y="99" width={W - 2} height="162" rx="26" fill={mix("black", 58)} />
          <rect x="2" y="96" width={W - 4} height="160" rx="25" fill={`url(#${id}b)`} />
          <rect x="2" y="96" width={W - 4} height="160" rx="25" filter={`url(#${id}g)`} opacity=".34" />
          <rect x="4" y="98" width={W - 8} height="156" rx="23" fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth="1.6" />
          <rect x="22" y="123" width={W - 44} height="92" rx="13" fill={mix("black", 78)} />
          <rect x="22" y="123" width={W - 44} height="93.5" rx="13" fill="none" stroke="#fff" strokeOpacity=".4" strokeWidth="1.2" />
          {engraving && <g fontSize="15" fontWeight="700" textAnchor="middle" letterSpacing="1"><text x={W / 2} y="240.8" fill="#fff" fillOpacity=".5">{engraving}</text><text x={W / 2} y="240" fill={mix("black", 62)}>{engraving}</text></g>}
        </svg>
        <div aria-hidden className="absolute flex justify-center" style={{ left: "calc(var(--u) * 30)", right: "calc(var(--u) * 30)", top: "calc(var(--u) * 127)", height: "calc(var(--u) * 84)" }}>
          {Array.from({ length }, (_, i) => (
            <div key={i} data-wheel className={cn("relative h-full min-w-0 flex-1 cursor-ns-resize touch-none overflow-hidden [perspective:calc(var(--u)*420)]")} style={{ marginInline: "calc(var(--u) * 2)", borderRadius: "calc(var(--u) * 5)", background: "#e9e4d8" }}>
              <div data-drum className="absolute inset-0 [transform-style:preserve-3d]" style={{ transform: "translateZ(calc(var(--r) * -1))" }}>
                {Array.from(FACES, (f, n) => <span key={f} className="absolute inset-x-0 top-1/2 grid place-items-center font-bold tabular-nums leading-none text-[#1e1a14] [backface-visibility:hidden]" style={{ height: "calc(var(--u) * 34)", marginTop: "calc(var(--u) * -17)", fontSize: "calc(var(--u) * 35)", transform: `rotateX(${n * TURN}deg) translateZ(var(--r))`, opacity: n ? 1 : 0.4 }}>{f}</span>)}
              </div>
              {/* The wheel is round, so it falls into shadow at the top and bottom. Fine lines are the grip on its rim. */}
              <span className="absolute inset-y-0 left-0 w-[9%] bg-[repeating-linear-gradient(#0000_0_2px,#0005_2px_3px)]" />
              <span className="absolute inset-y-0 right-0 w-[9%] bg-[repeating-linear-gradient(#0000_0_2px,#0005_2px_3px)]" />
              <span className="absolute inset-0 bg-[linear-gradient(rgb(20_12_4/82%),rgb(20_12_4/22%)_24%,transparent_40%,rgb(255_255_255/25%)_47%,transparent_58%,rgb(20_12_4/26%)_76%,rgb(20_12_4/86%))]" />
              <span className={cn("absolute inset-0 rounded-[inherit] ring-2 ring-inset transition-opacity duration-150", "ring-[#fff]", i === Math.min(code.length, length - 1) ? "opacity-0 [[data-lock]:has(input:focus)_&]:opacity-100" : "opacity-0")} />
            </div>
          ))}
        </div>
        <input
          ref={input}
          name={name}
          aria-label={label}
          aria-invalid={state === "wrong"}
          aria-describedby={`${id}m`}
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern={`\\d{${length}}`}
          maxLength={length}
          readOnly={state === "open" || state === "busy"}
          value={code}
          onChange={(e) => void put(e.target.value)}
          className="pointer-events-none absolute inset-x-[8%] top-[48%] h-[34%] opacity-0"
        />
      </div>
      <p id={`${id}m`} role="status" className="mt-4 min-h-6 text-center text-sm font-medium">{words}</p>
    </div>
  );
}
