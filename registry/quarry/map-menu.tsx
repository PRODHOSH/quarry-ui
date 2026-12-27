"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export type MapPlace = {
  label: string;
  href: string;
  /** One quiet line under the name. */
  note?: string;
  /** Where the pin goes, in percent of the picture. */
  x: number;
  y: number;
};

const COLS = 4, ROWS = 2;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const part = (t: number, a: number, b: number) => ease(Math.min(1, Math.max(0, (t - a) / (b - a))));

/**
 * A menu folded into your page like a road map. Press the cover and it lifts off, opens out one crease after another
 * and flaps down flat, with a pin for every page. It folds itself back up properly, which no paper map ever has.
 */
export function MapMenu({
  picture,
  places,
  title,
  cover,
  color = "#d8432b",
  ink = "#fff3dc",
  label = "Open the menu",
  className,
}: {
  /** A 3 by 2 picture. It is cut into eight panels. */
  picture: string;
  places: MapPlace[];
  /** Printed across the back of the map in big letters. */
  title: string;
  /** What is printed on the folded cover. Leave it out for the title. */
  cover?: ReactNode;
  /** Colour of the back of the map. */
  color?: string;
  ink?: string;
  label?: string;
  className?: string;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [flat, setFlat] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLDialogElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const run = useRef({ t: 0, to: 0, raf: 0, last: 0 });

  const draw = () => {
    const el = sheet.current, b = button.current, d = box.current;
    if (!el || !b || !d) return;
    const t = run.current.t, r = b.getBoundingClientRect(), turn = matchMedia("(orientation: portrait)").matches, w = el.offsetWidth / COLS, h = el.offsetHeight / ROWS;
    // Lift off the page first, then the creases open left to right, then the bottom half drops.
    const lift = part(t, 0, 0.42), flap = part(t, 0.6, 1), folds = [0, part(t, 0.16, 0.6), part(t, 0.22, 0.68), part(t, 0.28, 0.76)];
    const spread = (folds[1] + folds[2] + folds[3]) / 3;
    const cx = r.left + r.width / 2 - innerWidth / 2, cy = r.top + r.height / 2 - innerHeight / 2, small = r.width / w;
    const scale = small + (1 - small) * lift, up = Math.sin(lift * Math.PI) * 60;
    // While it is folded only the first panel is there, so the sheet is shifted to keep that panel in the middle.
    const ox = (1 - spread) * 1.5 * w, oy = (1 - flap) * 0.5 * h;
    el.style.transform = `translate3d(${cx * (1 - lift)}px, ${cy * (1 - lift) - up}px, 0) rotate(${(turn ? 90 : 0) * spread - 4 * Math.sin(lift * Math.PI)}deg) rotateX(${(1 - flap) * 16 * lift}deg) scale(${scale}) translate(${ox}px, ${oy}px)`;
    el.style.setProperty("--turn", `${turn ? -90 * spread : 0}deg`);
    el.querySelectorAll<HTMLElement>("[data-col]").forEach((c) => {
      const i = Number(c.dataset.col), f = folds[i];
      // The paper has some thickness, so the folded layers sit on top of each other instead of cutting through.
      if (i) c.style.transform = `translateZ(${(i % 2 ? 12 : -3) * (1 - f)}px) rotateY(${(i % 2 ? -1 : 1) * 177.5 * (1 - f)}deg)`;
      c.style.setProperty("--dim", String(i ? Math.sin(f * Math.PI) * (i % 2 ? 0.5 : 0.22) : 0));
    });
    // Each strip of the lower half lets go a moment after the one before.
    el.querySelectorAll<HTMLElement>("[data-flap]").forEach((c) => {
      const f = part(t, 0.58 + Number(c.dataset.flap) * 0.035, 0.9 + Number(c.dataset.flap) * 0.033);
      c.style.transform = `rotateX(${179.5 * (1 - f)}deg)`;
      c.style.setProperty("--dim", String(Math.sin(f * Math.PI) * 0.4));
    });
    d.style.setProperty("--shade", String(lift));
  };
  const go = (to: number) => {
    const s = run.current;
    s.to = to;
    setFlat(!!to);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) s.t = to;
    if (s.raf) return;
    s.last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.04, (now - s.last) / 1000), step = dt / (s.to ? 1.5 : 1.05);
      s.last = now;
      s.t = s.to > s.t ? Math.min(s.to, s.t + step) : Math.max(s.to, s.t - step);
      draw();
      if (s.t !== s.to) return void (s.raf = requestAnimationFrame(tick));
      s.raf = 0;
      if (!s.to) {
        box.current?.close();
        setOpen(false);
      }
    };
    s.raf = requestAnimationFrame(tick);
  };
  const unfold = () => {
    if (!box.current || box.current.open) return go(1);
    box.current.showModal();
    setOpen(true);
    draw();
    go(1);
  };
  const redraw = useRef(draw);
  useEffect(() => {
    redraw.current = draw;
  });
  useEffect(() => {
    const s = run.current, again = () => s.t && redraw.current();
    addEventListener("resize", again);
    return () => {
      removeEventListener("resize", again);
      cancelAnimationFrame(s.raf);
      s.raf = 0;
    };
  }, []);

  const front = cover ?? <span className="text-balance text-center leading-[.95]" style={{ fontSize: "1.55em" }}>{title}</span>;
  const vars = { "--back": color, "--ink": ink } as CSSProperties;
  const slice = (c: number, r: number): CSSProperties => ({ backgroundImage: `url("${picture}")`, backgroundSize: `${COLS * 100}% ${ROWS * 100}%`, backgroundPosition: `${(c / (COLS - 1)) * 100}% ${(r / (ROWS - 1)) * 100}%` });
  const pins = places.map((p, i) => (
    <li key={p.label} className="absolute" style={{ left: `${p.x}%`, top: `${p.y}%`, rotate: "var(--turn)" }}>
      <a href={p.href} onClick={() => go(0)} className={cn("group/pin absolute bottom-0 left-0 flex -translate-x-1/2 flex-col items-center outline-none transition-[translate,opacity] duration-300 [transition-timing-function:cubic-bezier(.23,1,.32,1)]", flat ? "opacity-100" : "-translate-y-6 opacity-0")} style={{ transitionDelay: flat ? `${1200 + i * 60}ms` : "0ms" }}>
        <span className="flex flex-col items-center transition-[translate] duration-200 [transition-timing-function:cubic-bezier(.23,1,.32,1)] group-focus-visible/pin:-translate-y-1 [@media(hover:hover)]:group-hover/pin:-translate-y-1.5">
          <span className="whitespace-nowrap rounded-[4px] bg-[#fffaf0] px-2.5 py-1.5 text-center text-[#241812] shadow-[0_1px_0_#cdbfa6,0_6px_12px_-4px_rgb(20_10_0/55%)] outline-offset-2 outline-[#241812] group-focus-visible/pin:outline-2 [@media(hover:hover)]:group-hover/pin:bg-[var(--back)] [@media(hover:hover)]:group-hover/pin:text-[var(--ink)]">
            <span className="block text-[clamp(.95rem,1.35vw,1.3rem)] leading-none">{p.label}</span>
            {p.note && <span className="mt-1 hidden font-sans text-xs leading-none opacity-75 md:block">{p.note}</span>}
          </span>
          <span className="h-5 w-0.5 bg-[#241812]" />
        </span>
        <span className="-mb-1.5 -mt-1 size-3 rounded-full border-2 border-[#fffaf0] bg-[var(--back)] shadow-[0_1px_3px_rgb(0_0_0/60%)]" />
      </a>
    </li>
  ));
  const Side = ({ c, r }: { c: number; r: number }) => (
    <>
      <div className="absolute inset-0 bg-[#f3ead6] [backface-visibility:hidden]">
        <div className="absolute inset-0" style={slice(c, r)} />
        {/* Creases: a lit edge on one side of the fold, a worn one on the other. */}
        <div className="pointer-events-none absolute inset-0" style={{ background: `linear-gradient(90deg,rgb(255 255 255/${c ? 42 : 0}%),transparent 1.2%,rgb(255 255 255/${c % 2 ? 9 : 0}%) 30%,transparent 60%,rgb(40 20 0/${c % 2 ? 13 : 7}%) 98.5%,rgb(30 15 0/${c < COLS - 1 ? 34 : 0}%)),linear-gradient(${r ? 0 : 180}deg,transparent 80%,rgb(40 20 0/9%) 99%,rgb(255 255 255/40%))` }} />
        <div className="pointer-events-none absolute inset-0 bg-[#1c0f05]" style={{ opacity: "var(--dim,0)" }} />
      </div>
      {/* The back. The lower half is folded up first, so its back is what you see while the map opens. */}
      <div className="absolute inset-0 overflow-hidden bg-[var(--back)] [backface-visibility:hidden]" style={{ transform: r ? "rotateX(180deg)" : "rotateY(180deg)" }}>
        {r ? (
          <svg viewBox={`${c * 300} 0 300 400`} className="absolute inset-0 size-full">
            <text x="600" y="262" textAnchor="middle" textLength="1060" lengthAdjust="spacingAndGlyphs" fontSize="250" fill={ink}>{title}</text>
            <path d="M70 60H1130M70 340H1130" stroke={ink} strokeWidth="6" />
          </svg>
        ) : c === COLS - 1 ? (
          <Cover>{front}</Cover>
        ) : null}
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgb(255_255_255/16%),transparent_4%_92%,rgb(30_10_0/22%))]" />
        <div className="absolute inset-0 bg-[#1c0f05]" style={{ opacity: "var(--dim,0)" }} />
      </div>
    </>
  );
  const Column = ({ c }: { c: number }): ReactNode => (
    <div data-col={c} className={cn("absolute top-0 h-full origin-left [transform-style:preserve-3d]", c ? "left-full w-full" : "left-0 w-1/4")}>
      <div className="absolute inset-x-0 top-0 h-1/2 [transform-style:preserve-3d]">{Side({ c, r: 0 })}</div>
      <div data-flap={c} className="absolute inset-x-0 top-1/2 h-1/2 origin-top [transform-style:preserve-3d]">{Side({ c, r: 1 })}</div>
      {c < COLS - 1 && Column({ c: c + 1 })}
    </div>
  );

  return (
    <>
      <button
        ref={button}
        type="button"
        aria-label={label}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={unfold}
        className={cn("group/map relative aspect-[3/4] w-24 shrink-0 text-[color:var(--ink)] outline-offset-4 transition-[translate,rotate] duration-200 [transition-timing-function:cubic-bezier(.23,1,.32,1)] active:translate-y-0.5 [@media(hover:hover)]:hover:-translate-y-1 [@media(hover:hover)]:hover:-rotate-2", open && "invisible", className)}
        style={vars}
      >
        {/* The edges of the folded sheet behind the cover. */}
        <span aria-hidden className="absolute inset-0 translate-x-[3px] translate-y-[3px] rounded-[2px] bg-[#e6d9bd] shadow-[0_12px_18px_-6px_rgb(20_10_0/55%)]" />
        <span aria-hidden className="absolute inset-0 translate-x-[1.5px] translate-y-[1.5px] rounded-[2px] bg-[#fff8e8]" />
        <span aria-hidden className="absolute inset-0 overflow-hidden rounded-[2px] bg-[var(--back)]"><Cover>{front}</Cover><span className="absolute inset-0 bg-[linear-gradient(90deg,rgb(255_255_255/22%),transparent_5%_92%,rgb(30_10_0/22%))]" /></span>
      </button>
      <dialog
        ref={box}
        aria-labelledby={id}
        onCancel={(e) => {
          e.preventDefault();
          go(0);
        }}
        onClick={(e) => !(e.target as Element).closest("[data-col],a,button") && go(0)}
        className={cn("fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-transparent text-[color:var(--ink)] [perspective:2200px] backdrop:bg-transparent", className?.split(" ").filter((c) => c.startsWith("font-")).join(" "))}
        style={vars}
      >
        <h2 id={id} className="sr-only">{title}</h2>
        <div aria-hidden className="absolute inset-0 bg-[#140b06]" style={{ opacity: "calc(var(--shade,0) * .72)" }} />
        <div className="absolute inset-0 [transform-style:preserve-3d]">
          <div ref={sheet} className="absolute left-1/2 top-1/2 aspect-[3/2] w-[min(90vw,calc(84dvh*1.5))] [transform-style:preserve-3d] portrait:w-[min(88dvh,calc(92vw*1.5))]" style={{ translate: "-50% -50%" }}>
            {Column({ c: 0 })}
            <ul className="absolute inset-0 [transform:translateZ(2px)]">{pins}</ul>
          </div>
        </div>
        <button type="button" onClick={() => go(0)} className="absolute right-4 top-4 grid size-12 place-items-center rounded-full bg-[#fffaf0] text-[#241812] outline-offset-2 outline-white transition-[scale,opacity] duration-150 active:scale-95" style={{ opacity: "var(--shade,0)" }} aria-label="Fold the map">
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
      </dialog>
    </>
  );
}

function Cover({ children }: { children: ReactNode }) {
  return (
    <span className="absolute inset-0 grid place-items-center [container-type:inline-size]">
      <span className="grid size-full place-items-center p-[9cqw]" style={{ fontSize: "13cqw" }}>
        <span className="grid size-full place-items-center border-[1.2cqw] border-current p-[6cqw]">{children}</span>
      </span>
    </span>
  );
}
