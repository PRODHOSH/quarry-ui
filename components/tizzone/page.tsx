"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { Film, type FilmContext } from "@/components/cinema/film";
import { PhoneMenu } from "@/components/cinema/menu";
import { usePast } from "@/components/cinema/use-past";
import { ASSETS } from "@/lib/tizzone/assets";
import { HOURS, LINKS, MENU, PLATES, STEP, plateAt } from "@/lib/tizzone/data";

/** three.js loads only when the film starts, so the words and the first picture never wait for it. */
const mount = (ctx: FilmContext) => import("./film").then((m) => m.mountTizzone(ctx));

const focus = "outline-none focus-visible:ring-2 focus-visible:ring-current focus-visible:ring-offset-2 focus-visible:ring-offset-transparent";
const button = cn("inline-flex h-12 items-center justify-center rounded-full bg-[var(--tomato)] px-7 text-[16px] font-semibold text-[#fff6e6] transition-colors duration-200 hover:bg-[#a32313]", focus);
const display = "font-[family-name:var(--font-shrikhand)] font-normal";
const wrap = "mx-auto max-w-[1440px] px-5 md:px-10";
const title = cn(display, "text-[clamp(2.6rem,5.6vw,5.4rem)] leading-[1]");

export function TizzonePage() {
  return (
    <div data-site className="bg-[var(--paper)] font-[family-name:var(--font-rethink)] text-[var(--brown)] antialiased [color-scheme:light] [--brown:#2a120a] [--ink:#fdf0da] [--mustard:#eeb03c] [--paper:#fbf1de] [--soft:#735043] [--tomato:#c42f1c] selection:bg-[var(--tomato)] selection:text-white">
      <Nav />
      <main>
        <Film mount={mount} poster={`${ASSETS}/street.webp`} screens={14} className="bg-[#120704] text-[var(--mustard)]">
          <Words />
        </Film>
        <Menu />
        <Oven />
        <Visit />
      </main>
      <Footer />
    </div>
  );
}

function Nav() {
  const solid = usePast("menu");
  return (
    <header className={cn("fixed inset-x-0 top-0 z-50 transition-colors duration-300", solid ? "bg-[var(--paper)] text-[var(--brown)]" : "text-[var(--ink)]")}>
      <div className="mx-auto flex h-[76px] max-w-[1520px] items-center justify-between px-5 md:px-10">
        <a href="#top" className={cn(display, "text-[30px] leading-none", solid && "text-[var(--tomato)]", focus)}>Tizzone</a>
        <nav aria-label="Main" className="hidden items-center gap-9 text-[16px] font-medium md:flex">
          {LINKS.map((l) => <a key={l.href} href={l.href} className={cn("py-2 decoration-2 underline-offset-[6px] hover:underline", focus)}>{l.label}</a>)}
        </nav>
        <a href="#visit" className={cn("hidden h-11 items-center rounded-full border-2 border-current px-6 text-[16px] font-semibold transition-colors duration-200 hover:bg-[var(--brown)] hover:text-[#fdf0da] md:inline-flex", focus)}>Book a table</a>
        <PhoneMenu links={LINKS} action={{ href: "#visit", label: "Book a table" }} className="-mr-2" panelClassName={cn("bg-[var(--tomato)] text-[#fdf0da]", display)} actionClassName="flex h-14 items-center justify-center rounded-full bg-[#fdf0da] font-[family-name:var(--font-rethink)] text-[17px] font-semibold text-[#a32313]" />
      </div>
    </header>
  );
}

const big = `${display} text-[clamp(3rem,7.4vw,7.6rem)] leading-[0.98]`;

