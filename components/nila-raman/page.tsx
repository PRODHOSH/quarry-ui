"use client";

import { useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Film, type FilmContext } from "@/components/cinema/film";
import { PhoneMenu } from "@/components/cinema/menu";
import { usePast } from "@/components/cinema/use-past";
import { ASSETS } from "@/lib/nila-raman/assets";
import { LINKS, STICKERS, THINGS } from "@/lib/nila-raman/data";

/** three.js loads only when the film starts, so the words and the first picture never wait for it. */
const mount = (ctx: FilmContext) => import("./film").then((m) => m.mountNilaRaman(ctx));

const focus = "outline-none focus-visible:ring-3 focus-visible:ring-current focus-visible:ring-offset-4 focus-visible:ring-offset-transparent";
const button = cn("inline-flex h-12 items-center justify-center rounded-xl bg-[var(--ink)] px-6 text-[17px] font-bold text-white transition-colors duration-200 hover:bg-[#3a2566]", focus);
const display = "font-[family-name:var(--font-climate)] font-normal uppercase";
const wrap = "mx-auto max-w-[1480px] px-5 md:px-10";
const title = cn(display, "text-[clamp(1.35rem,7.2vw,1.9rem)] leading-[1.02] md:text-[clamp(1.9rem,4.7vw,5rem)]");

export function NilaRamanPage() {
  return (
    <div data-site className="bg-[var(--lilac)] font-[family-name:var(--font-gabarito)] text-[var(--ink)] antialiased [color-scheme:light] [--ink:#1c1033] [--lilac:#c3b1f3] [--mint:#7dffb0] selection:bg-[var(--mint)]">
      <Nav />
      <main>
        <Film mount={mount} poster={`${ASSETS}/poster.webp`} posterClassName="object-[62%_50%]" screens={14} className="bg-[var(--lilac)] text-[var(--ink)]">
          <Words />
        </Film>
        <Things />
        <Lid />
        <Now />
        <Hello />
      </main>
      <Footer />
    </div>
  );
}

function Nav() {
  const solid = usePast("work");
  return (
    <header className={cn("fixed inset-x-0 top-0 z-50 transition-colors duration-300", solid && "bg-[var(--lilac)]")}>
      <div className="mx-auto flex h-[80px] max-w-[1560px] items-center justify-between px-5 md:px-10">
        <a href="#top" className={cn(display, "text-[20px] leading-none", focus)}>Nila Raman</a>
        <nav aria-label="Main" className="hidden items-center gap-9 text-[18px] font-semibold md:flex">
          {LINKS.slice(0, 2).map((l) => <a key={l.href} href={l.href} className={cn("py-2 decoration-[3px] underline-offset-[7px] hover:underline", focus)}>{l.label}</a>)}
        </nav>
        <a href="#hello" className={cn(button, "hidden h-11 md:inline-flex")}>Write to me</a>
        <PhoneMenu links={LINKS} action={{ href: "#hello", label: "Write to me" }} className="-mr-2" panelClassName={cn("bg-[var(--mint)] text-[var(--ink)]", display)} actionClassName="flex h-14 items-center justify-center rounded-xl bg-[var(--ink)] font-[family-name:var(--font-gabarito)] text-[18px] font-bold normal-case text-white" />
      </div>
    </header>
  );
}

const big = cn(display, "text-[clamp(2.15rem,5.6vw,6rem)] leading-[1]");
const mid = cn(display, "text-[clamp(1.9rem,4.5vw,4.8rem)] leading-[1.02]");
const note = "mt-5 max-w-[21em] text-[19px] font-medium leading-relaxed md:text-[22px]";

/** Everything written over the film. The numbers are film time, from 0 to 1. */
function Words() {
  const at = "isolate absolute inset-x-5 top-28 md:inset-x-auto md:left-10 md:top-auto md:bottom-14 md:w-[46vw]";
  const shade = <div data-shade aria-hidden className="absolute -inset-x-5 -top-28 -bottom-24 -z-10 bg-[linear-gradient(180deg,rgb(195_177_243/0.96)_70%,rgb(195_177_243/0))] md:-left-10 md:-right-32 md:-top-52 md:-bottom-14 md:bg-[radial-gradient(ellipse_100%_100%_at_0%_100%,rgb(195_177_243/0.95)_35%,rgb(195_177_243/0.7)_60%,rgb(195_177_243/0)_100%)]" />;
  return (
    <div className="absolute inset-0 text-[var(--ink)]">
      <div data-beat="-0.1,-0.01,0.08,0.115" className={at}>
        {shade}
        <h1 id="top" data-lines className={big}>Hi, I make things that&nbsp;beep</h1>
        <p data-rise className={note}>I am Nila, third year of electronics, and this laptop has seen everything.</p>
      </div>
      <div data-beat="0.2,0.23,0.3,0.335" className={at}>
        {shade}
        <h2 data-lines className={mid}>One sticker for each thing I&nbsp;broke</h2>
      </div>
      <div data-beat="0.49,0.52,0.585,0.615" className={at}>
        {shade}
        <h2 data-lines className={mid}>It is tidier&nbsp;inside</h2>
      </div>
      <div data-beat="0.7,0.73,0.8,0.83" className={at}>
        {shade}
        <h2 data-lines className={mid}>Three of them still&nbsp;work</h2>
      </div>
      <div data-beat="0.915,0.95" className={at}>
        {shade}
        <h2 data-lines className={mid}>There is room for one&nbsp;more</h2>
        <a data-rise href="#hello" className={cn(button, "mt-7 h-14 text-[18px]")}>Write to me</a>
      </div>
    </div>
  );
}

