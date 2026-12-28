"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { cn } from "@/lib/utils";

export type BookPage = {
  src?: string;
  alt?: string;
  /** Fill the page with the picture, or show all of it with paper around. */
  fit?: "cover" | "contain";
  /** Colour of the paper, and of the words on it. */
  ground?: string;
  ink?: string;
  title?: string;
  text?: string;
  /** Where the words go. */
  place?: "top" | "bottom";
};

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const STRIPS = 14;

/**
 * A magazine with pages that bend. A page is cut into narrow strips and each one leans a little further than the last,
 * so the paper really curves while it goes over. Drag a page, click its edge or use the arrow keys.
 */
export function Lookbook({
  pages,
  ratio = 0.76,
  bend = 1,
  label = "Lookbook",
  className,
}: {
  /** In reading order. Two of them make a spread. */
  pages: BookPage[];
  /** Width of one page divided by its height. */
  ratio?: number;
  /** How soft the paper is. 0 is card, 2 is tissue. */
  bend?: number;
  /** Read out by screen readers. */
  label?: string;
  className?: string;
}) {
  const book = useRef<HTMLDivElement>(null), leaf = useRef<HTMLDivElement>(null), flat = useRef<HTMLDivElement>(null);
  const spreads = Math.ceil(pages.length / 2), last = spreads - 1;
  const [base, setBase] = useState(0);
  const [open, setOpen] = useState(0);
  const s = useRef({ p: 0, v: 0, to: 0, held: false, base: 0, raf: 0, last: 0 });

  /** Bends the page in the air. 0 lies on the right, 1 lies on the left. */
  const draw = useCallback(() => {
    const el = leaf.current, m = s.current;
    if (!el) return;
    const t = clamp(m.p - m.base, 0, 1), air = Math.sin(Math.PI * t);
    // The free edge trails behind the hand, so the page curls back towards where it came from.
    const curl = air * bend * (58 + clamp(Math.abs(m.v) * 9, 0, 26)) * (m.v < -0.02 ? -1 : 1);
    let turned = -180 * t - curl * 0.42;
    const strips = el.querySelectorAll<HTMLElement>("[data-strip]");
    strips.forEach((strip, i) => {
      const lean = i ? (curl / STRIPS) * 1.55 * Math.sin((Math.PI * (i + 1)) / (STRIPS + 2)) : turned;
      if (i) turned += lean;
      strip.style.transform = `${i ? `translateX(calc(100% - .2px))` : ""} rotateY(${lean}deg)`;
      // Paper is brightest facing you and darkens as it stands up.
      const up = Math.abs(Math.sin((turned * Math.PI) / 180));
      strip.style.setProperty("--shade", (up * 0.34 * Math.min(1, air * 3)).toFixed(3));
    });
    // At rest the page is one piece again, so no seam can show.
    el.style.visibility = t === 0 ? "hidden" : "";
    if (flat.current) flat.current.style.visibility = t === 0 ? "" : "hidden";
    book.current?.style.setProperty("--air", air.toFixed(3));
    book.current?.style.setProperty("--t", t.toFixed(3));
  }, [bend]);

  const wake = useCallback(() => {
    const m = s.current;
    if (m.raf) return;
    m.last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.032, (now - m.last) / 1000);
      m.last = now;
      if (matchMedia("(prefers-reduced-motion: reduce)").matches && !m.held) Object.assign(m, { p: m.to, v: 0 });
      else {
        m.v = (m.v + (m.to - m.p) * (m.held ? 260 : 52) * dt) * Math.exp(-dt * (m.held ? 26 : 11.5));
        m.p = clamp(m.p + m.v * dt, 0, last);
      }
      const still = !m.held && Math.abs(m.to - m.p) + Math.abs(m.v) * 0.1 < 0.002;
      if (still) Object.assign(m, { p: m.to, v: 0 });
      const next = Math.min(Math.floor(m.p + 0.0001), last);
      if (next !== m.base) {
        m.base = next;
        setBase(next);
      } else draw();
      m.raf = still ? 0 : requestAnimationFrame(tick);
    };
    m.raf = requestAnimationFrame(tick);
  }, [draw, last]);

  const go = useCallback((to: number) => {
    const m = s.current;
    m.to = clamp(to, 0, last);
    setOpen(m.to);
    wake();
  }, [last, wake]);

  useEffect(draw, [draw, base]);
  useEffect(() => {
    const m = s.current;
    return () => {
      cancelAnimationFrame(m.raf);
      m.raf = 0;
    };
  }, []);

  const grip = useRef<{ x: number; from: number; far: number; t: number; lx: number; speed: number } | null>(null);
  const down = (e: React.PointerEvent) => {
    if (e.button) return;
    grip.current = { x: e.clientX, from: s.current.p, far: 0, t: e.timeStamp, lx: e.clientX, speed: 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: React.PointerEvent) => {
    const g = grip.current, m = s.current;
    if (!g) return;
    const w = e.currentTarget.clientWidth, d = (g.x - e.clientX) / (w * 0.86);
    g.far = Math.max(g.far, Math.abs(e.clientX - g.x));
    if (g.far < 6) return;
    m.held = true;
    g.speed = g.speed * 0.6 + ((g.lx - e.clientX) / w / Math.max(0.008, (e.timeStamp - g.t) / 1000)) * 0.4;
    g.t = e.timeStamp;
    g.lx = e.clientX;
    // One page at a time, however far the hand goes.
    m.to = clamp(g.from + d, Math.max(0, Math.round(g.from) - 1), Math.min(last, Math.round(g.from) + 1));
    wake();
  };
  const up = (e: React.PointerEvent) => {
    const g = grip.current, m = s.current;
    grip.current = null;
    if (!g) return;
    m.held = false;
    if (g.far < 6) {
      const b = e.currentTarget.getBoundingClientRect();
      return go(Math.round(m.to) + (e.clientX > b.left + b.width / 2 ? 1 : -1));
    }
    const pushed = Math.abs(g.speed) > 0.35 ? Math.sign(g.speed) * 0.5 : 0;
    go(clamp(Math.round(m.to + pushed), Math.round(g.from) - 1, Math.round(g.from) + 1));
  };

  const paper = "absolute inset-y-0 w-1/2 overflow-hidden";
  return (
    <div className={cn("@container w-full", className)}>
      <div
        ref={book}
        role="group"
        aria-label={`${label}. Use the left and right arrow keys to turn the pages.`}
        tabIndex={0}
        onKeyDown={(e) => {
          const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
          if (!by) return;
          e.preventDefault();
          go(Math.round(s.current.to) + by);
        }}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={() => { grip.current = null; s.current.held = false; go(Math.round(s.current.p)); }}
        className="relative mx-auto w-full cursor-grab touch-pan-y select-none rounded-[3px] [perspective:calc(var(--page)*5.4)] active:cursor-grabbing"
        style={{ aspectRatio: ratio * 2, "--page": "50cqw" } as CSSProperties}
      >
        <span aria-hidden className="absolute inset-x-[3%] -bottom-[2%] top-[12%] bg-black/40 blur-[3cqw]" />
        {/* The other pages, seen from the side. */}
        <span aria-hidden className="absolute inset-y-[.4%] -left-[.5%] w-1/2 rounded-l-[3px] bg-[repeating-linear-gradient(90deg,#d9d3c6_0_1px,#f3eee3_1px_2px)] transition-opacity" style={{ opacity: open > 0 ? 1 : 0 }} />
        <span aria-hidden className="absolute inset-y-[.4%] -right-[.5%] w-1/2 rounded-r-[3px] bg-[repeating-linear-gradient(90deg,#d9d3c6_0_1px,#f3eee3_1px_2px)] transition-opacity" style={{ opacity: open < last ? 1 : 0 }} />
        <div aria-hidden className={cn(paper, "left-0 rounded-l-[3px]")}>
          <Face page={pages[base * 2]} side="left" />
          <span className="absolute inset-0 bg-[linear-gradient(to_left,rgb(0_0_0/55%),transparent_70%)]" style={{ opacity: "calc(var(--air,0)*var(--t,0)*.8)" }} />
        </div>
        <div aria-hidden className={cn(paper, "right-0 rounded-r-[3px]")}>
          <Face page={pages[base * 2 + 3]} side="right" />
          <span className="absolute inset-0 bg-[linear-gradient(to_right,rgb(0_0_0/60%),transparent_80%)]" style={{ opacity: "calc(var(--air,0)*(1 - var(--t,0))*.9)" }} />
        </div>
        {base * 2 + 1 < pages.length && (
          <div ref={flat} aria-hidden className={cn(paper, "right-0 rounded-r-[3px]")}><Face page={pages[base * 2 + 1]} side="right" /></div>
        )}
        {base * 2 + 1 < pages.length && (
          <div ref={leaf} aria-hidden className="absolute inset-y-0 left-1/2 [transform-style:preserve-3d]" style={{ width: `${50 / STRIPS}%` }}>
            <Strip at={0} front={pages[base * 2 + 1]} back={pages[base * 2 + 2]} />
          </div>
        )}
      </div>

      <div className="mt-6 flex items-center justify-center gap-4">
        <Turn label="Previous pages" off={open === 0} onClick={() => go(open - 1)} flip />
        <p aria-live="polite" className="min-w-16 text-center text-sm tabular-nums opacity-70"><span className="sr-only">Spread </span>{open + 1} / {spreads}</p>
        <Turn label="Next pages" off={open === last} onClick={() => go(open + 1)} />
      </div>
      <div className="sr-only">
        {pages.slice(open * 2, open * 2 + 2).map((p, i) => <div key={i}>{p.src && <p>{p.alt}</p>}{p.title && <p>{p.title}</p>}{p.text && <p>{p.text}</p>}</div>)}
      </div>
    </div>
  );
}

