"use client";

import { useState } from "react";
import { Film, type FilmContext } from "@/components/cinema/film";
import { PhoneMenu } from "@/components/cinema/menu";
import { usePast } from "@/components/cinema/use-past";
import { LENGTHS, LINKS, PRICES } from "@/lib/starter/data";
import { cn } from "@/lib/utils";

/** Outside the component, so the film starts only once. three.js loads after the words are on screen. */
const mount = (ctx: FilmContext) => import("./film").then((m) => m.mountStarter(ctx));

const focus = "outline-none focus-visible:ring-2 focus-visible:ring-current focus-visible:ring-offset-2 focus-visible:ring-offset-transparent";
const display = "font-[family-name:var(--font-display)] font-normal tracking-[-0.02em]";
/** The line height comes after the size: in Tailwind a text size resets it. */
const big = `${display} text-[clamp(3.1rem,8vw,8.4rem)] leading-[0.9]`;
const title = `${display} text-[clamp(2.6rem,5.4vw,5.2rem)] leading-[0.98]`;
const lead = "mt-5 max-w-[24em] text-pretty text-[18px] font-medium leading-relaxed md:text-[21px]";
const place = "absolute inset-x-5 bottom-9 md:inset-x-10 md:bottom-12";

export function StarterPage() {
  return (
    <div className="bg-[var(--blush)] font-[family-name:var(--font-text)] text-[var(--plum)] antialiased [--blush:#f8e5dc] [--plum:#35121a] [--soft:#7a4f50] [--wine:#5a1620] selection:bg-[var(--wine)] selection:text-white">
      <Nav />
      <main>
        <Film mount={mount} poster="/films/starter/poster.webp" screens={9} className="bg-[#1c0906] text-[#eec3b3]">
          <Words />
        </Film>
        <Prices />
        <Booking />
      </main>
      <footer className="bg-[var(--wine)] px-5 pb-10 text-[16px] text-[#fdeee7] md:px-10">Starter is a made-up salon.</footer>
    </div>
  );
}

function Nav() {
  const solid = usePast("prices");
  return (
    <header className={cn("fixed inset-x-0 top-0 z-50 flex h-[72px] items-center justify-between px-5 transition-colors duration-300 md:px-10", solid ? "bg-[var(--blush)]" : "text-[#fff1ea]")}>
      <a href="#top" className={cn(display, "text-[30px] leading-none", focus)}>Starter</a>
      <nav aria-label="Main" className="hidden items-center gap-9 text-[16px] font-semibold md:flex">
        {LINKS.map((l) => <a key={l.href} href={l.href} className={cn("py-3 underline-offset-[7px] hover:underline", focus)}>{l.label}</a>)}
      </nav>
      <PhoneMenu links={LINKS} action={{ href: "#book", label: "Book a chair" }} className="-mr-2" panelClassName={cn("bg-[var(--wine)] text-[#fdeee7]", display)} actionClassName="rounded-[14px] bg-[#fdeee7] font-[family-name:var(--font-text)] text-[17px] font-semibold text-[var(--wine)]" />
    </header>
  );
}

/** Soft shade behind the words, so they read over any colour of hair. It fades with them. */
const Shade = ({ right = false }) => (
  <div data-shade aria-hidden className={cn("absolute inset-0 max-md:bg-[linear-gradient(to_top,rgba(22,6,5,.92),rgba(22,6,5,.66)_30%,transparent_58%)]", right ? "md:bg-[radial-gradient(95%_100%_at_100%_100%,rgba(22,6,5,.86),rgba(22,6,5,.55)_42%,transparent_74%)]" : "md:bg-[radial-gradient(95%_100%_at_0%_100%,rgba(22,6,5,.86),rgba(22,6,5,.55)_42%,transparent_74%)]")} />
);

