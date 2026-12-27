"use client";

import { useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Film, type FilmContext } from "@/components/cinema/film";
import { PhoneMenu } from "@/components/cinema/menu";
import { usePast } from "@/components/cinema/use-past";
import { ASSETS } from "@/lib/foldaway/assets";
import { LINKS, TRIPS, type Place } from "@/lib/foldaway/data";

/** three.js loads only when the film starts, so the words and the first picture never wait for it. */
const mount = (ctx: FilmContext) => import("./film").then((m) => m.mountFoldaway(ctx));

const focus = "outline-none focus-visible:ring-3 focus-visible:ring-current focus-visible:ring-offset-3 focus-visible:ring-offset-transparent";
const button = cn("inline-flex h-12 items-center justify-center rounded-[6px] bg-[var(--red)] px-6 text-[17px] font-semibold text-white transition-colors duration-200 hover:bg-[#a52f15] disabled:cursor-not-allowed disabled:opacity-50", focus);
const display = "font-[family-name:var(--font-chicle)] font-normal";
const wrap = "mx-auto max-w-[1440px] px-5 md:px-10";
const title = cn(display, "text-[clamp(3.1rem,7.4vw,7.4rem)] leading-[0.9]");

export function FoldawayPage() {
  return (
    <div data-site className="bg-[var(--paper)] font-[family-name:var(--font-figtree)] text-[var(--navy)] antialiased [color-scheme:light] [--navy:#17264a] [--paper:#fff7e6] [--red:#c43c1c] [--sand:#f2b866] [--sea:#8fcfd0] [--soft:#4c587a] selection:bg-[var(--sand)]">
      <Nav />
      <main>
        {/* Marks the place in the film where the night begins, so the menu can turn light. */}
        <div className="relative">
        <span id="night" aria-hidden className="absolute" style={{ top: "calc(760svh + 80px)" }} />
        <Film mount={mount} poster={`${ASSETS}/poster.webp`} screens={14} className="bg-[#8fcfd0] text-[var(--navy)]">
          <Words />
        </Film>
        </div>
        <Trips />
        <CardMaker />
        <Go />
      </main>
      <Footer />
    </div>
  );
}

function Nav() {
  const solid = usePast("trips"), dark = usePast("night");
  return (
    <header className={cn("fixed inset-x-0 top-0 z-50 transition-colors duration-500", solid ? "bg-[var(--paper)] text-[var(--navy)]" : dark ? "text-[#fff3d9]" : "text-[var(--navy)]")}>
      <div className="mx-auto flex h-[80px] max-w-[1520px] items-center justify-between px-5 md:px-10">
        <a href="#top" className={cn(display, "text-[38px] leading-none", focus)}>Foldaway</a>
        <nav aria-label="Main" className="hidden items-center gap-9 text-[17px] font-semibold md:flex">
          {LINKS.map((l) => <a key={l.href} href={l.href} className={cn("py-2 underline-offset-[7px] hover:underline", focus)}>{l.label}</a>)}
        </nav>
        <a href="#go" className={cn(button, "hidden h-11 focus-visible:ring-[var(--navy)] md:inline-flex")}>Save a seat</a>
        <PhoneMenu links={LINKS} action={{ href: "#go", label: "Save a seat" }} className="-mr-2" panelClassName={cn("bg-[var(--sand)] text-[var(--navy)]", display)} actionClassName="flex h-14 items-center justify-center rounded-[6px] bg-[var(--red)] font-[family-name:var(--font-figtree)] text-[18px] font-semibold text-white" />
      </div>
    </header>
  );
}

const big = cn(display, "text-[clamp(3.9rem,8.6vw,9rem)] leading-[0.84]");
const mid = cn(display, "text-[clamp(3.3rem,6.6vw,7rem)] leading-[0.88]");
const note = "mt-5 max-w-[19em] text-[18px] font-medium leading-relaxed md:text-[20px]";

