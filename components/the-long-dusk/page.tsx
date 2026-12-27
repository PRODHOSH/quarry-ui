"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { Film, type FilmContext } from "@/components/cinema/film";
import { PhoneMenu } from "@/components/cinema/menu";
import { usePast } from "@/components/cinema/use-past";
import { ASSETS } from "@/lib/the-long-dusk/assets";
import { DAY, LINKS, ROOMS } from "@/lib/the-long-dusk/data";

/** three.js loads only when the film starts, so the words and the first picture never wait for it. */
const mount = (ctx: FilmContext) => import("./film").then((m) => m.mountLongDusk(ctx));

const focus = "outline-none focus-visible:ring-2 focus-visible:ring-current focus-visible:ring-offset-4 focus-visible:ring-offset-transparent";
const button = cn("inline-flex h-12 items-center justify-center bg-[var(--lamp)] px-7 text-[17px] font-semibold text-[var(--plum)] transition-colors duration-200 hover:bg-[#ffd494]", focus);
const display = "font-[family-name:var(--font-aref)] font-normal";
const wrap = "mx-auto max-w-[1440px] px-5 md:px-10";
const title = cn(display, "text-[clamp(2.7rem,6.2vw,6.4rem)] leading-[1.02]");

export function TheLongDuskPage() {
  return (
    <div data-site className="bg-[var(--stone)] font-[family-name:var(--font-figtree)] text-[var(--plum)] antialiased [color-scheme:light] [--green:#1d4637] [--lamp:#f6bd6b] [--plum:#2e1a2b] [--soft:#69545f] [--stone:#f3e9dc] selection:bg-[var(--lamp)] selection:text-[var(--plum)]">
      <Nav />
      <main>
        <Film mount={mount} poster={`${ASSETS}/poster.webp`} posterClassName="object-[38%_50%] md:object-center" screens={12} className="bg-[#2e1a2b] text-[var(--lamp)]">
          <Words />
        </Film>
        <Day />
        <Rooms />
        <Quiet />
        <Stay />
      </main>
      <Footer />
    </div>
  );
}

function Nav() {
  const solid = usePast("day");
  return (
    <header className={cn("fixed inset-x-0 top-0 z-50 transition-colors duration-300", solid ? "bg-[var(--stone)] text-[var(--plum)]" : "text-[#fff3e2]")}>
      <div className="mx-auto flex h-[80px] max-w-[1520px] items-center justify-between px-5 md:px-10">
        <a href="#top" className={cn(display, "text-[27px] leading-none", focus)}>The Long Dusk</a>
        <nav aria-label="Main" className="hidden items-center gap-9 text-[17px] font-medium md:flex">
          {LINKS.map((l) => <a key={l.href} href={l.href} className={cn("py-2 underline-offset-[7px] hover:underline", focus)}>{l.label}</a>)}
        </nav>
        <a href="#stay" className={cn(button, "hidden h-11 md:inline-flex")}>Check dates</a>
        <PhoneMenu links={LINKS} action={{ href: "#stay", label: "Check dates" }} className="-mr-2" panelClassName={cn("bg-[var(--green)] text-[#fff3e2]", display)} actionClassName="flex h-14 items-center justify-center bg-[var(--lamp)] font-[family-name:var(--font-figtree)] text-[18px] font-semibold text-[var(--plum)]" />
      </div>
    </header>
  );
}

const big = cn(display, "text-[clamp(2.9rem,6vw,6.4rem)] leading-[1]");
const note = "mt-6 max-w-[23em] text-[18px] font-medium leading-relaxed md:text-[20px]";

/** Everything written over the film. The numbers are film time, from 0 to 1. */
function Words() {
  const shade = <div data-shade aria-hidden className="absolute -inset-x-5 -bottom-24 -top-32 -z-10 bg-[linear-gradient(0deg,rgb(28_14_26/0.72),rgb(28_14_26/0.4)_55%,transparent)] md:-inset-x-10 md:-bottom-12" />;
  const at = "isolate absolute inset-x-5 bottom-24 md:inset-x-10 md:bottom-12";
  return (
    <div className="absolute inset-0 text-[#fff3e2]">
      <div aria-hidden className="absolute inset-x-0 top-0 h-36 bg-[linear-gradient(rgb(28_14_26/0.55),transparent)]" />
      <div data-beat="-0.1,-0.01,0.09,0.14" className={at}>
        {shade}
        <h1 id="top" data-lines className={cn(big, "max-w-[8em]")}>Stay until the lamps come&nbsp;on</h1>
        <p data-rise className={note}>Nine rooms in an old lime-washed house, with its feet in the sea.</p>
      </div>
      <div data-beat="0.24,0.28,0.35,0.39" className={at}>
        {shade}
        <h2 data-lines className={cn(big, "max-w-[8em]")}>At noon we close the&nbsp;shutters</h2>
        <p data-rise className={note}>Swim, sleep, or read the same page three times.</p>
      </div>
      <div data-beat="0.5,0.54,0.6,0.64" className={at}>
        {shade}
        <h2 data-lines className={cn(big, "max-w-[8em]")}>Then comes the good&nbsp;part</h2>
        <p data-rise className={note}>The walls turn pink. Someone lights the first lamp.</p>
      </div>
      <div data-beat="0.9,0.94" className={cn(at, "flex flex-col items-start")}>
        {shade}
        <h2 data-lines className={cn(big, "max-w-[7em]")}>Come in, it is&nbsp;open</h2>
        <a data-rise href="#rooms" className={cn(button, "mt-7 h-14 px-9 text-[18px]")}>See the rooms</a>
      </div>
    </div>
  );
}

