"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { Film, type FilmContext } from "@/components/cinema/film";
import { PhoneMenu } from "@/components/cinema/menu";
import { usePast } from "@/components/cinema/use-past";
import { ASSETS } from "@/lib/halfpast/assets";
import { clock, EXTRAS, LINKS } from "@/lib/halfpast/data";

/** three.js loads only when the film starts, so the words and the first picture never wait for it. */
const mount = (ctx: FilmContext) => import("./film").then((m) => m.mountHalfpast(ctx));

const focus = "outline-none focus-visible:ring-3 focus-visible:ring-current focus-visible:ring-offset-4 focus-visible:ring-offset-transparent";
const button = cn("inline-flex h-12 items-center justify-center rounded-lg bg-[var(--gold)] px-6 text-[17px] font-bold text-[var(--night)] transition-colors duration-200 hover:bg-[#ffc65f]", focus);
const display = "font-[family-name:var(--font-fascinate)] font-normal";
const wrap = "mx-auto max-w-[1480px] px-5 md:px-10";
const title = cn(display, "text-[clamp(1.9rem,10vw,2.7rem)] leading-[0.98] md:text-[clamp(2.7rem,6vw,6.4rem)] md:leading-[0.98]");

export function HalfpastPage() {
  return (
    <div data-site className="bg-[var(--night)] font-[family-name:var(--font-rethink)] text-[#ffeedd] antialiased [color-scheme:dark] [--gold:#ffb02e] [--night:#26091f] [--plum:#4a1136] [--rose:#ff7fa2] selection:bg-[var(--gold)] selection:text-[var(--night)]">
      <Nav />
      <main>
        <Film mount={mount} poster={`${ASSETS}/poster.webp`} posterClassName="object-[58%_50%]" screens={14} className="bg-[#3c3a1c] text-[var(--gold)]">
          <Words />
        </Film>
        <Nights />
        <Plan />
        <Ask />
      </main>
      <Footer />
    </div>
  );
}

function Nav() {
  const solid = usePast("nights");
  return (
    <header className={cn("fixed inset-x-0 top-0 z-50 text-[#fff4e6] transition-colors duration-300", solid && "bg-[var(--night)]")}>
      <div className="mx-auto flex h-[80px] max-w-[1560px] items-center justify-between px-5 md:px-10">
        <a href="#top" className={cn(display, "text-[30px] leading-none", focus)}>Halfpast</a>
        <nav aria-label="Main" className="hidden items-center gap-9 text-[17px] font-semibold md:flex">
          {LINKS.slice(0, 2).map((l) => <a key={l.href} href={l.href} className={cn("py-2 decoration-2 underline-offset-[7px] hover:underline", focus)}>{l.label}</a>)}
        </nav>
        <a href="#ask" className={cn(button, "hidden h-11 md:inline-flex")}>Save a date</a>
        <PhoneMenu links={LINKS} action={{ href: "#ask", label: "Save a date" }} className="-mr-2" panelClassName={cn("bg-[var(--plum)] text-[#fff4e6]", display)} actionClassName="flex h-14 items-center justify-center rounded-lg bg-[var(--gold)] font-[family-name:var(--font-rethink)] text-[18px] font-bold text-[var(--night)]" />
      </div>
    </header>
  );
}

const big = cn(display, "text-[clamp(3.3rem,8.2vw,8.8rem)] leading-[0.92]");
const mid = cn(display, "text-[clamp(2.9rem,6.4vw,6.8rem)] leading-[0.95]");
const note = "mt-5 max-w-[21em] text-[18px] font-medium leading-relaxed md:text-[21px]";

/** Everything written over the film. The numbers are film time, from 0 to 1. */
function Words() {
  const at = "isolate absolute inset-x-5 bottom-24 md:inset-x-10 md:bottom-12";
  const shade = <div data-shade aria-hidden className="absolute -inset-x-5 -bottom-24 -top-28 -z-10 bg-[linear-gradient(0deg,rgb(30_8_22/0.66),rgb(30_8_22/0.26)_55%,transparent)] md:-inset-x-10 md:-bottom-12" />;
  return (
    <div className="absolute inset-0 text-[#fff4e6]">
      <div aria-hidden className="absolute inset-x-0 top-0 h-40 bg-[linear-gradient(rgb(30_8_22/0.62),transparent)]" />
      <p aria-hidden className={cn(display, "absolute right-5 top-[88px] text-[clamp(2.2rem,4.6vw,4.8rem)] leading-none tabular-nums md:right-10 md:top-24")}><span data-clock>17:10</span></p>
      <div data-beat="-0.1,-0.01,0.08,0.115" className={at}>
        {shade}
        <h1 id="top" data-lines className={cn(big, "max-w-[7em]")}>Doors at half past&nbsp;six</h1>
        <p data-rise className={note}>It is ten past five, and this is still a field. Give us an hour and twenty minutes.</p>
      </div>
      <div data-beat="0.2,0.235,0.31,0.345" className={at}>
        {shade}
        <h2 data-lines className={mid}>First, a roof</h2>
      </div>
      <div data-beat="0.47,0.5,0.565,0.595" className={at}>
        {shade}
        <h2 data-lines className={cn(mid, "max-w-[7em]")}>Then a chair for every&nbsp;uncle</h2>
      </div>
      <div data-beat="0.66,0.69,0.755,0.79" className={at}>
        {shade}
        <h2 data-lines className={cn(mid, "max-w-[7em]")}>Somebody finds the&nbsp;switch</h2>
      </div>
      <div data-beat="0.9,0.935" className={at}>
        {shade}
        <h2 data-lines className={cn(mid, "max-w-[8em]")}>Good luck getting them&nbsp;home</h2>
        <a data-rise href="#plan" className={cn(button, "mt-7 h-14 text-[18px]")}>Plan your night</a>
      </div>
    </div>
  );
}

