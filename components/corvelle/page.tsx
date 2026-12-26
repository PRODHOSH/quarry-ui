"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { Film } from "@/components/cinema/film";
import { PhoneMenu } from "@/components/cinema/menu";
import { usePast } from "@/components/cinema/use-past";
import { ASSETS } from "@/lib/corvelle/assets";
import { CABINS, LINKS, NORTH, ON_BOARD, SOUTH, type Cabin } from "@/lib/corvelle/data";
import type { FilmContext } from "@/components/cinema/film";

/** three.js loads only when the film starts, so the words and the first picture never wait for it. */
const mount = (ctx: FilmContext) => import("./film").then((m) => m.mountCorvelle(ctx));

const focus = "outline-none focus-visible:ring-2 focus-visible:ring-[var(--brass)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--night)]";
const brassButton = cn("inline-flex h-12 items-center justify-center rounded-[3px] bg-[var(--brass)] px-6 text-[15px] font-medium text-[#1a1206] transition-colors duration-200 hover:bg-[#dcb679]", focus);
const display = "font-[family-name:var(--font-bodoni)] font-normal tracking-[-0.015em]";

export function CorvellePage() {
  const [cabin, setCabin] = useState<Cabin>(CABINS[1]);
  return (
    <div className="bg-[var(--night)] font-[family-name:var(--font-jost)] text-[var(--cream)] antialiased [--brass:#c9a266] [--cream:#f3e9d7] [--line:rgba(243,233,215,.16)] [--mute:#b3aa9a] [--night:#090e12] [--ox:#6f2426] selection:bg-[var(--brass)] selection:text-black">
      <Nav />
      <main>
        <Film mount={mount} poster={`${ASSETS}/platform.webp`} screens={11} className="bg-[#04070d] text-[var(--brass)]">
          <Words />
        </Film>
        <Cabins cabin={cabin} onPick={setCabin} />
        <Timetable />
        <OnBoard />
        <Booking cabin={cabin} onPick={setCabin} />
      </main>
      <Footer />
    </div>
  );
}

function Nav() {
  const solid = usePast("cabins");
  return (
    <header className={cn("fixed inset-x-0 top-0 z-50 transition-colors duration-300", solid ? "bg-[var(--night)]/95" : "bg-transparent")}>
      <div className="mx-auto flex h-[72px] max-w-[1520px] items-center justify-between px-5 md:px-10">
        <a href="#top" className={cn(display, "text-[26px] leading-none", focus)}>Corvelle</a>
        <nav aria-label="Main" className="hidden items-center gap-9 text-[15px] md:flex">
          {LINKS.map((l) => <a key={l.href} href={l.href} className={cn("py-2 text-[var(--cream)]/85 transition-colors hover:text-[var(--brass)]", focus)}>{l.label}</a>)}
        </nav>
        <a href="#book" className={cn(brassButton, "hidden h-10 px-5 md:inline-flex")}>Book a cabin</a>
        <PhoneMenu links={LINKS} action={{ href: "#book", label: "Book a cabin" }} className="-mr-2" panelClassName={cn("bg-[var(--night)] text-[var(--cream)]", display)} actionClassName={cn(brassButton, "h-14 font-[family-name:var(--font-jost)]")} />
      </div>
    </header>
  );
}

const line = `${display} text-[clamp(2.6rem,6.1vw,6.4rem)] leading-[0.98] text-[var(--cream)]`;
const small = "text-[17px] leading-relaxed text-[var(--cream)]/85 md:text-[19px]";

/** Shade behind a line of text, on the side the text sits. */
const Shade = ({ side }: { side: "left" | "right" | "low" }) => (
  <div data-shade aria-hidden className={cn("pointer-events-none absolute inset-0", side === "left" && "bg-[radial-gradient(90%_85%_at_0%_100%,rgba(4,6,9,.92),rgba(4,6,9,.55)_45%,transparent_75%)]", side === "right" && "bg-[radial-gradient(90%_85%_at_100%_100%,rgba(4,6,9,.92),rgba(4,6,9,.6)_45%,transparent_75%)]", side === "low" && "bg-[radial-gradient(75%_60%_at_50%_100%,rgba(4,6,9,.94),rgba(4,6,9,.6)_50%,transparent_82%)]")} />
);