/** Everything written over the film. The numbers are film time, from 0 to 1. */
function Words() {
  const low = "absolute inset-x-5 bottom-24 md:inset-x-10 md:bottom-12";
  return (
    <div className="absolute inset-0">
      <div data-beat="-0.1,-0.01,0.06,0.1" className="absolute inset-x-5 top-[104px] md:inset-x-10 md:top-[128px]">
        <h1 id="top" data-lines className={cn(big, "max-w-[5em]")}>Turn the page, go&nbsp;there</h1>
        <p data-rise className={note}>Small trips for people who still like maps. Eight seats, three places, one good book.</p>
      </div>
      <div data-beat="0.13,0.16,0.22,0.25" className={low}>
        <h2 data-lines className={cn(mid, "max-w-[5em] text-white")}>Here we sail to&nbsp;lunch</h2>
      </div>
      <div data-beat="0.42,0.45,0.52,0.55" className="absolute inset-x-5 top-[104px] md:inset-x-10 md:top-[128px]">
        <h2 data-lines className={cn(mid, "max-w-[5em] text-[#2b3a63]")}>Here we go up for&nbsp;soup</h2>
      </div>
      <div data-beat="0.73,0.76,0.83,0.86" className={cn(low, "text-[#fff3d9]")}>
        <h2 data-lines className={cn(mid, "max-w-[5em]")}>And here we stay up&nbsp;late</h2>
      </div>
      <div data-beat="0.92,0.955" className={cn(low, "flex flex-col items-start text-[#fff3d9]")}>
        <h2 data-lines className={cn(mid, "max-w-[4em]")}>Pick a&nbsp;page</h2>
        <a data-rise href="#trips" className={cn(button, "mt-7 h-14 bg-[var(--sand)] px-8 text-[18px] text-[var(--navy)] hover:bg-[#ffcd84]")}>See the three trips</a>
      </div>
    </div>
  );
}

/** One paper cut-out from the picture sheets. */
function Cut({ place, cell, className, style }: { place: Place; cell: number; className?: string; style?: React.CSSProperties }) {
  return <span aria-hidden className={cn("pointer-events-none block aspect-square bg-[length:300%_200%] bg-no-repeat drop-shadow-[0_6px_5px_rgb(20_20_50/0.32)]", className)} style={{ backgroundImage: `url(${ASSETS}/${place}.webp)`, backgroundPosition: `${(cell % 3) * 50}% ${Math.floor(cell / 3) * 100}%`, ...style }} />;
}

const LOOK: Record<Place, { bg: string; text: string; big: number; small: number; top: number }> = {
  island: { bg: "#8fcfd0", text: "#17264a", big: 2, small: 1, top: 5 },
  mountain: { bg: "#e5c4bd", text: "#17264a", big: 1, small: 4, top: 5 },
  desert: { bg: "#1c2350", text: "#fff3d9", big: 4, small: 1, top: 5 },
};

