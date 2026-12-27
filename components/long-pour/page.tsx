"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Film, type FilmContext } from "@/components/cinema/film";
import { PhoneMenu } from "@/components/cinema/menu";
import { usePast } from "@/components/cinema/use-past";
import { ASSETS } from "@/lib/long-pour/assets";
import { HOURS, LINKS, PASTRY } from "@/lib/long-pour/data";
import { createCup, type Step } from "./art";

/** three.js loads only when the film starts, so the words and the first picture never wait for it. */
const mount = (ctx: FilmContext) => import("./film").then((m) => m.mountLongPour(ctx));

const focus = "outline-none focus-visible:ring-3 focus-visible:ring-current focus-visible:ring-offset-4 focus-visible:ring-offset-transparent";
const button = cn("inline-flex h-12 items-center justify-center rounded-full bg-[var(--pistachio)] px-7 text-[17px] font-bold text-[var(--ox)] transition-colors duration-200 hover:bg-[#d4e6a6]", focus);
const display = "font-[family-name:var(--font-ultra)] font-normal";
const wrap = "mx-auto max-w-[1480px] px-5 md:px-10";
const title = cn(display, "text-[clamp(2.1rem,9.6vw,2.7rem)] leading-[1.02] tracking-[-0.02em] md:text-[clamp(2.7rem,5.6vw,6rem)]");

export function LongPourPage() {
  return (
    <div data-site className="bg-[var(--pistachio)] font-[family-name:var(--font-bricolage)] text-[var(--ox)] antialiased [color-scheme:light] [--milk:#fbf0dc] [--ox:#471013] [--pistachio:#c1d78c] selection:bg-[var(--ox)] selection:text-[var(--milk)]">
      <Nav />
      <main>
        <Film mount={mount} poster={`${ASSETS}/poster.webp`} posterClassName="object-[64%_50%]" screens={14} className="bg-[#3a0f10] text-[var(--pistachio)]">
          <Words />
        </Film>
        <Warm />
        <Pour />
        <Room />
        <Table />
      </main>
      <Footer />
    </div>
  );
}

function Nav() {
  const solid = usePast("warm");
  return (
    <header className={cn("fixed inset-x-0 top-0 z-50 transition-colors duration-300", solid ? "bg-[var(--pistachio)] text-[var(--ox)]" : "text-[var(--milk)]")}>
      <div className="mx-auto flex h-[80px] max-w-[1560px] items-center justify-between px-5 md:px-10">
        <a href="#top" className={cn(display, "text-[27px] leading-none tracking-[-0.02em]", focus)}>Long Pour</a>
        <nav aria-label="Main" className="hidden items-center gap-9 text-[17px] font-semibold md:flex">
          {LINKS.slice(0, 2).map((l) => <a key={l.href} href={l.href} className={cn("py-2 decoration-2 underline-offset-[7px] hover:underline", focus)}>{l.label}</a>)}
        </nav>
        <a href="#table" className={cn(button, "hidden h-11 md:inline-flex", solid && "bg-[var(--ox)] text-[var(--milk)] hover:bg-[#6b1b1f]")}>Keep a table</a>
        <PhoneMenu links={LINKS} action={{ href: "#table", label: "Keep a table" }} className="-mr-2" panelClassName={cn("bg-[var(--ox)] text-[var(--milk)]", display)} actionClassName="flex h-14 items-center justify-center rounded-full bg-[var(--pistachio)] font-[family-name:var(--font-bricolage)] text-[18px] font-bold text-[var(--ox)]" />
      </div>
    </header>
  );
}

const big = cn(display, "text-[clamp(2.9rem,7.2vw,7.8rem)] leading-[0.98] tracking-[-0.025em]");
const mid = cn(display, "text-[clamp(2.5rem,5.6vw,6rem)] leading-[1] tracking-[-0.02em]");
const note = "mt-5 max-w-[21em] text-[18px] font-medium leading-relaxed md:text-[21px]";