/** Everything written over the film. The numbers are film time, from 0 to 1. */
function Words() {
  return (
    <div className="absolute inset-0 text-[var(--cream)]">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-[46%] bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/55 to-transparent" />

      <div data-beat="-0.1,-0.01,0.055,0.1" className="absolute inset-x-5 bottom-28 flex flex-col gap-5 md:inset-x-10 md:bottom-32 md:flex-row md:items-end md:justify-between">
        <h1 id="top" className="contents">
          <span data-lines className={cn(line, "block md:max-w-[4.6em]")}>Board at&nbsp;nine.</span>
          <span data-lines className={cn(line, "block md:max-w-[5em] md:text-right")}>Wake by the&nbsp;sea.</span>
        </h1>
      </div>

      <div data-beat="0.205,0.25,0.315,0.35" className="absolute inset-0">
        <Shade side="left" />
        <div className="absolute inset-x-5 bottom-28 md:inset-x-10 md:bottom-32">
        <h2 data-lines className={cn(line, "max-w-[9.5em]")}>The lounge keeps its lamps on until two.</h2>
        <p data-rise className={cn(small, "mt-5 max-w-[26em]")}>Take the armchair by the window. Somebody will bring you something warm.</p>
        </div>
      </div>

      <div data-beat="0.455,0.50,0.575,0.61" className="absolute inset-0">
        <Shade side="right" />
        <div className="absolute inset-x-5 bottom-28 md:inset-x-10 md:bottom-32 md:flex md:flex-col md:items-end md:text-right">
        <h2 data-lines className={cn(line, "max-w-[9em]")}>Dinner, at eighty miles an hour.</h2>
        <p data-rise className={cn(small, "mt-5 max-w-[26em]")}>Three courses, white linen, and a mountain pass going by in the dark.</p>
        </div>
      </div>

      <div data-beat="0.86,0.92" className="absolute inset-0">
        <Shade side="low" />
        <div className="absolute inset-x-5 bottom-24 text-center md:bottom-28">
        <h2 data-lines className={cn(line, "mx-auto max-w-[12em]")}>And then, the Adriatic.</h2>
        <div data-rise className="mt-7"><a href="#cabins" className={brassButton}>Choose your cabin</a></div>
        </div>
      </div>

      <Journey />
    </div>
  );
}