/** Slide through a day. The four pictures share one frame, so only the light moves. */
function Day() {
  const [i, setI] = useState(4);
  const now = DAY[i];
  return (
    <section id="day" className="scroll-mt-16 py-20 md:py-28">
      <div className={wrap}>
        <h2 className={cn(title, "max-w-[9em]")}>A day here has no&nbsp;plan</h2>
        <div className="mt-12 grid gap-8 md:mt-16 lg:grid-cols-[1.9fr_1fr] lg:items-end lg:gap-14">
          <div className="relative aspect-[4/3] overflow-hidden md:aspect-[16/9]">
            {["dawn", "noon", "dusk", "night"].map((n) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={n} src={`${ASSETS}/${n}.webp`} alt={n === now.picture ? `The hotel seen from the water, ${now.name.toLowerCase()}` : ""} aria-hidden={n !== now.picture} loading="lazy" className={cn("absolute inset-0 size-full object-cover transition-opacity duration-1000 motion-reduce:transition-none", n === now.picture ? "opacity-100" : "opacity-0")} />
            ))}
          </div>
          <div aria-live="polite" className="min-h-[13rem]">
            <p className={cn(display, "text-[clamp(3.4rem,6vw,6rem)] leading-none tabular-nums")}>{String(now.at).padStart(2, "0")}:00</p>
            <p className="mt-5 text-[22px] font-semibold">{now.name}</p>
            <p className="mt-2 max-w-[24em] text-[18px] leading-relaxed text-[var(--soft)]">{now.text}</p>
          </div>
        </div>
        <div className="mt-8 grid grid-cols-3 gap-px bg-[var(--plum)]/25 md:grid-cols-6" role="group" aria-label="Hour of the day">
          {DAY.map((d, n) => <button key={d.at} type="button" aria-pressed={n === i} onClick={() => setI(n)} className={cn("h-16 bg-[var(--stone)] text-[18px] font-medium tabular-nums transition-colors hover:bg-[#e8d9c6]", n === i && "bg-[var(--plum)] text-[#fff3e2] hover:bg-[var(--plum)]", focus, "focus-visible:z-10 focus-visible:ring-[var(--green)] focus-visible:ring-offset-0")}>{String(d.at).padStart(2, "0")}:00</button>)}
        </div>
      </div>
    </section>
  );
}