/** Everything written over the film. The numbers are film time, from 0 to 1. */
function Words() {
  return (
    <div className="absolute inset-0 text-[#fdf0da]">
      <div data-beat="-0.1,-0.01,0.05,0.09" className="absolute inset-0">
        <div data-shade aria-hidden className="absolute inset-0 bg-[linear-gradient(to_top,rgba(18,5,2,.92),rgba(18,5,2,.45)_38%,transparent_62%),linear-gradient(to_bottom,rgba(18,5,2,.6),transparent_16%)]" />
        <div className="absolute inset-x-5 bottom-10 flex flex-col gap-6 md:inset-x-10 md:bottom-12 md:flex-row md:items-end md:justify-between">
          <h1 id="top" data-lines className={cn(big, "max-w-[7.5em]")}>Follow the smell of the fire</h1>
          <p data-rise className="max-w-[21em] text-[18px] leading-relaxed md:pb-3 md:text-[20px]">Wood-fired pizza and Sunday cooking, every night but Monday.</p>
        </div>
      </div>

      <div data-beat="0.17,0.205,0.265,0.295" className="absolute inset-0">
        <div data-shade aria-hidden className="absolute inset-0 bg-[linear-gradient(to_top,rgba(18,5,2,.94),rgba(18,5,2,.5)_36%,transparent_64%)]" />
        <div className="absolute inset-x-5 bottom-10 md:inset-x-10 md:bottom-12">
          <h2 data-lines className={cn(big, "max-w-[8em]")}>Sit anywhere. Stay late.</h2>
          <p data-rise className="mt-5 max-w-[26em] text-[18px] leading-relaxed md:text-[20px]">Forty-two chairs, no two the same, all pointed at the oven.</p>
        </div>
      </div>

      <div data-beat="0.365,0.395,0.44,0.465" className="absolute inset-0">
        <div data-shade aria-hidden className="absolute inset-0 bg-[linear-gradient(to_top,rgba(18,5,2,.9),rgba(18,5,2,.4)_34%,transparent_60%)]" />
        <div className="absolute inset-x-5 bottom-10 text-center md:inset-x-10 md:bottom-12">
          <h2 data-lines className={cn(big, "mx-auto max-w-[9em]")}>Ninety seconds in&nbsp;here</h2>
        </div>
      </div>

      {PLATES.map((p, i) => {
        const c = plateAt(i);
        const last = i === PLATES.length - 1;
        const times = [c - STEP * 0.34, c - STEP * 0.16, c + STEP * 0.24, c + STEP * 0.42].slice(0, last ? 2 : 4);
        return (
          <div key={p.id} data-beat={times.map((t) => t.toFixed(4)).join(",")} className="absolute inset-x-5 bottom-20 flex items-end justify-between gap-6 text-[var(--ink)] md:inset-x-10 md:bottom-12">
            <p data-rise className="max-w-[15em] text-pretty text-[19px] font-medium leading-snug md:max-w-[14em] md:text-[24px]">
              <span className="sr-only">{p.name}. </span>{p.text}
            </p>
            <p data-rise className={cn(display, "text-[clamp(3rem,5.6vw,5.6rem)] leading-[0.8] tabular-nums md:mr-[190px]")}>€{p.price}</p>
          </div>
        );
      })}

      <Plates />
    </div>
  );
}