/** The line at the foot of the film. It fills as the night goes by. */
function Journey() {
  return (
    <div className="absolute inset-x-5 bottom-7 flex items-end gap-6 md:inset-x-10 md:bottom-9 md:gap-10">
      <p className={cn(display, "w-[2.9em] shrink-0 text-[28px] leading-none tabular-nums text-[var(--cream)] md:text-[34px]")}>
        <span className="sr-only">Time on board </span><span data-clock>21:04</span>
      </p>
      <div data-rail className="relative mb-[5px] h-px flex-1 bg-[var(--cream)]/30 [--along:0]">
        <span className="absolute inset-0 origin-left bg-[var(--brass)]" style={{ transform: "scaleX(var(--along))" }} />
        {SOUTH.map((s, i) => (
          <span key={s.place} data-stop={s.minutes / 632} style={{ left: `${(s.minutes / 632) * 100}%` }} className={cn("group absolute top-1/2 -translate-y-1/2", i === SOUTH.length - 1 && "-translate-x-full")}>
            <span className="block size-[7px] rounded-full bg-[#8d867a] transition-colors duration-500 group-data-[passed=true]:bg-[var(--brass)]" />
            <span className={cn("absolute bottom-3.5 whitespace-nowrap text-[14px] text-[var(--cream)]/60 transition-colors duration-500 group-data-[passed=true]:text-[var(--cream)]", i === SOUTH.length - 1 ? "right-0" : "left-0", i > 0 && i < SOUTH.length - 1 && "hidden md:block")}>{s.place}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

const wrap = "mx-auto max-w-[1520px] px-5 md:px-10";
const title = cn(display, "text-[clamp(2.4rem,4.6vw,4.6rem)] leading-[1.02]");

function Cabins({ cabin, onPick }: { cabin: Cabin; onPick: (c: Cabin) => void }) {
  return (
    <section id="cabins" className="scroll-mt-16 py-24 md:py-36">
      <div className={wrap}>
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <h2 className={cn(title, "max-w-[8em]")}>Three ways to sleep</h2>
          <p className="max-w-[24em] text-[17px] leading-relaxed text-[var(--mute)]">Every cabin has a real window, a door that locks, and a steward within a bell&rsquo;s reach.</p>
        </div>
        <ul className="mt-12 grid gap-10 md:mt-16 md:grid-cols-3 md:gap-6">
          {CABINS.map((c) => (
            <li key={c.id} className="group">
              <div className="relative aspect-[4/5] overflow-hidden rounded-[3px] md:aspect-[3/5]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={c.image} alt={c.alt} loading="lazy" className="size-full object-cover transition-transform duration-[1200ms] ease-[cubic-bezier(.2,.7,.2,1)] group-hover:scale-[1.045]" />
              </div>
              <div className="mt-5 flex items-baseline justify-between gap-4">
                <h3 className={cn(display, "text-[30px] leading-tight")}>{c.name}</h3>
                <p className="text-[18px] tabular-nums">€{c.price}</p>
              </div>
              <p className="mt-2 max-w-[24em] text-[16px] leading-relaxed text-[var(--mute)]">{c.note}</p>
              <a href="#book" onClick={() => onPick(c)} className={cn("mt-4 inline-flex min-h-11 items-center text-[16px] text-[var(--brass)] underline decoration-[var(--brass)]/40 underline-offset-[6px] transition-colors hover:decoration-[var(--brass)]", focus)}>
                {cabin.id === c.id ? "Selected, go to booking" : `Book ${c.name.replace("The", "the")}`}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Timetable() {
  const [south, setSouth] = useState(true);
  const rows = south ? SOUTH : NORTH;
  return (
    <section id="timetable" className="scroll-mt-16 bg-[var(--cream)] py-24 text-[#1c1710] md:py-36">
      <div className={wrap}>
        <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <h2 className={cn(title, "max-w-[9em]")}>One train a night, each way</h2>
          <div role="group" aria-label="Direction" className="inline-flex self-start rounded-[3px] border border-[#1c1710]/25 p-1 text-[15px]">
            {[["To Trieste", true], ["To Zürich", false]].map(([label, value]) => (
              <button key={String(label)} type="button" aria-pressed={south === value} onClick={() => setSouth(value as boolean)} className={cn("h-11 rounded-[2px] px-5 outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-[#1c1710]", south === value ? "bg-[#1c1710] text-[var(--cream)]" : "hover:bg-[#1c1710]/8")}>{label}</button>
            ))}
          </div>
        </div>
        <table className="mt-12 w-full border-collapse text-left md:mt-16">
          <caption className="sr-only">{south ? "Zürich to Trieste" : "Trieste to Zürich"}, every night</caption>
          <thead className="sr-only"><tr><th scope="col">Time</th><th scope="col">Station</th><th scope="col">Note</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.place} className="border-t border-[#1c1710]/20 last:border-b">
                <td className={cn(display, "w-[3.4em] py-4 align-baseline text-[clamp(1.5rem,3.6vw,3.4rem)] leading-none tabular-nums md:py-6")}>{r.time}</td>
                <th scope="row" className={cn(display, "py-4 align-baseline text-[clamp(1.5rem,3.6vw,3.4rem)] leading-none md:py-6")}>{r.place}<span className="mt-2 block font-[family-name:var(--font-jost)] text-[15px] tracking-normal text-[#5f5546] md:hidden">{r.note}</span></th>
                <td className="hidden py-6 text-right align-baseline text-[17px] text-[#5f5546] md:table-cell">{r.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function OnBoard() {
  return (
    <section id="on-board" className="scroll-mt-16 py-24 md:py-36">
      <div className={cn(wrap, "grid gap-12 md:grid-cols-[1fr_1.35fr] md:gap-20")}>
        <h2 className={cn(title, "max-w-[7em]")}>Before you board</h2>
        <dl className="grid gap-x-12 gap-y-10 sm:grid-cols-2">
          {ON_BOARD.map((x) => (
            <div key={x.title} className="border-t border-[var(--line)] pt-5">
              <dt className={cn(display, "text-[28px] leading-tight text-[var(--brass)]")}>{x.title}</dt>
              <dd className="mt-2.5 text-[17px] leading-relaxed text-[var(--mute)]">{x.text}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

const field = "h-14 w-full rounded-[3px] border border-[var(--cream)]/25 bg-black/25 px-4 text-[17px] text-[var(--cream)] outline-none transition-colors [color-scheme:dark] hover:border-[var(--cream)]/45 focus-visible:border-[var(--brass)] focus-visible:ring-1 focus-visible:ring-[var(--brass)]";

function Booking({ cabin, onPick }: { cabin: Cabin; onPick: (c: Cabin) => void }) {
  const [people, setPeople] = useState(1);
  const [sent, setSent] = useState(false);
  const guests = Math.min(people, cabin.sleeps);
  return (
    <section id="book" className="scroll-mt-16 bg-[var(--ox)] py-24 md:py-32">
      <div className={cn(wrap, "grid gap-12 md:grid-cols-[1fr_1.35fr] md:gap-20")}>
        <div>
          <h2 className={cn(title, "max-w-[7em]")}>Keep a berth for me</h2>
          <p className="mt-6 max-w-[24em] text-[17px] leading-relaxed text-[var(--cream)]/85">Fares are per cabin and include dinner and breakfast. Change the date for free until noon on the day.</p>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); setSent(true); }} onChange={() => setSent(false)} className="grid gap-5 sm:grid-cols-2">
          <label className="grid gap-2 text-[15px]">Night of departure<input type="date" name="date" required className={field} /></label>
          <label className="grid gap-2 text-[15px]">Direction
            <select name="direction" className={field}><option>Zürich to Trieste</option><option>Trieste to Zürich</option></select>
          </label>
          <label className="grid gap-2 text-[15px]">Cabin
            <select name="cabin" value={cabin.id} onChange={(e) => onPick(CABINS.find((c) => c.id === e.target.value) ?? CABINS[0])} className={field}>
              {CABINS.map((c) => <option key={c.id} value={c.id}>{c.name}, €{c.price}</option>)}
            </select>
          </label>
          <label className="grid gap-2 text-[15px]">Travellers
            <select name="people" value={guests} onChange={(e) => setPeople(Number(e.target.value))} className={field}>
              {Array.from({ length: cabin.sleeps }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
            </select>
          </label>
          <label className="grid gap-2 text-[15px] sm:col-span-2">Email<input type="email" name="email" required autoComplete="email" placeholder="you@example.com" className={cn(field, "placeholder:text-[var(--cream)]/45")} /></label>
          <div className="flex flex-col gap-5 pt-3 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between">
            <p className={cn(display, "text-[40px] leading-none tabular-nums")}>€{cabin.price}<span className="ml-3 font-[family-name:var(--font-jost)] text-[16px] tracking-normal text-[var(--cream)]/80">for {guests === 1 ? "one" : "two"}, one way</span></p>
            <button type="submit" className={cn(brassButton, "h-14 px-8 text-[17px]")}>Request this cabin</button>
          </div>
          <p role="status" className="min-h-6 text-[15px] text-[var(--cream)]/85 sm:col-span-2">{sent ? "This is a preview, so nothing was sent. Connect the form to your booking system to take real requests." : ""}</p>
        </form>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="overflow-hidden pt-16">
      <div className={cn(wrap, "flex flex-col gap-8 text-[16px] text-[var(--mute)] md:flex-row md:justify-between")}>
        <p className="max-w-[22em] leading-relaxed">Corvelle is a made-up railway. Swap the names, times and fares for your own.</p>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-8 gap-y-2">
          {[...LINKS, { href: "#book", label: "Book" }].map((l) => <a key={l.href} href={l.href} className={cn("py-1.5 transition-colors hover:text-[var(--cream)]", focus)}>{l.label}</a>)}
        </nav>
      </div>
      <p aria-hidden className={cn(display, "mt-6 select-none pb-[0.06em] text-center text-[23.5vw] leading-[1.02] tracking-[-0.04em] text-[var(--cream)]/[0.09]")}>Corvelle</p>
    </footer>
  );
}