/** Everything written over the film. The numbers are film time, from 0 to 1. */
function Words() {
  const at = "isolate absolute inset-x-5 top-28 md:inset-x-auto md:left-10 md:top-auto md:bottom-14 md:w-[48vw]";
  const shade = <div data-shade aria-hidden className="absolute -inset-x-5 -top-28 -bottom-24 -z-10 bg-[linear-gradient(180deg,rgb(45_10_11/0.86)_66%,rgb(45_10_11/0))] md:-left-10 md:-right-32 md:-top-56 md:-bottom-14 md:bg-[radial-gradient(ellipse_100%_100%_at_0%_100%,rgb(45_10_11/0.9)_30%,rgb(45_10_11/0.62)_58%,rgb(45_10_11/0)_100%)]" />;
  return (
    <div className="absolute inset-0 text-[var(--milk)]">
      <div aria-hidden className="absolute inset-x-0 top-0 h-32 bg-[linear-gradient(rgb(45_10_11/0.7),transparent)]" />
      <div data-beat="-0.1,-0.01,0.08,0.115" className={at}>
        {shade}
        <h1 id="top" data-lines className={big}>Four minutes, no&nbsp;rush</h1>
        <p data-rise className={note}>That is how long a good cup takes here. Put your phone away, or at least face down.</p>
      </div>
      <div data-beat="0.2,0.23,0.3,0.33" className={at}>
        {shade}
        <h2 data-lines className={mid}>From high up, to&nbsp;mix</h2>
      </div>
      <div data-beat="0.42,0.45,0.58,0.61" className={at}>
        {shade}
        <h2 data-lines className={cn(mid, "md:max-w-[6em]")}>Then low, and wiggle a&nbsp;bit</h2>
      </div>
      <div data-beat="0.655,0.685,0.755,0.785" className={at}>
        {shade}
        <h2 data-lines className={mid}>One pull, one&nbsp;leaf</h2>
      </div>
      <div data-beat="0.9,0.935" className={at}>
        {shade}
        <h2 data-lines className={cn(mid, "md:max-w-[4.4em]")}>Now sit down</h2>
        <a data-rise href="#warm" className={cn(button, "mt-7 h-14 text-[18px]")}>See what is warm</a>
      </div>
    </div>
  );
}

