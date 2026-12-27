"use client";

import { useEffect, useId, useRef, useState, type ComponentProps } from "react";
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

type Field = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
const missing = (form: HTMLFormElement | null) => (form ? (Array.from(form.elements).find((e) => "validity" in e && e.tagName !== "FIELDSET" && !(e as Field).checkValidity()) as Field | undefined) : undefined);
const nameOf = (f: Field) => (f.labels?.[0]?.textContent || f.getAttribute("aria-label") || f.getAttribute("placeholder") || f.name || "That").replace(/[*:]/g, "").trim();

/**
 * A submit button that watches the form it sits in. While something is missing it looks at the empty field, and shuffles
 * out from under the mouse a couple of times. Fill the form in and it holds still. It never runs from a keyboard or a
 * finger, and a click always takes people to the field that needs them.
 */
export function ShyButton({
  children = "Send",
  nerve = 2,
  colour = "#3f9b4f",
  ink = "#fff",
  hint = (label) => `${label} first`,
  className,
  onClick,
  ...rest
}: Omit<ComponentProps<"button">, "type"> & {
  /** How many times it dodges before it gives in. 0 and it only looks. */
  nerve?: number;
  colour?: string;
  /** Colour of the label. */
  ink?: string;
  /** What it says when someone presses it too early. Gets the label of the field. */
  hint?: (label: string) => string;
}) {
  const home = useRef<HTMLSpanElement>(null);
  const body = useRef<HTMLButtonElement>(null);
  const face = useRef<SVGSVGElement>(null);
  const nudge = useRef<(kind: "no") => void>(() => {});
  const id = useId();
  const [says, say] = useState("");

  useEffect(() => {
    const el = home.current, button = body.current, svg = face.current;
    if (!el || !button || !svg) return;
    const form = button.form, still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const pupils = Array.from(svg.querySelectorAll<SVGGElement>("[data-pupil]")), top = Array.from(svg.querySelectorAll<SVGElement>("[data-lid]")), low = Array.from(svg.querySelectorAll<SVGElement>("[data-low]")), grin = Array.from(svg.querySelectorAll<SVGElement>("[data-grin]"));
    let left = nerve, tx = 0, ty = 0, x = 0, y = 0, vx = 0, vy = 0, shake = 0, clock = 0, blink = 2, happy = 0, joy = 0, wary = 0;
    let mouse: { x: number; y: number } | null = null, lost: Field | undefined;
    const eye = [{ x: 0, y: 0 }, { x: 0, y: 0 }];

    const run = runner(el, (dt) => {
      clock += dt;
      const steps = Math.max(1, Math.ceil(dt / 0.008)), h = dt / steps;
      for (let i = 0; i < steps; i++) {
        vx += ((tx - x) * 420 - vx * 25) * h;
        vy += ((ty - y) * 420 - vy * 25) * h;
        x += vx * h;
        y += vy * h;
      }
      shake = Math.max(0, shake - dt * 2);
      joy = Math.max(0, joy - dt * 0.45);
      const wobble = Math.sin(clock * 38) * shake * shake * 7, lean = Math.max(-9, Math.min(9, vx * 0.012));
      button.style.transform = `translate(${x + wobble}px, ${y}px) rotate(${lean}deg)`;

      const r = svg.getBoundingClientRect(), cy = r.top + r.height / 2;
      const field = lost && document.contains(lost) ? lost.getBoundingClientRect() : null, near = mouse ? Math.hypot(mouse.x - (r.left + r.width / 2), mouse.y - cy) : 999;
      // It checks the field whenever you come close, and every now and then by itself.
      const at = field && (near < 190 || shake > 0 || clock % 5 > 3.6) ? { x: field.left + Math.min(90, field.width / 2), y: field.top + field.height / 2 } : mouse;
      eye.forEach((e, i) => {
        const cx = r.left + r.width * (i ? 0.7 : 0.3), dx = at ? at.x - cx : 0, dy = at ? at.y - cy : 6, d = Math.hypot(dx, dy) || 1, reach = Math.min(8.5, d * 0.1);
        e.x += ((dx / d) * reach - e.x) * (1 - Math.exp(-dt * 16));
        e.y += ((dy / d) * reach - e.y) * (1 - Math.exp(-dt * 16));
        pupils[i].setAttribute("transform", `translate(${e.x.toFixed(2)} ${e.y.toFixed(2)})`);
      });
      if ((blink -= dt) < 0) blink = 1.8 + Math.random() * 3.6;
      happy += ((lost ? 0 : 1) - happy) * (1 - Math.exp(-dt * 9));
      wary += ((lost && near < 130 ? 1 : 0) - wary) * (1 - Math.exp(-dt * 12));
      const shut = Math.max(0, 1 - Math.abs(blink - 0.09) / 0.09);
      top.forEach((l) => l.setAttribute("transform", `translate(0 ${Math.max(shut * 44, wary * 9 - happy * 4).toFixed(1)})`));
      low.forEach((l) => l.setAttribute("transform", `translate(0 ${(-happy * 9 - Math.min(1, joy * 4) * 34).toFixed(1)})`));
      grin.forEach((g) => (g.style.opacity = String(Math.min(1, joy * 4))));
      return !still.matches;
    });

    const look = () => {
      lost = missing(form);
      if (!lost) {
        [tx, ty, left] = [0, 0, nerve];
        say("");
      }
      run.poke();
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      mouse = { x: e.clientX, y: e.clientY };
      run.poke();
      if (!lost || left <= 0 || still.matches) return;
      const b = button.getBoundingClientRect(), gx = Math.max(b.left - e.clientX, 0, e.clientX - b.right), gy = Math.max(b.top - e.clientY, 0, e.clientY - b.bottom);
      if (Math.hypot(gx, gy) > 16 || Math.hypot(tx - x, ty - y) > 8) return;
      // Step away from the mouse, or the other way when that would leave the screen.
      const rest = el.getBoundingClientRect(), space = [12 - rest.left, document.documentElement.clientWidth - 12 - rest.right], step = Math.min(170, b.width * 0.75 + 30);
      const away = e.clientX > b.left + b.width / 2 ? -1 : 1, to = [tx + away * step, tx - away * step].find((v) => v >= space[0] - 2 && v <= space[1] + 2);
      left--;
      if (to === undefined) vy -= 420;
      else tx = to;
    };
    const sent = () => {
      joy = 1;
      blink = 1.5;
    };
    nudge.current = () => {
      shake = still.matches ? 0 : 1;
      run.poke();
    };
    look();
    window.addEventListener("pointermove", move, { passive: true });
    form?.addEventListener("input", look);
    const blank = () => setTimeout(look);
    form?.addEventListener("reset", blank);
    form?.addEventListener("submit", sent);
    return () => {
      run.stop();
      window.removeEventListener("pointermove", move);
      form?.removeEventListener("input", look);
      form?.removeEventListener("reset", blank);
      form?.removeEventListener("submit", sent);
    };
  }, [nerve]);

  useEffect(() => {
    if (!says) return;
    const t = setTimeout(() => say(""), 2200);
    return () => clearTimeout(t);
  }, [says]);

  return (
    <span ref={home} className="relative inline-block pt-6">
      <button
        {...rest}
        ref={body}
        type="submit"
        onClick={(e) => {
          onClick?.(e);
          const field = missing(e.currentTarget.form);
          if (!field || e.defaultPrevented) return;
          e.preventDefault();
          say(hint(nameOf(field)));
          nudge.current("no");
          field.focus();
        }}
        className={cn("group relative inline-flex min-h-14 min-w-40 select-none items-center justify-center rounded-full px-8 text-lg font-semibold shadow-[inset_0_-5px_0_rgb(0_0_0/16%),inset_0_2px_0_rgb(255_255_255/22%),0_10px_20px_-10px_rgb(0_0_0/45%)] transition-[box-shadow] duration-100 active:shadow-[inset_0_-1px_0_rgb(0_0_0/16%),inset_0_3px_6px_rgb(0_0_0/22%)] focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-current", className)}
        style={{ background: colour, color: ink }}
      >
        <svg ref={face} aria-hidden viewBox="0 0 110 50" className="pointer-events-none absolute -top-7 left-1/2 w-[6.4rem] -translate-x-1/2 overflow-visible">
          {[28, 82].map((cx, i) => (
            <g key={cx} transform={`translate(${cx} 25)`}>
              <circle r="25" fill={colour} />
              <circle r="25" fill="none" stroke="#fff" strokeOpacity=".22" strokeWidth="2" strokeDasharray="42 200" transform="rotate(-140)" />
              <clipPath id={`${id}${i}`}><circle r="18.5" /></clipPath>
              <circle r="18.5" fill="#fff" />
              <g clipPath={`url(#${id}${i})`}>
                <g data-pupil><circle r="9.5" fill="#17130f" /><circle cx="3.4" cy="-3.6" r="2.9" fill="#fff" /></g>
                <rect data-lid x="-24" y="-64" width="48" height="45" fill={colour} style={{ filter: "brightness(.9)" }} />
                <ellipse data-low cy="40" rx="30" ry="22" fill={colour} />
              </g>
              <path data-grin d="M-11 5Q0-12 11 5" fill="none" stroke="#17130f" strokeWidth="5" strokeLinecap="round" opacity="0" />
            </g>
          ))}
        </svg>
        <span className="relative">{says || children}</span>
      </button>
      <span role="status" className="sr-only">{says}</span>
    </span>
  );
}