function Things() {
  return (
    <section id="work" className="scroll-mt-16">
      {THINGS.map((t, i) => (
        <article key={t.id} style={{ background: t.back, color: t.ink }} className="grid items-center overflow-hidden md:min-h-[92svh] md:grid-cols-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${ASSETS}/${t.id}.webp`} alt="" loading="lazy" className={cn("h-full max-h-[92svh] w-full object-cover [mask-image:linear-gradient(#000_84%,transparent)]", i % 2 ? "md:order-2 md:[mask-image:linear-gradient(270deg,#000_82%,transparent)]" : "md:[mask-image:linear-gradient(90deg,#000_82%,transparent)]")} />
          <div className="px-5 pb-16 pt-4 md:px-12 md:py-20">
            <h3 className={title}>{t.name}</h3>
            <p className="mt-5 max-w-[22em] text-[clamp(1.25rem,1.9vw,1.75rem)] font-medium leading-snug">{t.line}</p>
            <dl className="mt-9 max-w-[560px] text-[18px]">
              {[["Made of", t.made], ["Took", t.took], ["Still wrong", t.broke]].map(([a, b]) => <div key={a} className="grid grid-cols-[7em_1fr] gap-4 border-t-2 border-current py-4"><dt className="font-bold">{a}</dt><dd>{b}</dd></div>)}
            </dl>
          </div>
        </article>
      ))}
    </section>
  );
}

/** Drag stickers on a lid. Each one beeps in its own note when it lands. */
function Lid() {
  const [spots, setSpots] = useState(() => STICKERS.map((s, i) => ({ x: 50 + s.at[0] * 100, y: 50 - s.at[1] * 146, z: i })));
  const [sound, setSound] = useState(true);
  const [held, setHeld] = useState(-1);
  const lid = useRef<HTMLDivElement>(null), audio = useRef<AudioContext | null>(null), grab = useRef({ dx: 0, dy: 0 }), top = useRef<number>(STICKERS.length);
  const beep = (i: number) => {
    if (!sound) return;
    const a = (audio.current ??= new AudioContext()), o = a.createOscillator(), g = a.createGain(), t = a.currentTime;
    o.type = "square"; o.frequency.value = 330 * Math.pow(2, [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26][i] / 12);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + 0.18);
  };
  const move = (i: number, x: number, y: number) => setSpots((s) => s.map((v, n) => (n === i ? { ...v, x: Math.min(97, Math.max(3, x)), y: Math.min(95, Math.max(5, y)) } : v)));
  const lift = (i: number) => setSpots((s) => s.map((v, n) => (n === i ? { ...v, z: ++top.current } : v)));
  const point = (e: React.PointerEvent) => { const r = lid.current!.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100]; };
  return (
    <section id="stickers" className="scroll-mt-16 py-20 md:py-28">
      <div className={wrap}>
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <h2 className={cn(title, "max-w-[11em]")}>Move them, they&nbsp;beep</h2>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[18px] font-semibold"><input type="checkbox" checked={sound} onChange={(e) => setSound(e.target.checked)} className="size-5 accent-[var(--ink)]" />Sound on</label>
        </div>
        <div ref={lid} className="relative mx-auto mt-10 aspect-[320/219] w-full max-w-[1180px] rounded-[2.6%/3.8%] bg-[#d3d4da] shadow-[0_3px_0_#9d9fa9,0_34px_44px_-18px_rgb(28_16_51/0.45)]">
          {STICKERS.map((s, i) => (
            <button key={s.name} type="button" aria-label={`${s.name}. Drag it, or move it with the arrow keys`}
              onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); const [x, y] = point(e); grab.current = { dx: spots[i].x - x, dy: spots[i].y - y }; setHeld(i); lift(i); }}
              onPointerMove={(e) => { if (held !== i) return; const [x, y] = point(e); move(i, x + grab.current.dx, y + grab.current.dy); }}
              onPointerUp={() => { if (held === i) { setHeld(-1); beep(i); } }} onPointerCancel={() => setHeld(-1)}
              onKeyDown={(e) => { const d = ({ ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -3], ArrowDown: [0, 3] } as Record<string, number[]>)[e.key]; if (d) { e.preventDefault(); move(i, spots[i].x + d[0], spots[i].y + d[1]); } else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); lift(i); beep(i); } }}
              className="absolute aspect-square cursor-grab touch-none rounded-2xl bg-[length:300%_200%] outline-none transition-[filter,scale] duration-200 focus-visible:ring-4 focus-visible:ring-[var(--ink)] active:cursor-grabbing"
              style={{ left: `${spots[i].x}%`, top: `${spots[i].y}%`, zIndex: spots[i].z, width: `${s.size * 100}%`, transform: `translate(-50%,-50%) rotate(${s.turn}deg)`, scale: held === i ? "1.09" : "1", filter: held === i ? "drop-shadow(0 18px 12px rgb(28 16 51 / .35))" : "drop-shadow(0 1.5px 1px rgb(28 16 51 / .35))", backgroundImage: `url(${ASSETS}/stickers${s.sheet}.webp)`, backgroundPosition: `${(s.cell % 3) * 50}% ${Math.floor(s.cell / 3) * 100}%` }} />
          ))}
        </div>
      </div>
    </section>
  );
}