/** Everything written over the film. The numbers are film positions: in from, in to, out from, out to. */
function Words() {
  return (
    <div className="absolute inset-0 text-[#fff1ea]">
      <div data-beat="-0.1,-0.01,0.09,0.135" className="absolute inset-0">
        <Shade />
        <div className={place}>
          <h1 id="top" data-lines className={cn(big, "max-w-[6em]")}>For hair that moves</h1>
          <p data-rise className={lead}>Run your hand through it. Then scroll.</p>
        </div>
      </div>
      <div data-beat="0.28,0.325,0.4,0.44" className="absolute inset-0">
        <Shade right />
        <div className={cn(place, "md:flex md:flex-col md:items-end md:text-right")}>
          <h2 data-lines className={cn(big, "max-w-[6em]")}>Copper, if you dare</h2>
          <p data-rise className={lead}>Mixed at the chair and planned so it grows out well.</p>
        </div>
      </div>
      <div data-beat="0.57,0.615,0.69,0.735" className="absolute inset-0">
        <Shade />
        <div className={place}>
          <h2 data-lines className={cn(big, "max-w-[6em]")}>Every curl, one by one</h2>
          <p data-rise className={lead}>Cut dry, the way you wear it.</p>
        </div>
      </div>
      <div data-beat="0.87,0.93" className="absolute inset-0 grid place-content-center justify-items-center px-5 text-center">
        <h2 data-lines className={cn(big, "max-w-[6em]")}>Your chair is ready</h2>
        <div data-rise className="mt-9"><a href="#book" className={cn("inline-flex h-14 items-center rounded-[14px] bg-[#fff1ea] px-8 text-[17px] font-semibold text-[var(--plum)] transition-colors hover:bg-[#eec3b3]", focus)}>Book a chair</a></div>
      </div>
    </div>
  );
}

/** The one interactive piece that belongs to this business. */
function Prices() {
  const [length, setLength] = useState(1);
  return (
    <section id="prices" className="scroll-mt-16 px-5 py-24 md:px-10 md:py-36">
      <div className="mx-auto grid max-w-[1320px] gap-12 md:grid-cols-[1fr_1.35fr]">
        <div>
          <h2 className={cn(title, "max-w-[5em]")}>How long is it?</h2>
          <fieldset className="mt-9 flex gap-2">
            <legend className="sr-only">Hair length</legend>
            {LENGTHS.map((l, i) => (
              <label key={l} className="grid h-12 cursor-pointer place-items-center rounded-[12px] px-5 text-[16px] font-semibold transition-colors hover:bg-[#eec3b3] has-checked:bg-[var(--wine)] has-checked:text-[#fdeee7] has-focus-visible:ring-2 has-focus-visible:ring-[var(--wine)] has-focus-visible:ring-offset-2">
                <input type="radio" name="length" checked={i === length} onChange={() => setLength(i)} className="sr-only" />{l}
              </label>
            ))}
          </fieldset>
        </div>
        <ul>
          {PRICES.map((p) => (
            <li key={p.name} className="flex items-baseline justify-between gap-6 py-5">
              <div><h3 className={cn(display, "text-[28px] leading-tight md:text-[38px]")}>{p.name}</h3><p className="mt-1 text-[17px] text-[var(--soft)]">{p.time}</p></div>
              <p className={cn(display, "text-[34px] tabular-nums md:text-[46px]")}>€{p.from[length]}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Booking() {
  const [done, setDone] = useState(false);
  return (
    <section id="book" className="scroll-mt-16 bg-[var(--wine)] px-5 py-24 text-[#fdeee7] md:px-10 md:py-36">
      <div className="mx-auto grid max-w-[1320px] gap-12 md:grid-cols-2">
        <h2 className={cn(title, "max-w-[7em]")}>Tell us when, we keep the chair</h2>
        <form onSubmit={(e) => { e.preventDefault(); setDone(true); }} className="grid gap-5">
          <label className="grid gap-2 text-[17px] font-semibold">Phone number
            <input required type="tel" autoComplete="tel" className="h-14 rounded-[14px] bg-[#fdeee7] px-5 text-[18px] font-medium text-[var(--plum)] outline-none focus-visible:ring-2 focus-visible:ring-[#eec3b3] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--wine)]" />
          </label>
          <button className={cn("h-14 cursor-pointer rounded-[14px] bg-[#eec3b3] text-[17px] font-semibold text-[var(--plum)] transition-colors hover:bg-[#fff1ea]", focus)}>Call me back</button>
          <p role="status" className="min-h-14 text-[17px]">{done && "This is a demo, so nothing was sent. Connect the form to your own system."}</p>
        </form>
      </div>
    </section>
  );
}
