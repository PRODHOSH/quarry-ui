"use client";

import { useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Film, type FilmContext } from "@/components/cinema/film";
import { PhoneMenu } from "@/components/cinema/menu";
import { usePast } from "@/components/cinema/use-past";
import { ASSETS } from "@/lib/ines-varga/assets";
import { DOOR, LINE, LINKS, PRINTS, START, STEP, TRAY, WORK, type Print } from "@/lib/ines-varga/data";

/** three.js loads only when the film starts, so the words and the first picture never wait for it. */
const mount = (ctx: FilmContext) => import("./film").then((m) => m.mountInesVarga(ctx));

const focus = "outline-none focus-visible:ring-2 focus-visible:ring-current focus-visible:ring-offset-4 focus-visible:ring-offset-transparent";
const button = cn("inline-flex h-12 items-center justify-center bg-[var(--red)] px-6 text-[16px] text-white transition-colors duration-200 hover:bg-[var(--ink)]", focus);
const display = "font-[family-name:var(--font-special)] font-normal tracking-[-0.03em]";
const wrap = "mx-auto max-w-[1480px] px-5 md:px-10";
const title = cn(display, "text-[clamp(2.3rem,6vw,6.2rem)] leading-[0.95]");

export function InesVargaPage() {
  return (
    <div data-site className="bg-[var(--paper)] font-[family-name:var(--font-sometype)] text-[var(--ink)] antialiased [color-scheme:light] [--ink:#17130f] [--paper:#ece8df] [--red:#c4200c] [--soft:#5d564c] selection:bg-[var(--red)] selection:text-white">
      <Nav />
      <main>
        <Film mount={mount} poster={`${ASSETS}/poster.webp`} screens={14} className="bg-[#0a0101] text-[var(--red)]">
          <Words />
        </Film>
        <Sheet />
        <Hire />
        <Write />
      </main>
      <Footer />
    </div>
  );
}

function Nav() {
  const solid = usePast("sheet");
  return (
    <header className={cn("fixed inset-x-0 top-0 z-50 transition-colors duration-300", solid ? "bg-[var(--paper)] text-[var(--ink)]" : "text-white in-data-[light=true]:text-[var(--ink)]")}>
      <div className="mx-auto flex h-[72px] max-w-[1560px] items-center justify-between px-5 md:px-10">
        <a href="#top" className={cn(display, "text-[20px] leading-none", focus)}>Ines Varga</a>
        <nav aria-label="Main" className="hidden items-center gap-9 text-[16px] md:flex">
          {LINKS.map((l) => <a key={l.href} href={l.href} className={cn("py-2 decoration-1 underline-offset-[6px] hover:underline", focus)}>{l.label}</a>)}
        </nav>
        <PhoneMenu links={LINKS} className="-mr-2" panelClassName={cn("bg-[var(--red)] text-white", display)} />
      </div>
    </header>
  );
}

const huge = cn(display, "text-[clamp(3.1rem,9.6vw,10.4rem)] leading-[0.92]");

/** Everything written over the film. The numbers are film time, from 0 to 1. */
function Words() {
  return (
    <div className="absolute inset-0 text-[#ff5a3c]">
      <div data-beat="-0.1,-0.01,0.05,0.085" className="absolute inset-0">
        <div data-shade aria-hidden className="absolute inset-0 bg-[linear-gradient(to_top,rgba(10,1,1,.85),transparent_55%)]" />
        <div className="absolute inset-x-5 bottom-9 flex flex-col gap-6 md:inset-x-10 md:bottom-11 md:flex-row md:items-end md:justify-between">
          <h1 id="top" data-lines className={cn(huge, "max-w-[6em]")}>Made in the&nbsp;dark</h1>
          <p data-rise className="max-w-[25em] text-[17px] leading-relaxed text-[#ffb3a1] md:pb-3 md:text-[18px]">I photograph people who work while everyone else sleeps, on film, and print every picture by hand.</p>
        </div>
      </div>

      {PRINTS.slice(0, TRAY).map((s, i) => {
        const a = START + STEP * i;
        return (
          <div key={s.id} data-beat={[a + 0.045, a + 0.075, a + STEP - 0.045, a + STEP - 0.02].map((n) => n.toFixed(4)).join(",")} className="absolute inset-x-5 bottom-9 flex flex-col gap-2 md:inset-x-10 md:bottom-11 md:flex-row md:items-end md:justify-between">
            <div data-shade aria-hidden className="absolute -inset-x-10 -bottom-11 -top-24 -z-10 bg-[linear-gradient(to_top,rgba(10,1,1,.9),transparent)]" />
            <h2 data-lines className={cn(display, "text-[clamp(2.2rem,5.4vw,5.6rem)] leading-[0.95]")}>{s.name}</h2>
            <p data-rise className="text-[17px] leading-relaxed text-[#ffb3a1] md:text-right">{s.place}<br />{s.hour} in the morning</p>
          </div>
        );
      })}

      <div data-beat={`${DOOR + 0.05},${DOOR + 0.075},${DOOR + 0.1},${DOOR + 0.125}`} className="absolute inset-0 grid place-items-center px-5 text-center text-[var(--ink)]">
        <h2 data-lines className={cn(huge, "max-w-[8em]")}>Then the door&nbsp;opens</h2>
      </div>

      <div data-beat="0.955,0.985" className="absolute inset-x-5 bottom-9 flex flex-col gap-6 text-[var(--ink)] md:inset-x-10 md:bottom-11 md:flex-row md:items-end md:justify-between">
        <h2 data-lines className={cn(display, "max-w-[9em] text-[clamp(2.3rem,5.6vw,5.8rem)] leading-[0.95]")}>Thirty rolls.<br />Six I kept.</h2>
        <a data-rise href="#sheet" className={cn(button, "h-14 self-start px-8 text-[17px] md:self-auto")}>See the whole roll</a>
      </div>
    </div>
  );
}

