"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { Film, type FilmContext } from "@/components/cinema/film";
import { PhoneMenu } from "@/components/cinema/menu";
import { usePast } from "@/components/cinema/use-past";
import { ASSETS } from "@/lib/ninebore/assets";
import { HOLDS, LINKS, METALS, PARTS } from "@/lib/ninebore/data";

/** three.js loads only when the film starts, so the words and the first picture never wait for it. */
const mount = (ctx: FilmContext) => import("./film").then((m) => m.mountNinebore(ctx));

const focus = "outline-none focus-visible:ring-3 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-3 focus-visible:ring-offset-[var(--orange)]";
const button = cn("inline-flex h-12 items-center justify-center bg-[var(--orange)] px-7 text-[17px] font-semibold text-[var(--ink)] transition-colors duration-200 hover:bg-[#ff7d47]", focus);
const display = "font-[family-name:var(--font-saira)] font-bold uppercase tracking-[-0.01em]";
const wrap = "mx-auto max-w-[1520px] px-5 md:px-10";
const title = cn(display, "text-[clamp(2.7rem,6.2vw,6.6rem)] leading-[0.94]");

export function NineborePage() {
  return (
    <div data-site className="bg-[var(--mist)] font-[family-name:var(--font-plex)] text-[var(--ink)] antialiased [color-scheme:light] [--ink:#161b1f] [--mist:#d5d9d8] [--orange:#ff5a1f] [--soft:#454d52] selection:bg-[var(--orange)] selection:text-[var(--ink)]">
      <Nav />
      <main>
        <Film mount={mount} poster={`${ASSETS}/poster.webp`} posterClassName="object-[62%_50%]" screens={14} className="bg-[var(--mist)] text-[var(--orange)]">
          <Words />
        </Film>
        <Parts />
        <Size />
        <Floor />
        <Quote />
      </main>
      <Footer />
    </div>
  );
}

function Nav() {
  const solid = usePast("parts");
  return (
    <header className={cn("fixed inset-x-0 top-0 z-50 text-[var(--ink)] transition-colors duration-300", solid && "bg-[var(--mist)]")}>
      <div className="mx-auto flex h-[80px] max-w-[1600px] items-center justify-between px-5 md:px-10">
        <a href="#top" className={cn(display, "text-[30px] leading-none", focus)}>Ninebore</a>
        <nav aria-label="Main" className="hidden items-center gap-9 text-[17px] font-medium md:flex">
          {LINKS.slice(0, 2).map((l) => <a key={l.href} href={l.href} className={cn("py-2 decoration-2 underline-offset-[7px] hover:underline", focus)}>{l.label}</a>)}
        </nav>
        <a href="#quote" className={cn(button, "hidden h-11 md:inline-flex")}>Get a price</a>
        <PhoneMenu links={LINKS} action={{ href: "#quote", label: "Get a price" }} className="-mr-2" panelClassName={cn("bg-[var(--orange)] text-[var(--ink)]", display)} actionClassName="flex h-14 items-center justify-center bg-[var(--ink)] font-[family-name:var(--font-plex)] text-[18px] font-semibold normal-case text-white" />
      </div>
    </header>
  );
}

const big = cn(display, "text-[clamp(3.4rem,8.4vw,9rem)] leading-[0.88]");
const mid = cn(display, "text-[clamp(2.9rem,6vw,6.6rem)] leading-[0.92]");
const note = "mt-5 max-w-[20em] text-[18px] font-medium leading-relaxed md:text-[20px]";