function Nights() {
  return (
    <section id="nights" className="scroll-mt-16 py-20 md:py-28">
      <div className={cn(wrap, "grid gap-x-6 gap-y-14 md:grid-cols-12")}>
        <h2 className={cn(title, "md:col-span-10")}>Weddings, birthdays, and one very loud&nbsp;retirement</h2>
        <figure className="md:col-span-7">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${ASSETS}/lawn.webp`} alt="A long dinner table with marigolds and candles under string lights at dusk" loading="lazy" className="w-full rounded-lg" />
          <figcaption className="mt-5"><span className={cn(display, "block text-[clamp(1.9rem,3vw,3rem)] leading-tight")}>Asha and Tom</span><span className="text-[18px] text-[#e9c9c4]">120 people, one table, two dogs. Rain until five, none after.</span></figcaption>
        </figure>
        <figure className="md:col-span-5 md:mt-52">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${ASSETS}/stage.webp`} alt="A crowd dancing in an old brick hall with gold and pink stage lights" loading="lazy" className="aspect-[5/4] w-full rounded-lg object-cover" />
          <figcaption className="mt-5"><span className={cn(display, "block text-[clamp(1.9rem,3vw,3rem)] leading-tight")}>Doris stops working</span><span className="text-[18px] text-[#e9c9c4]">64 years old, 300 guests, three encores.</span></figcaption>
        </figure>
      </div>
    </section>
  );
}

const START = 14, END = 24.5, share = (h: number) => `${((h - START) / (END - START)) * 100}%`;

/** Pick what the night needs and watch the running order, the crew and the price change. */
function Plan() {
  const [guests, setGuests] = useState(90);
  const [on, setOn] = useState<Record<string, boolean>>({ roof: true, dinner: true, lights: true });
  const picked = EXTRAS.filter((x) => on[x.id]), price = Math.round(picked.reduce((s, x) => s + x.fixed + x.each * guests, 900) / 50) * 50;
  const needs = [["Chairs", guests + Math.ceil(guests / 20)], ["People from us", 3 + Math.ceil(guests / 28) + (on.dinner ? Math.ceil(guests / 22) : 0)], ["Toilets", Math.max(2, Math.ceil(guests / 45))], ["Litres of ice", Math.ceil(guests * 0.9)]] as const;
  return (
    <section id="plan" className="scroll-mt-16 bg-[var(--gold)] py-20 text-[var(--night)] [color-scheme:light] md:py-28">
      <div className={wrap}>
        <h2 className={title}>Build your night</h2>
        <div className="mt-10 grid gap-x-16 gap-y-10 lg:grid-cols-[4fr_7fr]">
          <div>
            <label className="block text-[18px] font-bold"><span className="flex items-baseline justify-between"><span>Guests</span><span className={cn(display, "text-[44px] leading-none tabular-nums")}>{guests}</span></span>
              <input type="range" min={20} max={400} step={5} value={guests} onChange={(e) => setGuests(+e.target.value)} className="mt-2 h-11 w-full accent-[var(--night)]" />
            </label>
            <fieldset className="mt-5"><legend className="text-[18px] font-bold">Bring</legend>
              {EXTRAS.map((x) => <label key={x.id} className="flex min-h-13 cursor-pointer items-center gap-4 border-b-2 border-[var(--night)]/25 text-[18px] font-semibold"><input type="checkbox" checked={!!on[x.id]} onChange={(e) => setOn((o) => ({ ...o, [x.id]: e.target.checked }))} className="size-5 accent-[var(--night)]" />{x.name}</label>)}
            </fieldset>
          </div>
          <div>
            <div className="relative rounded-lg bg-[var(--night)] p-4 text-[#fff4e6] md:p-7">
              <div className="flex justify-between text-[16px] tabular-nums" aria-hidden>{[14, 16, 18, 20, 22, 24].map((h) => <span key={h}>{h}:00</span>)}</div>
              <ul className="mt-3 grid gap-2">
                {EXTRAS.map((x) => (
                  <li key={x.id} className={cn("relative h-12 rounded-md bg-white/6 transition-opacity duration-300", !on[x.id] && "opacity-35")}>
                    <span className="absolute inset-y-0 min-w-3 origin-left rounded-md transition-transform duration-500 ease-[cubic-bezier(.2,.8,.2,1)] motion-reduce:transition-none" style={{ left: share(x.from), width: `${((x.to - x.from) / (END - START)) * 100}%`, background: x.color, transform: `scaleX(${on[x.id] ? 1 : 0})` }} />
                    <span className="sr-only">{x.name}: {on[x.id] ? `${clock(x.from)} to ${clock(x.to)}` : "not booked"}</span>
                  </li>
                ))}
              </ul>
              <span aria-hidden className="pointer-events-none absolute bottom-4 top-12 w-0.5 bg-[#fff4e6] md:bottom-7 md:top-16" style={{ left: `calc(1rem + (100% - 2rem) * ${(18.5 - START) / (END - START)})` }} />
              <p className="mt-4 text-[17px] font-semibold">The line is 18:30, when the doors open.</p>
            </div>
            <dl className="mt-7 grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-4">{needs.map(([a, b]) => <div key={a} className="flex flex-col"><dt className="order-2 text-[17px] font-semibold">{a}</dt><dd className={cn(display, "text-[44px] leading-none tabular-nums")}>{b}</dd></div>)}</dl>
            <p className="mt-8 flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2 border-t-2 border-[var(--night)] pt-6 text-[19px] font-bold" aria-live="polite"><span>All in, crew and clean-up included</span><span className={cn(display, "text-[clamp(3rem,6vw,5.6rem)] leading-none tabular-nums")}>€{price.toLocaleString("en")}</span></p>
          </div>
        </div>
      </div>
    </section>
  );
}