/** Jump to any plate on the table. */
function Plates() {
  return (
    <nav aria-label="Plates on the table" className="absolute inset-x-5 bottom-6 text-[var(--ink)] opacity-0 [&:not(:has([data-on=true]))]:pointer-events-none [&:not(:has([data-on=true]))]:invisible md:inset-x-auto md:bottom-11 md:right-10">
      <ul className="flex justify-between md:flex-col md:items-end">
        {PLATES.map((p, i) => (
          <li key={p.id}>
            <button type="button" data-seek={plateAt(i)} aria-label={p.name} className={cn("group flex h-11 items-center gap-3 text-[15px] font-medium md:h-8", focus)}>
              <span className="hidden opacity-60 transition-opacity group-hover:opacity-100 group-data-[on=true]:opacity-100 md:block">{p.word}</span>
              <span className="block size-3 rounded-full border-2 border-current transition-colors group-data-[on=true]:bg-current" />
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function Menu() {
  const [shown, setShown] = useState("margherita");
  const [veg, setVeg] = useState(false);
  return (
    <section id="menu" className="scroll-mt-16 py-20 md:py-32">
      <div className={wrap}>
        <div className="flex flex-col gap-7 md:flex-row md:items-end md:justify-between">
          <h2 className={cn(title, "text-[var(--tomato)]")}>Tonight&rsquo;s menu</h2>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[17px] font-medium">
            <input type="checkbox" checked={veg} onChange={(e) => setVeg(e.target.checked)} className="size-6 accent-[#1d5535]" />Only show vegetarian
          </label>
        </div>
        <div className="mt-12 grid gap-12 md:mt-16 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1fr)] lg:gap-24">
          <div className="hidden lg:block">
            <div className="sticky top-28 aspect-square">
              {PLATES.map((p) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={p.id} src={p.image} alt="" loading="lazy" className={cn("absolute inset-0 size-full drop-shadow-[0_26px_26px_rgba(70,25,5,.32)] transition-[opacity,rotate,scale] duration-700 ease-[cubic-bezier(.2,.8,.2,1)] motion-reduce:transition-none", shown === p.id ? "opacity-100" : "-rotate-[50deg] scale-95 opacity-0")} />
              ))}
            </div>
          </div>
          <div className="grid gap-14">
            {MENU.map((m) => (
              <div key={m.title}>
                <h3 className={cn(display, "text-[34px] leading-none")}>{m.title}</h3>
                <ul className="mt-5">
                  {m.dishes.filter((d) => !veg || d.veg).map((d) => {
                    const plate = PLATES.find((p) => p.id === d.id);
                    return (
                      <li key={d.id} onPointerEnter={() => plate && setShown(d.id)} className="flex items-center gap-5 border-t-2 border-[var(--brown)]/12 py-4 last:border-b-2">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {plate && <img src={plate.image} alt="" loading="lazy" className="size-[72px] shrink-0 lg:hidden" />}
                        <div className="min-w-0 flex-1">
                          <p className={cn("text-[20px] font-semibold leading-snug transition-colors md:text-[22px]", shown === d.id && "lg:text-[var(--tomato)]")}>{d.name}</p>
                          <p className="mt-0.5 text-[16px] leading-snug text-[var(--soft)]">{d.text}{d.veg && <span className="text-[#1d5535]">, vegetarian</span>}</p>
                        </div>
                        <p className="text-[20px] font-semibold tabular-nums md:text-[22px]">€{d.price}</p>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
            <p className="max-w-[34em] text-[16px] leading-relaxed text-[var(--soft)]">Gluten-free base on request, two euros more. Our kitchen handles flour, nuts, milk, egg and shellfish, so tell us about any allergy before you order.</p>
          </div>
        </div>
      </div>
    </section>
  );
}

const FACTS = [
  ["48 hours", "for the dough to rise, slowly, in the cold."],
  ["450 degrees", "on the oven floor before the first pizza goes in."],
  ["90 seconds", "from raw to blistered, then straight to you."],
];

function Oven() {
  return (
    <section id="oven" className="scroll-mt-16 bg-[#1d5535] text-[#fdf0da]">
      <div className="grid lg:grid-cols-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`${ASSETS}/oven.webp`} alt="A pizza baking beside a wood fire inside the domed brick oven" loading="lazy" className="aspect-[4/3] size-full object-cover lg:aspect-auto lg:min-h-[760px]" />
        <div className="flex flex-col justify-center px-5 py-16 md:px-10 lg:px-20 lg:py-28">
          <h2 className={cn(title, "max-w-[7em]")}>One oven does all the work</h2>
          <dl className="mt-10 grid gap-7 md:mt-14">
            {FACTS.map(([n, t]) => (
              <div key={n} className="grid gap-1 sm:grid-cols-[13.5rem_1fr] sm:items-baseline sm:gap-6">
                <dt className={cn(display, "text-[30px] leading-tight text-[var(--mustard)]")}>{n}</dt>
                <dd className="text-[18px] leading-relaxed">{t}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}

const field = "h-14 w-full rounded-2xl border-2 border-transparent bg-[#fff8ea] px-4 text-[17px] text-[var(--brown)] outline-none transition-colors hover:border-[var(--brown)]/25 focus-visible:border-[var(--brown)]";

function Visit() {
  const [sent, setSent] = useState(false);
  return (
    <section id="visit" className="scroll-mt-16 bg-[var(--mustard)] py-20 md:py-32">
      <div className={cn(wrap, "grid gap-14 lg:grid-cols-[1fr_1.15fr] lg:gap-24")}>
        <div>
          <h2 className={title}>Come hungry</h2>
          <p className="mt-6 max-w-[24em] text-[19px] leading-relaxed">14 Lantern Lane, on the corner. Half the room is kept for people who just walk in.</p>
          <table className="mt-10 w-full max-w-[460px] text-left text-[18px]">
            <caption className="sr-only">Opening hours</caption>
            <tbody>
              {HOURS.map(([d, t]) => (
                <tr key={d} className="border-t-2 border-[var(--brown)]/20 last:border-b-2">
                  <th scope="row" className="py-3 font-semibold">{d}</th><td className="py-3 text-right tabular-nums">{t}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); setSent(true); }} onChange={() => setSent(false)} className="grid content-start gap-5 sm:grid-cols-2">
          <label className="grid gap-2 text-[16px] font-semibold">Date<input type="date" name="date" required className={field} /></label>
          <label className="grid gap-2 text-[16px] font-semibold">Time
            <select name="time" defaultValue="20:00" className={field}>{["18:00", "18:30", "19:00", "19:30", "20:00", "20:30", "21:00", "21:30"].map((t) => <option key={t}>{t}</option>)}</select>
          </label>
          <label className="grid gap-2 text-[16px] font-semibold">People
            <select name="people" defaultValue="2" className={field}>{[1, 2, 3, 4, 5, 6, 7, 8].map((n) => <option key={n}>{n}</option>)}</select>
          </label>
          <label className="grid gap-2 text-[16px] font-semibold">Phone<input type="tel" name="phone" required autoComplete="tel" className={field} /></label>
          <label className="grid gap-2 text-[16px] font-semibold sm:col-span-2">Name<input name="name" required autoComplete="name" className={field} /></label>
          <button type="submit" className={cn(button, "mt-2 h-14 text-[18px] sm:col-span-2")}>Book this table</button>
          <p role="status" className="min-h-6 text-[16px] font-medium sm:col-span-2">{sent ? "This is a preview, so nothing was sent. Connect the form to your booking system to take real tables." : ""}</p>
        </form>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="overflow-hidden bg-[var(--tomato)] pt-14 text-[#fdf0da]">
      <div className={cn(wrap, "flex flex-col gap-8 text-[17px] md:flex-row md:justify-between")}>
        <p className="max-w-[24em] leading-relaxed">Tizzone is a made-up pizzeria. Swap the dishes, prices and hours for your own.</p>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-8 gap-y-2 font-medium">
          {LINKS.map((l) => <a key={l.href} href={l.href} className={cn("py-1.5 decoration-2 underline-offset-[6px] hover:underline", focus)}>{l.label}</a>)}
        </nav>
      </div>
      <p aria-hidden className={cn(display, "mt-4 select-none pb-[0.12em] text-center text-[21.5vw] leading-[1.05]")}>Tizzone</p>
    </footer>
  );
}