/** Red wax pencil circles, drawn a little differently each time. */
const RINGS = [
  "M14 30C10 14 44 4 78 7c26 2 24 22 18 32-8 14-46 20-68 15C10 50 8 34 22 22",
  "M20 12C40 2 88 4 94 24c5 18-20 32-46 32C22 56 4 44 8 28 11 14 34 6 60 6",
  "M88 14C66 0 20 4 9 24c-8 16 14 34 42 33 30-1 49-18 43-34C90 11 70 6 48 9",
];

function Sheet() {
  const [picked, setPicked] = useState<string[]>(["boat"]);
  const [open, setOpen] = useState<Print>(PRINTS[1]);
  const box = useRef<HTMLDialogElement>(null);
  const toggle = (id: string) => setPicked((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]));
  return (
    <section id="sheet" className="scroll-mt-14 py-20 md:py-28">
      <div className={cn(wrap, "flex flex-col gap-6 md:flex-row md:items-end md:justify-between")}>
        <h2 className={title}>The contact sheet</h2>
        <p className="max-w-[30em] text-[17px] leading-relaxed text-[var(--soft)]">This is how I choose. Take the red pencil, circle the ones you would keep, and send me your list.</p>
      </div>
      <div className={cn(wrap, "mt-12 md:mt-16")}>
        <div className="bg-[#0c0a09] p-3 text-[#e9c9a0] md:p-6">
          <ul className="grid gap-x-3 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
            {PRINTS.map((p, i) => {
              const on = picked.includes(p.id);
              return (
                <li key={p.id} className="min-w-0">
                  <div aria-hidden className="flex h-5 items-center gap-[7px] overflow-hidden px-1">{Array.from({ length: 34 }, (_, k) => <span key={k} className="h-3 w-[9px] shrink-0 rounded-[2px] bg-[#e4dfd4]/85" />)}</div>
                  <div className="group relative mt-1.5">
                    <button type="button" onClick={() => { setOpen(p); box.current?.showModal(); }} className={cn("block w-full", focus)}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={`${ASSETS}/${p.id}.webp`} alt={p.alt} loading="lazy" className="aspect-[3/2] w-full object-cover grayscale" />
                    </button>
                    <svg aria-hidden viewBox="0 0 104 62" className="pointer-events-none absolute -inset-[3%] h-[106%] w-[106%] overflow-visible">
                      <path d={RINGS[i % 3]} pathLength={1} fill="none" stroke="#f0290f" strokeWidth="1.7" strokeLinecap="round" className={cn("transition-[stroke-dashoffset,opacity] duration-500 ease-out [stroke-dasharray:1] motion-reduce:transition-none", on ? "opacity-90 [stroke-dashoffset:0]" : "opacity-0 [stroke-dashoffset:1]")} />
                    </svg>
                    <button type="button" aria-pressed={on} onClick={() => toggle(p.id)} className={cn("absolute bottom-2 right-2 h-11 bg-[#0c0a09] px-4 text-[15px] text-white transition-colors hover:bg-[var(--red)]", on && "bg-[var(--red)]", focus)}>{on ? "Kept" : "Keep"}<span className="sr-only"> {p.name}</span></button>
                  </div>
                  <p className="mt-1.5 flex justify-between px-1 text-[14px]"><span>{p.frame}</span><span>{p.name}</span><span>{p.hour}</span></p>
                </li>
              );
            })}
          </ul>
        </div>
        <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <p role="status" className="text-[17px]">{picked.length ? `You kept ${picked.length === PRINTS.length ? "all six" : picked.length}: ${PRINTS.filter((p) => picked.includes(p.id)).map((p) => p.frame).join(", ")}` : "Nothing circled yet"}</p>
          <a href="#write" className={button}>Ask about these prints</a>
        </div>
      </div>
      <dialog ref={box} aria-label={open.name} onClick={(e) => { if (e.target === e.currentTarget) box.current?.close(); }} className="m-auto max-h-none w-[min(96vw,1240px)] max-w-none bg-[var(--paper)] p-3 text-[var(--ink)] backdrop:bg-[#0a0101]/90 md:p-5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`${ASSETS}/${open.id}.webp`} alt={open.alt} className="max-h-[78svh] w-full object-contain grayscale" />
        <div className="mt-3 flex items-center justify-between gap-4">
          <p className="text-[16px]">{open.name}. {open.place}, {open.hour}</p>
          <button type="button" onClick={() => box.current?.close()} className={cn(button, "h-11")}>Close</button>
        </div>
      </dialog>
    </section>
  );
}