function Trips() {
  return (
    <section id="trips" className="scroll-mt-16 pt-20 md:pt-28">
      <div className={wrap}><h2 className={cn(title, "max-w-[6em]")}>Three trips a&nbsp;year</h2></div>
      <div className="mt-12 md:mt-16">
        {TRIPS.map((t, i) => {
          const l = LOOK[t.id];
          return (
            <article key={t.id} style={{ background: l.bg, color: l.text }} className="overflow-hidden">
              <div className={cn(wrap, "grid items-end gap-x-14 gap-y-10 pt-14 md:pt-20 lg:grid-cols-2")}>
                <div className={cn("relative h-[74vw] max-h-[520px] min-h-[300px] self-end", i % 2 ? "lg:order-2" : "")}>
                  <Cut place={t.id} cell={l.top} className={cn("absolute top-0 h-[38%]", i % 2 ? "left-0" : "right-0")} />
                  <Cut place={t.id} cell={l.big} className={cn("absolute bottom-0 h-[86%]", i % 2 ? "right-0" : "left-0")} />
                  <Cut place={t.id} cell={l.small} className={cn("absolute bottom-0 h-[46%]", i % 2 ? "left-[2%]" : "right-[2%]")} />
                </div>
                <div className="pb-14 md:pb-20">
                  <h3 className={cn(display, "text-[clamp(2.6rem,4.8vw,4.8rem)] leading-[0.92]")}>{t.name}</h3>
                  <p className="mt-5 max-w-[28em] text-[19px] leading-relaxed">{t.text}</p>
                  <ul className="mt-6 max-w-[34em] text-[17px] font-medium">{t.plan.map((x) => <li key={x} className="border-t border-current/30 py-3">{x}</li>)}</ul>
                  <div className="mt-6 flex flex-wrap items-end justify-between gap-6">
                    <p className="text-[17px]"><span className="block text-[34px] font-bold leading-none tabular-nums">€{t.price}</span><span className="mt-2 block">{t.days} days, {t.when}</span></p>
                    <a href="#go" className={button}>{t.left} seats left</a>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

type Bit = { id: number; place: Place; cell: number; x: number; y: number; size: number };
const NAMES: Record<Place, readonly string[]> = {
  island: ["Lighthouse", "Boat", "White town", "Palm", "Dolphin", "Sun"], mountain: ["Mountain", "Wooden house", "Cable car", "Firs", "Goat", "Cloud"], desert: ["Old town", "Camel", "Balloon", "Date palm", "Market stall", "Moon"],
};
const GROUND: Record<Place, { sky: string; far: string; near: string; name: string }> = {
  island: { sky: "#a9dcdc", far: "#3c97a3", near: "#14596a", name: "Sea" }, mountain: { sky: "#e9cbc4", far: "#c3d6e2", near: "#ffffff", name: "Snow" }, desert: { sky: "#252d63", far: "#d27a41", near: "#f2be78", name: "Sand" },
};

/** Build a paper card: choose a ground, add cut-outs, and drag them where you like. Arrow keys work too. */
function CardMaker() {
  const [ground, setGround] = useState<Place>("island");
  const [bits, setBits] = useState<Bit[]>([{ id: 1, place: "island", cell: 5, x: 76, y: 46, size: 24 }, { id: 2, place: "island", cell: 1, x: 40, y: 80, size: 34 }, { id: 3, place: "mountain", cell: 4, x: 74, y: 88, size: 26 }]);
  const [tray, setTray] = useState<Place>("island");
  const card = useRef<HTMLDivElement>(null);
  const next = useRef(4);
  const g = GROUND[ground];
  const move = (id: number, x: number, y: number) => setBits((b) => b.map((i) => (i.id === id ? { ...i, x: Math.min(98, Math.max(2, x)), y: Math.min(104, Math.max(14, y)) } : i)));
  const drag = (e: React.PointerEvent, id: number) => {
    if (!(e.buttons & 1)) return;
    const r = card.current!.getBoundingClientRect();
    move(id, ((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100 + 12);
  };
  const keys = (e: React.KeyboardEvent, b: Bit) => {
    const d = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }[e.key];
    if (d) { e.preventDefault(); move(b.id, b.x + d[0], b.y + d[1]); }
    if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); setBits((all) => all.filter((i) => i.id !== b.id)); }
  };
  return (
    <section id="card" className="scroll-mt-16 py-20 md:py-28">
      <div className={cn(wrap, "grid gap-10 lg:grid-cols-[1.55fr_1fr] lg:gap-14")}>
        <div>
          <div ref={card} role="group" aria-label="Your paper card" className="relative aspect-[3/2] touch-none overflow-hidden rounded-[6px] border-[10px] border-white shadow-[0_24px_40px_-26px_rgb(20_30_70/0.7)] transition-colors duration-500 md:border-[16px]" style={{ background: g.sky }}>
            <svg viewBox="0 0 300 200" preserveAspectRatio="none" className="absolute inset-0 size-full" aria-hidden>
              <path d="M0 142Q40 122 80 138T160 134T240 140T300 128V200H0Z" fill={g.far} className="transition-[fill] duration-500" /><path d="M0 172Q50 156 104 168T204 164T300 170V200H0Z" fill={g.near} className="transition-[fill] duration-500" />
            </svg>
            {bits.map((b) => (
              <button key={b.id} type="button" aria-label={`${NAMES[b.place][b.cell]}. Move with the arrow keys, remove with delete.`} onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setBits((all) => [...all.filter((i) => i.id !== b.id), b]); }} onPointerMove={(e) => drag(e, b.id)} onKeyDown={(e) => keys(e, b)} style={{ left: `${b.x}%`, top: `${b.y}%`, width: `${b.size}%` }} className={cn("absolute -translate-x-1/2 -translate-y-full cursor-grab rounded-[6px] active:cursor-grabbing", focus, "focus-visible:ring-[var(--navy)] focus-visible:ring-offset-0")}>
                <Cut place={b.place} cell={b.cell} />
              </button>
            ))}
          </div>
          <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Ground">
            {(Object.keys(GROUND) as Place[]).map((p) => <button key={p} type="button" aria-pressed={p === ground} onClick={() => setGround(p)} className={cn("flex h-12 items-center gap-3 rounded-[6px] border-2 border-[var(--navy)] px-4 text-[17px] font-semibold transition-colors", p === ground ? "bg-[var(--navy)] text-white" : "hover:bg-[#ffe9c2]", focus)}><span aria-hidden className="size-5 rounded-full border border-current" style={{ background: GROUND[p].far }} />{GROUND[p].name}</button>)}
            <button type="button" onClick={() => setBits([])} className={cn("ml-auto h-12 px-3 text-[17px] font-semibold underline underline-offset-[6px]", focus)}>Clear the card</button>
          </div>
        </div>
        <div>
          <h2 className={cn(display, "text-[clamp(3rem,5vw,5.2rem)] leading-[0.9]")}>Make a card, then make it&nbsp;true</h2>
          <p className="mt-5 max-w-[24em] text-[18px] leading-relaxed text-[var(--soft)]">Tap a piece to put it on the card and drag it where you want it. A goat at sea is fine by us.</p>
          <div className="mt-7 flex gap-6 text-[17px] font-semibold" role="group" aria-label="Pieces from">
            {TRIPS.map((t) => <button key={t.id} type="button" aria-pressed={tray === t.id} onClick={() => setTray(t.id)} className={cn("min-h-11 underline-offset-[7px] hover:underline", tray === t.id && "underline decoration-3", focus)}>{GROUND[t.id].name}</button>)}
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {NAMES[tray].map((name, cell) => (
              <button key={name} type="button" aria-label={`Add ${name.toLowerCase()}`} onClick={() => { const id = next.current++; setBits((b) => [...b.slice(-13), { id, place: tray, cell, x: 24 + ((id * 23) % 52), y: 66 + ((id * 11) % 26), size: 26 }]); }} className={cn("rounded-[6px] bg-[#ffe9c2] p-2 transition-colors hover:bg-[#ffd998]", focus)}><Cut place={tray} cell={cell} /></button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

const field = "h-14 w-full rounded-[6px] border-2 border-[var(--navy)] bg-white px-4 text-[18px] text-[var(--navy)] outline-none focus-visible:ring-3 focus-visible:ring-[var(--navy)]/40";

function Go() {
  const [trip, setTrip] = useState<Place>("island");
  const [people, setPeople] = useState(2);
  const [sent, setSent] = useState(false);
  const t = TRIPS.find((x) => x.id === trip)!;
  const seats = Math.min(people, t.left);
  return (
    <section id="go" className="scroll-mt-16 bg-[var(--sand)] py-20 md:py-28">
      <div className={cn(wrap, "grid gap-12 lg:grid-cols-2 lg:gap-24")}>
        <div>
          <h2 className={title}>Who is coming?</h2>
          <p className="mt-6 max-w-[26em] text-[19px] leading-relaxed">We answer in a day, by hand. You pay nothing until eight people have said yes, and then a third of it.</p>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); setSent(true); }} onChange={() => setSent(false)} className="grid content-start gap-5 text-[17px] font-semibold sm:grid-cols-2">
          <label className="grid gap-2">Trip<select name="trip" value={trip} onChange={(e) => setTrip(e.target.value as Place)} className={field}>{TRIPS.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
          <label className="grid gap-2">People<select name="people" value={seats} onChange={(e) => setPeople(+e.target.value)} className={field}>{Array.from({ length: t.left }, (_, i) => <option key={i}>{i + 1}</option>)}</select></label>
          <label className="grid gap-2">Name<input name="name" required autoComplete="name" className={field} /></label>
          <label className="grid gap-2">Email<input name="email" type="email" required autoComplete="email" className={field} /></label>
          <p className="flex items-baseline justify-between border-t-2 border-[var(--navy)] pt-5 sm:col-span-2"><span>{t.days} days for {seats}</span><span className="text-[34px] font-bold tabular-nums">€{(seats * t.price).toLocaleString("en")}</span></p>
          <button type="submit" className={cn(button, "h-14 text-[18px] sm:col-span-2")}>Save {seats === 1 ? "a seat" : `${seats} seats`}</button>
          <p role="status" className="min-h-6 font-medium sm:col-span-2">{sent ? "This is a preview, so nothing was sent. Connect the form to your own inbox." : ""}</p>
        </form>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="overflow-hidden bg-[var(--navy)] pt-14 text-[#fff3d9]">
      <div className={cn(wrap, "flex flex-col gap-8 text-[17px] md:flex-row md:justify-between")}>
        <p className="max-w-[28em] leading-relaxed">Foldaway is a made-up travel company. Swap in your own places, dates and paper cut-outs.</p>
        <nav aria-label="Footer" className="flex flex-wrap content-start gap-x-8 gap-y-2 font-semibold">
          {LINKS.map((l) => <a key={l.href} href={l.href} className={cn("py-1.5 underline-offset-[7px] hover:underline", focus)}>{l.label}</a>)}
        </nav>
      </div>
      <p aria-hidden className={cn(display, "mt-6 select-none whitespace-nowrap text-center text-[27.5vw] leading-[1.08] text-[var(--sea)]")}>Foldaway</p>
    </footer>
  );
}