function Warm() {
  const [tray, setTray] = useState<number[]>(() => PASTRY.map(() => 0));
  const count = tray.reduce((a, b) => a + b, 0), total = tray.reduce((s, n, i) => s + n * PASTRY[i].price, 0);
  const change = (i: number, d: number) => setTray((t) => t.map((v, n) => (n === i ? Math.max(0, Math.min(12, v + d)) : v)));
  const round = "grid size-11 place-items-center rounded-full border-2 border-[var(--ox)] text-[24px] font-bold leading-none outline-none transition-colors hover:bg-[var(--ox)] hover:text-[var(--milk)] focus-visible:ring-4 focus-visible:ring-[var(--ox)]/40";
  return (
    <section id="warm" className="scroll-mt-16 py-20 md:py-28">
      <div className={wrap}>
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <h2 className={title}>Warm right&nbsp;now</h2>
          <p className="text-[19px] font-semibold" aria-live="polite">{count ? <>{count} on your tray, <span className="tabular-nums">€{total.toFixed(2)}</span>. Pay at the counter.</> : "Nothing on your tray yet."}</p>
        </div>
        <ul className="mt-10 grid grid-cols-2 gap-x-3 gap-y-9 md:mt-14 md:grid-cols-3 md:gap-x-5 md:gap-y-12">
          {PASTRY.map((p, i) => (
            <li key={p.name}>
              <div className="group overflow-hidden rounded-[24px]" style={{ background: p.back }}>
                <div role="img" aria-label={p.name} className="mx-auto aspect-square w-[86%] bg-[length:300%_200%] drop-shadow-[0_18px_14px_rgb(71_16_19/0.32)] transition-transform duration-700 ease-[cubic-bezier(.2,.8,.2,1)] group-hover:rotate-[14deg] motion-reduce:transition-none" style={{ backgroundImage: `url(${ASSETS}/pastry.webp)`, backgroundPosition: `${(p.cell % 3) * 50}% ${Math.floor(p.cell / 3) * 100}%` }} />
              </div>
              <div className="mt-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div><h3 className="text-[19px] font-bold leading-tight md:text-[23px]">{p.name}</h3><p className="mt-1 text-[17px] tabular-nums">€{p.price.toFixed(2)}, out at {p.out}</p></div>
                <div className="flex items-center gap-2"><button type="button" onClick={() => change(i, -1)} disabled={!tray[i]} aria-label={`One ${p.name} less`} className={cn(round, "disabled:pointer-events-none disabled:opacity-35")}>-</button><span className="w-7 text-center text-[19px] font-bold tabular-nums">{tray[i]}</span><button type="button" onClick={() => change(i, 1)} aria-label={`One more ${p.name}`} className={round}>+</button></div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const MOST = 110;
/** The picture that waits in the cup before anybody touches it: a small heart. */
const HEART: Step[] = [{ x: 0, y: 0.12, r: 0.34, kind: 0 }, { x: 0, y: 0.2, r: 0.2, kind: 1 }, { x: 0, y: 0.24, r: 0.27, kind: 0 }, { x: 0, y: 0.3, r: 0.5, kind: 2, wx: 0, wy: -1 }];

/** Hold and move to pour. Every pour pushes the last one outwards, exactly like in a real cup. */
function Pour() {
  const canvas = useRef<HTMLCanvasElement>(null), cup = useRef<ReturnType<typeof createCup>>(null), steps = useRef<Step[]>([...HEART]), hold = useRef<{ x: number; y: number; id: number } | null>(null);
  const [tool, setTool] = useState<0 | 1 | 2>(0), [used, setUsed] = useState(0), [fresh, setFresh] = useState(true), [ok, setOk] = useState(true);
  useEffect(() => {
    const c = canvas.current!, view = createCup(c, MOST); cup.current = view; let live = true;
    queueMicrotask(() => { if (live) setOk(!!view); });
    const draw = () => view?.draw(steps.current), watch = new ResizeObserver(draw); watch.observe(c); draw();
    return () => { live = false; watch.disconnect(); view?.dispose(); cup.current = null; };
  }, []);
  const add = (s: Step) => { if (steps.current.length >= MOST) return; steps.current.push(s); cup.current?.draw(steps.current); setUsed(steps.current.length); };
  const place = (e: React.PointerEvent) => { const b = canvas.current!.getBoundingClientRect(); return { x: (((e.clientX - b.left) / b.width) * 2 - 1) * 1.09, y: (1 - ((e.clientY - b.top) / b.height) * 2) * 1.09 }; };
  const begin = (e: React.PointerEvent) => {
    const p = place(e); if (Math.hypot(p.x, p.y) > 0.98) return; e.currentTarget.setPointerCapture(e.pointerId);
    if (fresh) { steps.current = []; setFresh(false); }
    if (tool !== 2) add({ ...p, r: tool ? 0.07 : 0.11, kind: tool });
    // Holding still keeps pouring, so the drop grows.
    const id = window.setInterval(() => { const last = steps.current[steps.current.length - 1]; if (tool !== 2 && last && last.kind === tool && last.r < 0.36) { last.r = Math.hypot(last.r, 0.028); cup.current?.draw(steps.current); } }, 30);
    hold.current = { ...p, id };
  };
  const drag = (e: React.PointerEvent) => {
    const h = hold.current; if (!h) return; const p = place(e), dx = p.x - h.x, dy = p.y - h.y, far = Math.hypot(dx, dy); if (far < (tool === 2 ? 0.16 : 0.055) || Math.hypot(p.x, p.y) > 0.98) return;
    if (tool === 2) add({ x: h.x + dx * 0.2, y: h.y + dy * 0.2, r: Math.min(0.24, far * 0.8), kind: 2, wx: dx / far, wy: dy / far }); else add({ ...p, r: tool ? 0.05 : 0.082, kind: tool });
    h.x = p.x; h.y = p.y;
  };
  const end = () => { if (hold.current) { clearInterval(hold.current.id); hold.current = null; } };
  const reset = (to: Step[], untouched: boolean) => { steps.current = [...to]; cup.current?.draw(steps.current); setUsed(to.length); setFresh(untouched); };
  /** For keyboards: a ready-made rosetta, poured in one go. */
  const rosetta = () => { const s: Step[] = [{ x: 0, y: -0.2, r: 0.28, kind: 0 }]; for (let i = 0; i < 10; i++) { const u = i / 9, y = -0.25 + u * 0.75, d = i % 2 ? 0.03 : -0.03; s.push({ x: d, y, r: 0.11 - u * 0.03, kind: 1 }, { x: -d, y: y + 0.01, r: 0.19 - u * 0.05, kind: 0 }); } s.push({ x: 0, y: 0.1, r: 0.6, kind: 2, wx: 0, wy: -1 }); reset(s, true); };
  const full = used >= MOST, pill = "flex min-h-12 cursor-pointer items-center rounded-full border-2 border-[var(--milk)] px-6 text-[18px] font-bold has-checked:bg-[var(--milk)] has-checked:text-[var(--ox)] has-focus-visible:ring-4 has-focus-visible:ring-[var(--pistachio)]";
  return (
    <section id="pour" className="scroll-mt-16 overflow-hidden bg-[var(--ox)] py-20 text-[var(--milk)] md:py-28">
      <div className={cn(wrap, "grid items-center gap-12 md:grid-cols-[5fr_6fr]")}>
        <div>
          <h2 className={title}>Go on, pour&nbsp;one</h2>
          <p className="mt-6 max-w-[26em] text-[20px] leading-relaxed">Hold and move inside the cup. New milk pushes the old milk outwards. Finish with the stick.</p>
          <fieldset className="mt-8"><legend className="sr-only">What is in your hand</legend><div className="flex flex-wrap gap-2.5">{(["Milk", "Coffee", "Stick"] as const).map((l, i) => <label key={l} className={pill}><input type="radio" name="tool" checked={tool === i} onChange={() => setTool(i as 0 | 1 | 2)} className="sr-only" />{l}</label>)}</div></fieldset>
          <div className="mt-7 flex flex-wrap gap-x-7 gap-y-1 text-[18px] font-bold"><button type="button" onClick={rosetta} className={cn("min-h-11 underline decoration-2 underline-offset-[7px]", focus)}>Show me how</button><button type="button" onClick={() => reset([], false)} className={cn("min-h-11 underline decoration-2 underline-offset-[7px]", focus)}>Fresh cup</button></div>
          <p role="status" className="mt-4 min-h-7 text-[18px]">{!ok ? "Your browser cannot draw the cup, but our barista can." : full ? "The cup is full. Drink it, or take a fresh one." : ""}</p>
        </div>
        <div className="relative mx-auto aspect-square w-full max-w-[640px] rounded-full bg-[var(--pistachio)] p-[13%] shadow-[0_40px_60px_-20px_rgb(0_0_0/0.6)]">
          <canvas ref={canvas} role="img" aria-label="A cup of coffee seen from above that you can pour milk into" onPointerDown={begin} onPointerMove={drag} onPointerUp={end} onPointerCancel={end} className="block aspect-square w-full cursor-crosshair touch-none rounded-full shadow-[0_14px_24px_rgb(40_30_5/0.45)]" />
        </div>
      </div>
    </section>
  );
}

function Room() {
  return (
    <section className="bg-[var(--milk)]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`${ASSETS}/room.webp`} alt="The café: a long oxblood tiled bar, stools, and morning sun across the floor" loading="lazy" className="h-[62svh] min-h-[380px] w-full object-cover md:h-[88svh]" />
      <div className={cn(wrap, "grid gap-12 py-20 md:grid-cols-[7fr_4fr] md:gap-20 md:py-28")}>
        <div><h2 className={title}>Eleven stools and a very long&nbsp;bar</h2>
          <dl className="mt-10 text-[20px]">{HOURS.map(([a, b]) => <div key={a} className="flex flex-wrap justify-between gap-x-6 border-t-2 border-[var(--ox)] py-4"><dt className="font-bold">{a}</dt><dd>{b}</dd></div>)}</dl></div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`${ASSETS}/pour.webp`} alt="Hands pouring milk into a cup, a leaf forming on top" loading="lazy" className="w-full rounded-[24px]" />
      </div>
    </section>
  );
}

const field = "h-14 w-full rounded-2xl border-2 border-[var(--ox)] bg-[#f4f8e4] px-4 text-[18px] text-[var(--ox)] outline-none focus-visible:ring-4 focus-visible:ring-[var(--ox)]/40";

function Table() {
  const [sent, setSent] = useState(false);
  return (
    <section id="table" className="scroll-mt-16 py-20 md:py-28">
      <div className={cn(wrap, "grid gap-12 lg:grid-cols-2 lg:gap-24")}>
        <div><h2 className={title}>Keep us a&nbsp;corner</h2><p className="mt-6 max-w-[25em] text-[20px] leading-relaxed">The window table goes first. We hold it for fifteen minutes, then the cat gets it.</p></div>
        <form onSubmit={(e) => { e.preventDefault(); setSent(true); }} onChange={() => setSent(false)} className="grid content-start gap-5 text-[18px] font-semibold sm:grid-cols-2">
          <label className="grid gap-2">Name<input name="name" required autoComplete="name" className={field} /></label>
          <label className="grid gap-2">Phone<input name="phone" type="tel" required autoComplete="tel" className={field} /></label>
          <label className="grid gap-2">Day<input name="day" type="date" required className={field} /></label>
          <label className="grid gap-2">Around<select name="time" className={field}>{["08:00", "09:30", "11:00", "13:00", "15:00"].map((t) => <option key={t}>{t}</option>)}</select></label>
          <button type="submit" className={cn(button, "h-14 bg-[var(--ox)] text-[18px] text-[var(--milk)] hover:bg-[#6b1b1f] sm:col-span-2")}>Keep the table</button>
          <p role="status" className="min-h-7 sm:col-span-2">{sent ? "This is a preview, so nothing was booked. Connect the form to your own system." : ""}</p>
        </form>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="overflow-hidden bg-[var(--ox)] pt-14 text-[var(--milk)]">
      <div className={cn(wrap, "flex flex-col gap-8 text-[18px] md:flex-row md:justify-between")}>
        <p className="max-w-[27em] leading-relaxed">Long Pour is a made-up café. Swap in your own coffee, pastry and hours.</p>
        <nav aria-label="Footer" className="flex flex-wrap content-start gap-x-8 gap-y-2 font-semibold">
          {LINKS.map((l) => <a key={l.href} href={l.href} className={cn("py-1.5 underline-offset-[7px] hover:underline", focus)}>{l.label}</a>)}
        </nav>
      </div>
      <p aria-hidden className={cn(display, "mt-8 select-none whitespace-nowrap pb-[0.1em] text-center text-[15.4vw] leading-[1.05] tracking-[-0.03em] text-[var(--pistachio)]")}>Long Pour</p>
    </footer>
  );
}