function Hire() {
  return (
    <section id="hire" className="scroll-mt-14 bg-[var(--red)] py-20 text-white md:py-28">
      <div className={cn(wrap, "grid gap-14 lg:grid-cols-[1fr_1.2fr] lg:gap-20")}>
        <div className="lg:sticky lg:top-28 lg:self-start">
          <h2 className={title}>I work best after&nbsp;midnight</h2>
          <p className="mt-7 max-w-[30em] text-[17px] leading-relaxed">Two cameras, a pocket of film and flat shoes. I do not pose people and I do not bring lights. If your work happens at night, I would like to see it.</p>
        </div>
        <ul>
          {WORK.map((w) => (
            <li key={w.name} className="grid gap-x-8 gap-y-3 border-t border-white/50 py-8 last:border-b sm:grid-cols-[1fr_auto]">
              <h3 className={cn(display, "text-[26px] leading-tight md:text-[34px]")}>{w.name}</h3>
              <p className="text-[18px] tabular-nums sm:pt-2">{w.price}</p>
              <p className="max-w-[34em] text-[17px] leading-relaxed sm:col-span-2">{w.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const field = "w-full border-b-2 border-[var(--ink)] bg-transparent px-0 py-3 text-[20px] outline-none transition-colors placeholder:text-[var(--soft)] focus-visible:border-[var(--red)] focus-visible:bg-white/60";

function Write() {
  const [sent, setSent] = useState(false);
  return (
    <section id="write" className="scroll-mt-14 py-20 md:py-28">
      <div className={cn(wrap, "grid gap-14 lg:grid-cols-[1fr_1.2fr] lg:gap-20")}>
        <h2 className={title}>Tell me who is awake</h2>
        <form onSubmit={(e) => { e.preventDefault(); setSent(true); }} onChange={() => setSent(false)} className="grid gap-9">
          <label className="grid gap-1 text-[16px]">Your name<input name="name" required autoComplete="name" className={field} /></label>
          <label className="grid gap-1 text-[16px]">Your email<input type="email" name="email" required autoComplete="email" className={field} /></label>
          <label className="grid gap-1 text-[16px]">What happens at night, and where?<textarea name="story" required rows={3} className={cn(field, "resize-y")} /></label>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <button type="submit" className={cn(button, "h-14 px-9 text-[17px]")}>Send it</button>
            <p role="status" className="text-[16px] text-[var(--soft)]">{sent ? "This is a preview, so nothing was sent. Connect the form to your own inbox." : "I answer in the afternoon."}</p>
          </div>
        </form>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="overflow-hidden bg-[#0a0101] pt-14 text-[#ff5a3c]">
      <div className={cn(wrap, "flex flex-col gap-8 text-[16px] md:flex-row md:justify-between")}>
        <p className="max-w-[32em] leading-relaxed">Ines Varga is a made-up photographer. Swap in your own name, pictures and prices.</p>
        <nav aria-label="Footer" className="flex flex-wrap content-start gap-x-8 gap-y-2">
          {LINKS.map((l) => <a key={l.href} href={l.href} className={cn("py-1.5 underline-offset-[6px] hover:underline", focus)}>{l.label}</a>)}
        </nav>
      </div>
      <p aria-hidden className={cn(display, "mt-10 select-none text-center text-[14.2vw] leading-[0.86]")}>Ines Varga</p>
    </footer>
  );
}