/** A strip carries the next one on its free edge, which is what makes the bend add up. */
function Strip({ at, front, back }: { at: number; front: BookPage; back?: BookPage }) {
  const slice = "absolute inset-y-0 left-0 w-[calc(100%+1px)] overflow-hidden [backface-visibility:hidden]";
  const shade = <span className="absolute inset-0 bg-black" style={{ opacity: "var(--shade,0)" }} />;
  return (
    <div data-strip className="absolute inset-0 origin-left will-change-transform [transform-style:preserve-3d]">
      <div className={slice}>
        <div className="absolute inset-y-0" style={{ width: `${STRIPS * 100}%`, left: `${-at * 100}%` }}><Face page={front} side="right" /></div>
        {shade}
      </div>
      <div className={slice} style={{ transform: "rotateY(180deg)" }}>
        <div className="absolute inset-y-0" style={{ width: `${STRIPS * 100}%`, left: `${-(STRIPS - 1 - at) * 100}%` }}><Face page={back} side="left" /></div>
        {shade}
      </div>
      {at < STRIPS - 1 && <Strip at={at + 1} front={front} back={back} />}
    </div>
  );
}

function Face({ page, side }: { page?: BookPage; side: "left" | "right" }) {
  if (!page) return null;
  const { src, fit = "cover", ground = "#f3eee3", ink = "#1b1714", title, text, place = "bottom" } = page;
  return (
    <div className="absolute inset-0" style={{ background: ground, color: ink }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src && <img src={src} alt="" draggable={false} className={cn("absolute inset-0 size-full", fit === "cover" ? "object-cover" : "object-contain p-[9%]", fit === "contain" && title && (place === "top" ? "pt-[38%]" : "pb-[38%]"))} />}
      {(title || text) && (
        <div className={cn("absolute inset-x-0 p-[8%]", place === "top" ? "top-0" : "bottom-0")}>
          {title && <p className="text-balance text-[5.6cqw] leading-[.95]" style={{ fontFamily: "var(--book-title,inherit)" }}>{title}</p>}
          {text && <p className="mt-[1.4cqw] max-w-[88%] text-pretty text-[max(9px,1.45cqw)] leading-normal opacity-80">{text}</p>}
        </div>
      )}
      {/* The fold in the middle. */}
      <span className={cn("absolute inset-y-0 w-[16%]", side === "left" ? "right-0 bg-[linear-gradient(to_left,rgb(0_0_0/38%),rgb(0_0_0/10%)_35%,transparent)]" : "left-0 bg-[linear-gradient(to_right,rgb(0_0_0/38%),rgb(0_0_0/10%)_35%,transparent)]")} />
    </div>
  );
}

function Turn({ label, off, onClick, flip }: { label: string; off: boolean; onClick: () => void; flip?: boolean }) {
  return (
    <button type="button" aria-label={label} disabled={off} onClick={onClick} className="grid size-11 place-items-center rounded-full border border-current/25 transition-[scale,opacity] duration-150 active:scale-95 disabled:opacity-30">
      <svg aria-hidden viewBox="0 0 24 24" className={cn("size-5", flip && "-scale-x-100")} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14m-6-6 6 6-6 6" /></svg>
    </button>
  );
}