/** Everything written over the film. The numbers are film time, from 0 to 1. */
function Words() {
  const at = "isolate absolute inset-x-5 top-28 md:inset-x-auto md:left-10 md:top-auto md:bottom-14 md:w-[46vw]";
  const shade = <div data-shade aria-hidden className="absolute -inset-x-5 -top-28 -bottom-24 -z-10 bg-[linear-gradient(180deg,rgb(213_217_216/0.96)_72%,rgb(213_217_216/0))] md:-left-10 md:-right-40 md:-top-56 md:-bottom-14 md:bg-[radial-gradient(ellipse_100%_100%_at_0%_100%,rgb(213_217_216/0.97)_35%,rgb(213_217_216/0.75)_60%,rgb(213_217_216/0)_100%)]" />;
  return (
    <div className="absolute inset-0 text-[var(--ink)]">
      <div aria-hidden className="absolute inset-x-0 top-0 h-32 bg-[linear-gradient(rgb(213_217_216/0.9),rgb(213_217_216/0))]" />
      <div data-beat="-0.1,-0.01,0.07,0.1" className={at}>
        {shade}
        <h1 id="top" data-lines className={big}>Cut to four microns</h1>
        <p data-rise className={note}>A solid block goes in. One finished part comes out. Scroll to run the machine.</p>
      </div>
      <div data-beat="0.17,0.2,0.32,0.35" className={at}>
        {shade}
        <h2 data-lines className={mid}>First the heavy work</h2>
        <p data-rise className={note}>Three deep passes take away two thirds of the metal in eleven minutes.</p>
      </div>
      <div data-beat="0.47,0.5,0.56,0.59" className={at}>
        {shade}
        <h2 data-lines className={mid}>Then the slow, careful pass</h2>
      </div>
      <div data-beat="0.63,0.655,0.755,0.78" className={at}>
        {shade}
        <p data-which className="text-[18px] font-semibold md:text-[20px]">Bore 1 of 9</p>
        <p className={cn(display, "mt-1 text-[clamp(3.6rem,8.4vw,9rem)] leading-[0.9] tabular-nums")}><span data-read>00.000</span><span className="ml-3 align-baseline text-[0.36em] normal-case">mm</span></p>
        <h2 data-rise className={note}>We measure every bore while the part is still in the machine.</h2>
      </div>
      <div data-beat="0.81,0.835,0.875,0.9" className={at}>
        {shade}
        <h2 data-lines className={mid}>One good part</h2>
      </div>
      <div data-beat="0.93,0.96" className={at}>
        {shade}
        <h2 data-lines className={mid}>Now make forty&#8209;eight&nbsp;more</h2>
        <a data-rise href="#quote" className={cn(button, "mt-7 h-14 text-[18px]")}>Get a price</a>
      </div>
    </div>
  );
}

/** One picture sheet holds all six parts, so the page loads a single file. */
function Part({ cell, className }: { cell: number; className?: string }) {
  return <span aria-hidden className={cn("block aspect-square bg-[length:300%_200%] bg-no-repeat", className)} style={{ backgroundImage: `url(${ASSETS}/parts.webp)`, backgroundPosition: `${(cell % 3) * 50}% ${Math.floor(cell / 3) * 100}%` }} />;
}

function Parts() {
  const [i, setI] = useState(0);
  const p = PARTS[i];
  const pale = p.tone === "#20262b";
  return (
    <section id="parts" className="scroll-mt-16 transition-colors duration-500 motion-reduce:transition-none" style={{ backgroundColor: p.tone, color: pale ? "#f1f3f2" : "#161b1f" }}>
      <div className={cn(wrap, "py-20 md:py-28")}>
        <h2 className={title}>Six we are proud&nbsp;of</h2>
        <div className="mt-8 grid items-center gap-x-10 gap-y-8 md:grid-cols-[1.15fr_1fr]">
          <Part key={i} cell={p.cell} className="mx-auto w-full max-w-[620px] motion-safe:animate-[nb-in_.6s_cubic-bezier(.2,.8,.2,1)] drop-shadow-[0_30px_26px_rgb(0_0_0/0.28)]" />
          <div aria-live="polite">
            <h3 className={cn(display, "text-[clamp(2.4rem,4.4vw,4.6rem)] leading-[0.95]")}>{p.name}</h3>
            <dl className="mt-8 text-[18px]">
              {[["Metal", p.metal], ["Holds", p.hold], ["Machine time", p.time]].map(([a, b]) => <div key={a} className="flex justify-between gap-6 border-t-2 border-current py-4"><dt>{a}</dt><dd className="text-right font-semibold tabular-nums">{b}</dd></div>)}
            </dl>
          </div>
        </div>
        <div role="group" aria-label="Choose a part" className="mt-10 grid grid-cols-3 gap-2 md:grid-cols-6 md:gap-3">
          {PARTS.map((x, n) => (
            <button key={x.name} type="button" aria-pressed={n === i} aria-label={x.name} onClick={() => setI(n)} className={cn("border-2 p-3 transition-colors outline-none focus-visible:ring-4 focus-visible:ring-current", n === i ? "border-current" : "border-transparent hover:border-current/40")}>
              <Part cell={x.cell} />
            </button>
          ))}
        </div>
      </div>
      <style>{"@keyframes nb-in{from{opacity:0;transform:translateY(40px) rotate(-8deg) scale(.94)}}"}</style>
    </section>
  );
}

