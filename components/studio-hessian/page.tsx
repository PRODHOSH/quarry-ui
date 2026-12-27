"use client";

import { useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";
import { Film, type FilmContext } from "@/components/cinema/film";
import { PhoneMenu } from "@/components/cinema/menu";
import { usePast } from "@/components/cinema/use-past";
import { ASSETS } from "@/lib/studio-hessian/assets";
import { choice, LINKS, MATERIALS, SOFAS, TILES, type Swatch } from "@/lib/studio-hessian/data";

/** three.js loads only when the film starts, so the words and the first picture never wait for it. */
const mount = (ctx: FilmContext) => import("./film").then((m) => m.mountStudioHessian(ctx));

const focus = "outline-none focus-visible:ring-2 focus-visible:ring-current focus-visible:ring-offset-4 focus-visible:ring-offset-transparent";
const button = cn("inline-flex h-12 items-center justify-center bg-[var(--rust)] px-7 text-[17px] font-semibold text-[#fff4e4] transition-colors duration-200 hover:bg-[#7f2f10]", focus);
const display = "font-[family-name:var(--font-federo)] font-normal";
const wrap = "mx-auto max-w-[1480px] px-5 md:px-10";
const title = cn(display, "text-[clamp(2.7rem,6vw,6.2rem)] leading-[1.02]");

export function StudioHessianPage() {
  return (
    <div data-site className="bg-[var(--sage)] font-[family-name:var(--font-mulish)] text-[var(--bark)] antialiased [color-scheme:light] [--bark:#2a2117] [--moss:#434a22] [--plum:#47202f] [--rust:#9c3d17] [--sage:#d5d6c1] [--soft:#55503e] selection:bg-[var(--rust)] selection:text-white">
      <Nav />
      <main>
        <Film mount={mount} poster={`${ASSETS}/poster.webp`} posterClassName="object-[60%_50%]" screens={14} className="bg-[#c9b594] text-[var(--rust)]">
          <Words />
        </Film>
        <Materials />
        <Homes />
        <Steps />
        <Start />
      </main>
      <Footer />
    </div>
  );
}

function Nav() {
  const solid = usePast("materials");
  return (
    <header className={cn("fixed inset-x-0 top-0 z-50 transition-colors duration-300", solid ? "bg-[var(--sage)] text-[var(--bark)]" : "text-[#fff4e4]")}>
      <div className="mx-auto flex h-[80px] max-w-[1560px] items-center justify-between px-5 md:px-10">
        <a href="#top" className={cn(display, "text-[28px] leading-none", focus)}>Studio Hessian</a>
        <nav aria-label="Main" className="hidden items-center gap-9 text-[17px] font-semibold md:flex">
          {LINKS.map((l) => <a key={l.href} href={l.href} className={cn("py-2 underline-offset-[7px] hover:underline", focus)}>{l.label}</a>)}
        </nav>
        <a href="#start" className={cn(button, "hidden h-11 md:inline-flex")}>Show us your room</a>
        <PhoneMenu links={LINKS} action={{ href: "#start", label: "Show us your room" }} className="-mr-2" panelClassName={cn("bg-[var(--moss)] text-[#fff4e4]", display)} actionClassName="flex h-14 items-center justify-center bg-[var(--rust)] font-[family-name:var(--font-mulish)] text-[18px] font-semibold text-[#fff4e4]" />
      </div>
    </header>
  );
}

const big = cn(display, "text-[clamp(3.2rem,7.6vw,8rem)] leading-[0.98]");
const mid = cn(display, "text-[clamp(2.9rem,5.8vw,6.2rem)] leading-[1]");
const note = "mt-5 max-w-[21em] text-[18px] font-medium leading-relaxed md:text-[20px]";

/** Everything written over the film. The numbers are film time, from 0 to 1. */
function Words() {
  const at = "isolate absolute inset-x-5 bottom-24 md:inset-x-10 md:bottom-12";
  const shade = <div data-shade aria-hidden className="absolute -inset-x-5 -bottom-24 -top-28 -z-10 bg-[linear-gradient(0deg,rgb(30_18_10/0.74),rgb(30_18_10/0.3)_55%,transparent)] md:-inset-x-10 md:-bottom-12" />;
  return (
    <div className="absolute inset-0 text-[#fff4e4]">
      <div aria-hidden className="absolute inset-x-0 top-0 h-36 bg-[linear-gradient(rgb(30_18_10/0.6),transparent)]" />
      <div data-beat="-0.1,-0.01,0.08,0.12" className={at}>
        {shade}
        <h1 id="top" data-lines className={cn(big, "max-w-[6em]")}>Start with the&nbsp;floor</h1>
        <p data-rise className={note}>Rooms made from the ground up, out of things that get better with age.</p>
      </div>
      <div data-beat="0.42,0.45,0.52,0.55" className={at}>
        {shade}
        <h2 data-lines className={cn(mid, "max-w-[6em]")}>Then one wall that catches&nbsp;light</h2>
      </div>
      <div data-beat="0.64,0.67,0.74,0.77" className={at}>
        {shade}
        <h2 data-lines className={cn(mid, "max-w-[6em]")}>Something soft to fall&nbsp;into</h2>
      </div>
      <div data-beat="0.92,0.955" className={cn(at, "md:grid md:grid-cols-[1fr_auto] md:items-end md:gap-10")}>
        {shade}
        <h2 data-lines className={cn(mid, "max-w-[6em]")}>Now stay for the&nbsp;evening</h2>
        <div data-rise className="mt-6 flex flex-wrap items-end gap-x-9 gap-y-4 md:mr-52">
          <Swatches label="Sofa" list={SOFAS} part="sofa" />
          <Swatches label="Tiles" list={TILES} part="tile" />
        </div>
      </div>
    </div>
  );
}

/** Colours that change the real 3D room behind the words. */
function Swatches({ label, list, part }: { label: string; list: Swatch[]; part: "sofa" | "tile" }) {
  const now = useSyncExternalStore(choice.watch, () => choice.get()[part], () => list[0].color);
  return (
    <fieldset>
      <legend className="mb-2 text-[17px] font-semibold">{label}: {list.find((s) => s.color === now)?.name}</legend>
      <div className="flex gap-2">
        {list.map((s) => (
          <label key={s.id} title={s.name} className="relative size-12 cursor-pointer border-2 border-white/60 transition-transform has-checked:border-white has-checked:outline-3 has-checked:outline-offset-2 has-checked:outline-white has-focus-visible:ring-4 has-focus-visible:ring-[#ffc98a]" style={{ background: s.color }}>
            <input type="radio" name={`film-${part}`} aria-label={s.name} checked={now === s.color} onChange={() => choice.set({ [part]: s.color })} className="absolute inset-0 cursor-pointer opacity-0" />
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function Materials() {
  const [i, setI] = useState(0);
  const m = MATERIALS[i];
  return (
    <section id="materials" className="scroll-mt-16 py-20 md:py-28">
      <div className={wrap}>
        <h2 className={cn(title, "max-w-[9em]")}>Five things we use again and&nbsp;again</h2>
        <div className="mt-12 flex h-[340px] gap-1.5 md:mt-16 md:h-[520px] md:gap-3" role="group" aria-label="Materials">
          {MATERIALS.map((x, n) => (
            <button key={x.id} type="button" aria-pressed={n === i} aria-label={x.name} onClick={() => setI(n)} className={cn("relative min-w-0 overflow-hidden bg-cover bg-center transition-[flex-grow] duration-700 ease-[cubic-bezier(.2,.8,.2,1)] motion-reduce:transition-none", focus, "focus-visible:ring-4 focus-visible:ring-[var(--rust)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--sage)]", n === i ? "grow-[7] cursor-default" : "grow")} style={{ backgroundImage: `url(${ASSETS}/${x.id}.webp)`, flexBasis: 0 }} />
          ))}
        </div>
        <div aria-live="polite" className="mt-8 grid gap-x-12 gap-y-4 md:grid-cols-[1fr_1.4fr_auto] md:items-start">
          <h3 className={cn(display, "text-[clamp(2rem,3.4vw,3.4rem)] leading-none")}>{m.name}</h3>
          <p className="max-w-[32em] text-[18px] leading-relaxed text-[var(--soft)]">{m.from}. {m.text}</p>
          <p className="text-[18px] md:text-right"><span className="block text-[30px] font-bold tabular-nums leading-none">{m.price}</span><span className="mt-2 block">a square metre, lasts about {m.life} years</span></p>
        </div>
      </div>
    </section>
  );
}

function Homes() {
  return (
    <section id="homes" className="scroll-mt-16 bg-[var(--moss)] py-20 text-[#f3ecd9] md:py-28">
      <div className={cn(wrap, "grid gap-x-6 gap-y-14 md:grid-cols-12")}>
        <figure className="md:col-span-8">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${ASSETS}/home1.webp`} alt="A narrow living room with a rust sofa, a green tiled fireplace and an oak herringbone floor in evening sun" loading="lazy" className="w-full" />
          <figcaption className="mt-5 flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1"><span className={cn(display, "text-[clamp(1.9rem,3vw,3rem)]")}>House on Tanner Lane</span><span className="text-[17px]">62 m², five months</span></figcaption>
        </figure>
        <figure className="md:col-span-4 md:mt-40">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${ASSETS}/home2.webp`} alt="A small kitchen with walnut cabinets, green tiles, plum marble and a round window" loading="lazy" className="w-full" />
          <figcaption className="mt-5"><span className={cn(display, "block text-[clamp(1.9rem,3vw,3rem)]")}>Kitchen for Ines</span><span className="text-[17px]">11 m², nine weeks</span></figcaption>
        </figure>
        <h2 className={cn(title, "md:col-span-9")}>We would rather finish one room well than five rooms&nbsp;fast</h2>
      </div>
    </section>
  );
}

function Steps() {
  const steps = [["We sit in it", "One afternoon in your room, doing nothing but watching where the light goes.", "Week 1"], ["You touch it", "A box with every material, real size, to live with for ten days.", "Week 3"], ["We build it", "The same four people from the first saw cut to the last lamp.", "Week 8 onwards"], ["We come back", "After one winter, to oil the floor and fix what bothers you.", "A year later"]];
  return (
    <section className="py-20 md:py-28">
      <ol className={cn(wrap, "grid md:grid-cols-4 md:gap-6")}>
        {steps.map(([a, b, c]) => <li key={a} className="border-t-2 border-[var(--bark)] py-7"><h3 className={cn(display, "text-[clamp(1.9rem,2.8vw,2.8rem)] leading-none")}>{a}</h3><p className="mt-4 text-[18px] leading-relaxed text-[var(--soft)]">{b}</p><p className="mt-4 text-[17px] font-semibold">{c}</p></li>)}
      </ol>
    </section>
  );
}

const field = "h-14 w-full border border-[#8f7d8a] bg-[#fdf6ea] px-4 text-[18px] text-[var(--bark)] outline-none focus-visible:ring-3 focus-visible:ring-[#f0b27a]";

function Start() {
  const [size, setSize] = useState(24);
  const [level, setLevel] = useState(1);
  const [sent, setSent] = useState(false);
  const levels = [["Floor and walls", 420], ["The whole room", 980], ["Room and furniture", 1650]] as const;
  return (
    <section id="start" className="scroll-mt-16 bg-[var(--plum)] py-20 text-[#f8e9dc] md:py-28">
      <form onSubmit={(e) => { e.preventDefault(); setSent(true); }} onChange={() => setSent(false)} className={cn(wrap, "grid gap-14 lg:grid-cols-2 lg:gap-24")}>
        <div>
          <h2 className={title}>Show us your&nbsp;room</h2>
          <label className="mt-12 block text-[18px] font-semibold">How big is it?
            <span className={cn(display, "mt-2 block text-[clamp(3.6rem,7vw,7rem)] leading-none tabular-nums")}>{size} m²</span>
            <input type="range" min={6} max={90} value={size} onChange={(e) => setSize(+e.target.value)} className="mt-4 h-11 w-full max-w-[460px] accent-[#f0a062]" />
          </label>
          <fieldset className="mt-8">
            <legend className="text-[18px] font-semibold">How far should we go?</legend>
            <div className="mt-3 grid max-w-[460px]">
              {levels.map(([l], n) => <label key={l} className="flex min-h-13 cursor-pointer items-center gap-4 border-t border-[#f8e9dc]/35 text-[18px]"><input type="radio" name="level" checked={level === n} onChange={() => setLevel(n)} className="size-5 accent-[#f0a062]" />{l}</label>)}
            </div>
          </fieldset>
        </div>
        <div className="grid content-start gap-5 text-[17px] font-semibold sm:grid-cols-2 lg:pt-6">
          <label className="grid gap-2">Name<input name="name" required autoComplete="name" className={field} /></label>
          <label className="grid gap-2">Email<input name="email" type="email" required autoComplete="email" className={field} /></label>
          <label className="grid gap-2 sm:col-span-2">What bothers you about it today?<textarea name="note" rows={4} className={cn(field, "h-auto resize-y py-3")} /></label>
          <p className="flex flex-wrap items-baseline justify-between gap-x-6 border-t border-[#f8e9dc]/35 pt-5 sm:col-span-2"><span>Rooms like this cost around</span><span className="text-[34px] font-bold tabular-nums" aria-live="polite">€{(Math.round((size * levels[level][1]) / 500) * 500).toLocaleString("en")}</span></p>
          <button type="submit" className={cn(button, "h-14 bg-[#f0a062] text-[18px] text-[var(--bark)] hover:bg-[#ffbb85] sm:col-span-2")}>Ask for an afternoon</button>
          <p role="status" className="min-h-6 font-medium sm:col-span-2">{sent ? "This is a preview, so nothing was sent. Connect the form to your own inbox." : ""}</p>
        </div>
      </form>
    </section>
  );
}

function Footer() {
  return (
    <footer className="overflow-hidden bg-[var(--bark)] pt-14 text-[#e9dfc9]">
      <div className={cn(wrap, "flex flex-col gap-8 text-[17px] md:flex-row md:justify-between")}>
        <p className="max-w-[28em] leading-relaxed">Studio Hessian is a made-up interior studio. Swap in your own rooms, materials and prices.</p>
        <nav aria-label="Footer" className="flex flex-wrap content-start gap-x-8 gap-y-2 font-semibold">
          {LINKS.map((l) => <a key={l.href} href={l.href} className={cn("py-1.5 underline-offset-[7px] hover:underline", focus)}>{l.label}</a>)}
        </nav>
      </div>
      <p aria-hidden className={cn(display, "mt-8 select-none whitespace-nowrap text-center text-[14.4vw] leading-[1.1] text-[#d18a55]")}>Studio Hessian</p>
    </footer>
  );
}