const field = "h-14 w-full rounded-lg border-2 border-[#a8557f] bg-[#fff1e4] px-4 text-[18px] text-[var(--night)] outline-none focus-visible:border-[var(--gold)] focus-visible:ring-3 focus-visible:ring-[var(--gold)]";

function Ask() {
  const [sent, setSent] = useState(false);
  return (
    <section id="ask" className="scroll-mt-16 bg-[var(--plum)] py-20 [color-scheme:light] md:py-28">
      <div className={cn(wrap, "grid gap-12 lg:grid-cols-2 lg:gap-24")}>
        <div><h2 className={title}>What are we celebrating?</h2><p className="mt-6 max-w-[27em] text-[19px] leading-relaxed text-[#f6d9d3]">Send a date and a place. We visit the field, check the ground after rain, and find where the power comes from.</p></div>
        <form onSubmit={(e) => { e.preventDefault(); setSent(true); }} onChange={() => setSent(false)} className="grid content-start gap-5 text-[17px] font-semibold sm:grid-cols-2">
          <label className="grid gap-2">Name<input name="name" required autoComplete="name" className={field} /></label>
          <label className="grid gap-2">Email<input name="email" type="email" required autoComplete="email" className={field} /></label>
          <label className="grid gap-2">Date<input name="date" type="date" required className={field} /></label>
          <label className="grid gap-2">Where<input name="place" placeholder="A field, a roof, a hall" className={cn(field, "placeholder:text-[#7c5264]")} /></label>
          <label className="grid gap-2 sm:col-span-2">The reason<textarea name="note" rows={3} className={cn(field, "h-auto resize-y py-3")} /></label>
          <button type="submit" className={cn(button, "h-14 text-[18px] sm:col-span-2")}>Save the date</button>
          <p role="status" className="min-h-6 sm:col-span-2">{sent ? "This is a preview, so nothing was sent. Connect the form to your own inbox." : ""}</p>
        </form>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="overflow-hidden bg-[var(--night)] pt-14">
      <div className={cn(wrap, "flex flex-col gap-8 text-[17px] md:flex-row md:justify-between")}>
        <p className="max-w-[28em] leading-relaxed">Halfpast is a made-up event company. Swap in your own nights, crew and prices.</p>
        <nav aria-label="Footer" className="flex flex-wrap content-start gap-x-8 gap-y-2 font-semibold">
          {LINKS.map((l) => <a key={l.href} href={l.href} className={cn("py-1.5 underline-offset-[7px] hover:underline", focus)}>{l.label}</a>)}
        </nav>
      </div>
      <p aria-hidden className={cn(display, "mt-8 select-none whitespace-nowrap pb-[0.08em] text-center text-[19.4vw] leading-[1] text-[var(--rose)]")}>Halfpast</p>
    </footer>
  );
}