/** Real sizes in microns, drawn to the same scale. The slider is a zoom. */
function Size() {
  const [zoom, setZoom] = useState(0);
  const view = 170 * Math.pow(12 / 170, zoom / 100);
  const ring = (d: number) => `${(d / view) * 100}%`;
  return (
    <section id="size" className="scroll-mt-16 overflow-hidden bg-[var(--ink)] py-20 text-[#eef1f0] md:py-28">
      <div className={cn(wrap, "grid items-center gap-12 md:grid-cols-2")}>
        <div>
          <h2 className={title}>How small is four&nbsp;microns?</h2>
          <p className="mt-6 max-w-[30em] text-[19px] leading-relaxed text-[#c3cacb]">The big circle is one of your hairs, cut across. The red one is a blood cell. The orange dot in the middle is the most we allow ourselves to be wrong.</p>
          <label className="mt-10 block max-w-[460px] text-[18px] font-semibold">Zoom in
            <input type="range" min={0} max={100} value={zoom} onChange={(e) => setZoom(+e.target.value)} aria-valuetext={`${Math.round(view)} microns across`} className="mt-3 h-11 w-full accent-[var(--orange)]" />
          </label>
          <p className="mt-2 text-[18px] tabular-nums">This window is {view < 20 ? view.toFixed(1) : Math.round(view)} µm wide</p>
        </div>
        <div className="relative mx-auto aspect-square w-full max-w-[620px] overflow-hidden bg-[#0c1013]" aria-hidden>
          <Disc size={ring(70)} className="bg-[radial-gradient(circle,#4b3325_0_12%,#7d5a40_16%_60%,#94704f_82%,#5e4330_94%,#3f2c1f)]" />
          <Disc size={ring(8)} className="bg-[radial-gradient(circle,#8f1a1c_0_18%,#d8332f_62%,#b22423)]" />
          <Disc size={ring(4)} className="bg-[var(--orange)]" />
          <span className={cn("absolute bottom-5 left-5 text-[17px] font-semibold transition-opacity duration-300", zoom > 45 && "opacity-0")}>A hair, 70 µm</span>
          <span className={cn("absolute bottom-5 left-5 text-[17px] font-semibold text-white transition-opacity duration-300", zoom <= 45 && "opacity-0")}>Blood cell 8 µm, our limit 4 µm</span>
        </div>
      </div>
    </section>
  );
}
function Disc({ size, className }: { size: string; className: string }) {
  return <span className={cn("absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full", className)} style={{ width: size, height: size }} />;
}

function Floor() {
  const facts = [["11", "machines, and somebody who knows each one by its sound"], ["0.3°", "is how much the room may warm up in a day"], ["1", "is a fine number to order. So is nine thousand"]];
  return (
    <section>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`${ASSETS}/floor.webp`} alt="The machine hall at Ninebore, with milling machines in two rows under a long skylight" loading="lazy" className="h-[62svh] min-h-[380px] w-full object-cover md:h-[86svh]" />
      <dl className={cn(wrap, "grid gap-x-10 gap-y-10 py-16 md:grid-cols-3 md:py-24")}>
        {facts.map(([a, b]) => <div key={a} className="flex flex-col"><dt className="order-2 mt-4 max-w-[17em] text-[19px] leading-relaxed text-[var(--soft)]">{b}</dt><dd className={cn(display, "text-[clamp(4rem,9vw,9.5rem)] leading-[0.82] tabular-nums")}>{a}</dd></div>)}
      </dl>
    </section>
  );
}

const field = "h-14 w-full border-2 border-[var(--ink)] bg-[#fff3ec] px-4 text-[18px] text-[var(--ink)] outline-none placeholder:text-[#6b4a3a] focus-visible:ring-4 focus-visible:ring-[var(--ink)]/45";