function Now() {
  const list = [["Learning", "How radios work, and why mine picks up a cooking show."], ["Reading", "Datasheets on the bus. Yes, for fun."], ["Teaching", "Soldering to first years, every Thursday at five."], ["Looking for", "A summer place where somebody lets me hold the oscilloscope."]];
  return (
    <section className="bg-[var(--mint)] py-20 md:py-28">
      <div className={cn(wrap, "grid gap-12 md:grid-cols-[5fr_7fr]")}>
        <h2 className={title}>This month</h2>
        <dl>{list.map(([a, b]) => <div key={a} className="grid gap-x-8 gap-y-1 border-t-2 border-[var(--ink)] py-6 md:grid-cols-[9em_1fr]"><dt className="text-[22px] font-extrabold">{a}</dt><dd className="text-[22px] leading-snug">{b}</dd></div>)}</dl>
      </div>
    </section>
  );
}

const field = "h-14 w-full rounded-xl border-2 border-[#8d78c9] bg-[#f5f0ff] px-4 text-[18px] text-[var(--ink)] outline-none focus-visible:border-[var(--mint)] focus-visible:ring-3 focus-visible:ring-[var(--mint)]";

function Hello() {
  const [sent, setSent] = useState(false);
  return (
    <section id="hello" className="scroll-mt-16 bg-[var(--ink)] py-20 text-[#efe6ff] md:py-28">
      <div className={cn(wrap, "grid gap-12 lg:grid-cols-2 lg:gap-24")}>
        <div><h2 className={cn(title, "lg:text-[clamp(1.9rem,3.6vw,3.9rem)]")}>Got a thing that should beep?</h2><p className="mt-6 max-w-[26em] text-[20px] leading-relaxed">Internships, broken radios, and bad ideas are all welcome. I answer after class.</p></div>
        <form onSubmit={(e) => { e.preventDefault(); setSent(true); }} onChange={() => setSent(false)} className="grid content-start gap-5 text-[18px] font-semibold sm:grid-cols-2">
          <label className="grid gap-2">Name<input name="name" required autoComplete="name" className={field} /></label>
          <label className="grid gap-2">Email<input name="email" type="email" required autoComplete="email" className={field} /></label>
          <label className="grid gap-2 sm:col-span-2">What should it do?<textarea name="note" rows={4} required className={cn(field, "h-auto resize-y py-3")} /></label>
          <button type="submit" className="h-14 rounded-xl bg-[var(--mint)] text-[18px] font-bold text-[var(--ink)] outline-none transition-colors hover:bg-white focus-visible:ring-3 focus-visible:ring-white sm:col-span-2">Send it over</button>
          <p role="status" className="min-h-6 sm:col-span-2">{sent ? "This is a preview, so nothing was sent. Connect the form to your own inbox." : ""}</p>
        </form>
      </div>
    </section>
  );
}

/** The font has a year axis: the later the year, the more the letters melt. */
function Footer() {
  const [year, setYear] = useState(1979);
  return (
    <footer className="overflow-hidden bg-[var(--lilac)] pt-14">
      <div className={cn(wrap, "flex flex-col gap-8 text-[18px] md:flex-row md:items-end md:justify-between")}>
        <p className="max-w-[26em] leading-relaxed">Nila Raman is a made-up student. Swap in your own name, stickers and things.</p>
        <label className="block w-full max-w-[380px] font-semibold"><span className="flex justify-between"><span>Leave my name in the sun</span><span className="tabular-nums">{year}</span></span>
          <input type="range" min={1979} max={2050} value={year} onChange={(e) => setYear(+e.target.value)} className="mt-1 h-11 w-full accent-[var(--ink)]" />
        </label>
      </div>
      <p aria-hidden className={cn(display, "mt-6 select-none whitespace-nowrap pb-[0.12em] text-center text-[10.6vw] leading-[1.05]")} style={{ fontVariationSettings: `"YEAR" ${year}` }}>Nila Raman</p>
    </footer>
  );
}