function Rooms() {
  return (
    <section id="rooms" className="scroll-mt-16 bg-[var(--green)] py-20 text-[#fbeedd] md:py-28">
      <div className={cn(wrap, "grid gap-12 lg:grid-cols-[1fr_1.25fr] lg:gap-20")}>
        <div className="lg:sticky lg:top-28 lg:self-start">
          <h2 className={title}>Nine rooms, four&nbsp;kinds</h2>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${ASSETS}/pool.webp`} alt="A green sea pool between pale rocks below the hotel, with a striped towel" loading="lazy" className="mt-10 aspect-[4/5] w-full max-w-[460px] object-cover" />
        </div>
        <ul className="border-t border-[#fbeedd]/35">
          {ROOMS.map((r) => (
            <li key={r.id} className="grid gap-x-8 gap-y-4 border-b border-[#fbeedd]/35 py-8 sm:grid-cols-[1fr_auto]">
              <div>
                <h3 className={cn(display, "text-[clamp(2rem,3.4vw,3.2rem)] leading-tight")}>{r.name}</h3>
                <p className="mt-2 text-[18px]">{r.sleeps}, {r.size}</p>
                <p className="mt-3 max-w-[26em] text-[18px] leading-relaxed text-[#d8d9c4]">{r.note}</p>
              </div>
              <div className="flex items-end justify-between gap-6 sm:flex-col sm:justify-between sm:text-right">
                <p><span className="text-[30px] font-semibold tabular-nums">€{r.price}</span><span className="block text-[16px] text-[#d8d9c4]">a night, breakfast in</span></p>
                {r.left ? <a href="#stay" className={cn(button, "h-11 px-5")}>{r.left === 1 ? "Last one in June" : `${r.left} left in June`}</a> : <p className="text-[17px]">Full until October</p>}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Quiet() {
  return (
    <section className="relative">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`${ASSETS}/table.webp`} alt="A wooden breakfast table by the sea with figs, honey, bread and a coffee pot" loading="lazy" className="h-[70svh] min-h-[440px] w-full object-cover md:h-[92svh]" />
      <div className="bg-[var(--plum)] px-5 py-10 text-[#fbeedd] md:absolute md:bottom-10 md:right-10 md:max-w-[430px] md:p-9">
        <h2 className={cn(display, "text-[clamp(2rem,3vw,2.9rem)] leading-tight")}>What we leave out</h2>
        <p className="mt-4 text-[18px] leading-relaxed">No screens in the rooms, no music at breakfast, no list of activities. There is a boat, a ladder and a shelf of books with sand in them.</p>
      </div>
    </section>
  );
}

const field = "h-14 w-full border border-[#8d7683] bg-white px-4 text-[18px] text-[var(--plum)] outline-none transition-colors hover:border-[var(--plum)] focus-visible:border-[var(--green)] focus-visible:ring-2 focus-visible:ring-[var(--green)]";

function Stay() {
  const [nights, setNights] = useState(3);
  const [room, setRoom] = useState("arch");
  const [sent, setSent] = useState(false);
  const r = ROOMS.find((x) => x.id === room)!;
  return (
    <section id="stay" className="scroll-mt-16 py-20 md:py-28">
      <form onSubmit={(e) => { e.preventDefault(); setSent(true); }} onChange={() => setSent(false)} className={cn(wrap, "grid gap-12 lg:grid-cols-2 lg:gap-24")}>
        <div>
          <h2 className={title}>How long can you&nbsp;stay?</h2>
          <div className="mt-10 flex items-end gap-6">
            <button type="button" aria-label="One night less" disabled={nights < 2} onClick={() => setNights(nights - 1)} className={cn("grid size-14 place-items-center border border-[var(--plum)] text-[26px] transition-colors hover:bg-[#e8d9c6] disabled:opacity-35", focus)}>−</button>
            <p aria-live="polite" className={cn(display, "min-w-[1.6em] text-center text-[clamp(5rem,10vw,9rem)] leading-[0.8] tabular-nums")}>{nights}</p>
            <button type="button" aria-label="One night more" disabled={nights > 13} onClick={() => setNights(nights + 1)} className={cn("grid size-14 place-items-center border border-[var(--plum)] text-[26px] transition-colors hover:bg-[#e8d9c6] disabled:opacity-35", focus)}>+</button>
          </div>
          <p className="mt-7 text-[18px] leading-relaxed text-[var(--soft)]">{nights === 1 ? "One night, so one dusk. Most people wish they had taken two." : `${nights} nights, so ${nights} dusks. From five nights the last one is on us.`}</p>
        </div>
        <div className="grid content-start gap-5 text-[17px] font-semibold sm:grid-cols-2">
          <label className="grid gap-2">Arriving<input type="date" name="from" required className={field} /></label>
          <label className="grid gap-2">Room<select name="room" value={room} onChange={(e) => setRoom(e.target.value)} className={field}>{ROOMS.filter((x) => x.left).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
          <label className="grid gap-2 sm:col-span-2">Email<input type="email" name="email" required autoComplete="email" className={field} /></label>
          <p className="flex items-baseline justify-between border-t border-[var(--plum)]/30 pt-5 sm:col-span-2"><span className="font-medium">In total</span><span className="text-[30px] tabular-nums">€{((nights >= 5 ? nights - 1 : nights) * r.price).toLocaleString("en")}</span></p>
          <button type="submit" className={cn(button, "h-14 bg-[var(--green)] text-[18px] text-[#fff3e2] hover:bg-[#143427] sm:col-span-2")}>Ask for these dates</button>
          <p role="status" className="min-h-6 font-medium text-[var(--soft)] sm:col-span-2">{sent ? "This is a preview, so nothing was sent. Connect the form to your own booking system." : ""}</p>
        </div>
      </form>
    </section>
  );
}

function Footer() {
  return (
    <footer className="overflow-hidden bg-[var(--plum)] pt-14 text-[#fbeedd]">
      <div className={cn(wrap, "flex flex-col gap-8 text-[17px] md:flex-row md:justify-between")}>
        <p className="max-w-[28em] leading-relaxed">The Long Dusk is a made-up hotel. Swap in your own rooms, prices and four pictures of the same view.</p>
        <nav aria-label="Footer" className="flex flex-wrap content-start gap-x-8 gap-y-2 font-medium">
          {LINKS.map((l) => <a key={l.href} href={l.href} className={cn("py-1.5 underline-offset-[7px] hover:underline", focus)}>{l.label}</a>)}
        </nav>
      </div>
      <p aria-hidden className={cn(display, "mt-8 select-none whitespace-nowrap text-center text-[14.7vw] leading-[1.05] text-[var(--lamp)]")}>The Long Dusk</p>
    </footer>
  );
}