function Quote() {
  const [metal, setMetal] = useState(0);
  const [hold, setHold] = useState(1);
  const [count, setCount] = useState(20);
  const [sent, setSent] = useState(false);
  // The first part pays for setting up the machine. After that each one gets cheaper.
  const m = METALS[metal], each = m.base * HOLDS[hold].k * (0.62 + 0.38 / Math.sqrt(count)) + 380 / count, days = m.days + Math.ceil(count / 40) + (hold === 2 ? 2 : 0);
  const choice = "flex min-h-12 cursor-pointer items-center border-2 border-[var(--ink)] px-4 text-[17px] font-semibold has-checked:bg-[var(--ink)] has-checked:text-white has-focus-visible:ring-4 has-focus-visible:ring-[var(--ink)]/45";
  return (
    <section id="quote" className="scroll-mt-16 bg-[var(--orange)] py-20 md:py-28">
      <form onSubmit={(e) => { e.preventDefault(); setSent(true); }} onChange={() => setSent(false)} className={cn(wrap, "grid gap-14 lg:grid-cols-2 lg:gap-20")}>
        <div>
          <h2 className={title}>What would yours&nbsp;cost?</h2>
          <fieldset className="mt-10"><legend className="mb-3 text-[18px] font-semibold">Metal</legend>
            <div className="flex flex-wrap gap-2">{METALS.map((x, n) => <label key={x.id} className={choice}><input type="radio" name="metal" checked={metal === n} onChange={() => setMetal(n)} className="sr-only" />{x.name}</label>)}</div>
          </fieldset>
          <fieldset className="mt-7"><legend className="mb-3 text-[18px] font-semibold">How exact?</legend>
            <div className="flex flex-wrap gap-2">{HOLDS.map((x, n) => <label key={x.id} className={choice}><input type="radio" name="hold" checked={hold === n} onChange={() => setHold(n)} className="sr-only" />{x.name}</label>)}</div>
          </fieldset>
          <label className="mt-7 block max-w-[520px] text-[18px] font-semibold"><span className="flex justify-between"><span>How many?</span><span className="tabular-nums">{count}</span></span>
            <input type="range" min={1} max={500} value={count} onChange={(e) => setCount(+e.target.value)} className="mt-2 h-11 w-full accent-[var(--ink)]" />
          </label>
        </div>
        <div className="grid content-start gap-5 text-[17px] font-semibold sm:grid-cols-2 lg:pt-3">
          <p aria-live="polite" className="sm:col-span-2"><span className={cn(display, "block text-[clamp(4rem,9vw,9rem)] leading-[0.85] tabular-nums")}>€{each.toFixed(each < 100 ? 2 : 0)}</span><span className="mt-3 block text-[19px]">for each part, ready in {days} working days</span></p>
          <label className="mt-4 grid gap-2">Name<input name="name" required autoComplete="name" className={field} /></label>
          <label className="grid gap-2 sm:mt-4">Work email<input name="email" type="email" required autoComplete="email" className={field} /></label>
          <label className="grid gap-2 sm:col-span-2">What does the part do?<textarea name="note" rows={3} className={cn(field, "h-auto resize-y py-3")} /></label>
          <button type="submit" className="h-14 bg-[var(--ink)] text-[18px] font-semibold text-white outline-none transition-colors hover:bg-black focus-visible:ring-4 focus-visible:ring-[var(--ink)]/45 sm:col-span-2">Send us the drawing</button>
          <p role="status" className="min-h-6 sm:col-span-2">{sent ? "This is a preview, so nothing was sent. Connect the form to your own inbox." : ""}</p>
        </div>
      </form>
    </section>
  );
}

function Footer() {
  return (
    <footer className="overflow-hidden bg-[var(--ink)] pt-14 text-[#e4e8e7]">
      <div className={cn(wrap, "flex flex-col gap-8 text-[17px] md:flex-row md:justify-between")}>
        <p className="max-w-[28em] leading-relaxed">Ninebore is a made-up machine shop. Swap in your own parts, prices and tolerances.</p>
        <nav aria-label="Footer" className="flex flex-wrap content-start gap-x-8 gap-y-2 font-semibold">
          {LINKS.map((l) => <a key={l.href} href={l.href} className={cn("py-1.5 underline-offset-[7px] hover:underline", focus, "focus-visible:ring-white focus-visible:ring-offset-[var(--ink)]")}>{l.label}</a>)}
        </nav>
      </div>
      <p aria-hidden className={cn(display, "mt-8 select-none whitespace-nowrap pb-[0.08em] text-center text-[20vw] leading-[0.9] text-[var(--orange)]")}>Ninebore</p>
    </footer>
  );
}
