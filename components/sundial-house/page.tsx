"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { Film, type FilmContext } from "@/components/cinema/film";
import { PhoneMenu } from "@/components/cinema/menu";
import { usePast } from "@/components/cinema/use-past";
import { ASSETS } from "@/lib/sundial-house/assets";
import { HOMES, LINKS, clock, type Home } from "@/lib/sundial-house/data";

/** three.js loads only when the film starts, so the words and the first picture never wait for it. */
const mount = (ctx: FilmContext) => import("./film").then((m) => m.mountSundialHouse(ctx));

const focus = "outline-none focus-visible:ring-2 focus-visible:ring-current focus-visible:ring-offset-4 focus-visible:ring-offset-transparent";
const button = cn("inline-flex h-12 items-center justify-center rounded-[4px] bg-[var(--clay)] px-6 text-[16px] font-semibold text-white transition-colors duration-200 hover:bg-[#8f3c21]", focus);
const display = "font-[family-name:var(--font-aboreto)] font-normal";
const wrap = "mx-auto max-w-[1440px] px-5 md:px-10";
const title = cn(display, "text-[clamp(2.3rem,5.4vw,5.4rem)] leading-[1.02]");

export function SundialHousePage() {
  return (
    <div data-site className="bg-[var(--card)] font-[family-name:var(--font-albert)] text-[var(--ink)] antialiased [color-scheme:light] [--card:#f3ede1] [--clay:#b04a2a] [--ink:#1d2a24] [--moss:#dbe2d2] [--soft:#55605a] selection:bg-[var(--clay)] selection:text-white">
      <Nav />
      <main>
        <Film mount={mount} poster={`${ASSETS}/poster.webp`} screens={13} className="bg-[#2b2a30] text-[var(--clay)]">
          <Words />
        </Film>
        <Homes />
        <House />
        <See />
      </main>
      <Footer />
    </div>
  );
}

function Nav() {
  const solid = usePast("homes");
  return (
    <header className={cn("fixed inset-x-0 top-0 z-50 transition-colors duration-300", solid ? "bg-[var(--card)]" : "text-[#fff6e8]")}>
      <div className="mx-auto flex h-[76px] max-w-[1520px] items-center justify-between px-5 md:px-10">
        <a href="#top" className={cn(display, "text-[22px] leading-none", focus)}>Sundial House</a>
        <nav aria-label="Main" className="hidden items-center gap-9 text-[16px] font-medium md:flex">
          {LINKS.map((l) => <a key={l.href} href={l.href} className={cn("py-2 underline-offset-[6px] hover:underline", focus)}>{l.label}</a>)}
        </nav>
        <a href="#see" className={cn(button, "hidden h-11 md:inline-flex")}>Visit on Saturday</a>
        <PhoneMenu links={LINKS} action={{ href: "#see", label: "Visit on Saturday" }} className="-mr-2" panelClassName={cn("bg-[var(--clay)] text-[#fbeed8]", display)} actionClassName="flex h-14 items-center justify-center rounded-[4px] bg-[#fbeed8] font-[family-name:var(--font-albert)] text-[17px] font-semibold text-[#8f3c21]" />
      </div>
    </header>
  );
}

const big = cn(display, "text-[clamp(2.5rem,5.6vw,6.2rem)] leading-[1]");

/** Everything written over the film. The numbers are film time, from 0 to 1. */
function Words() {
  return (
    <div className="absolute inset-0 text-[#fff6e8]">
      {/* A soft shade under the words, so they stay easy to read against a bright sky. */}
      <div aria-hidden className="absolute inset-0 bg-[linear-gradient(180deg,rgb(16_20_24/0.62),transparent_62%)] md:bg-[radial-gradient(90%_120%_at_0%_30%,rgb(16_20_24/0.6),transparent_62%)]" />
      <p data-clock aria-hidden className={cn(display, "absolute bottom-[4.6rem] right-5 text-[26px] tabular-nums leading-none md:bottom-auto md:right-10 md:top-[88px] md:text-[34px]")}>06:24</p>

      <div data-beat="-0.1,-0.01,0.06,0.1" className="absolute inset-x-5 top-[104px] md:inset-x-10 md:top-[112px]">
        <h1 id="top" data-lines className={cn(big, "max-w-[6em]")}>Fourteen homes, one&nbsp;sun</h1>
        <p data-rise className="mt-5 max-w-[24em] text-[18px] leading-relaxed md:text-[19px]">A small house on Linden Street, drawn around the light. Scroll through one day in it.</p>
      </div>

      <div data-beat="0.17,0.2,0.29,0.325" className="absolute inset-x-5 top-[104px] md:inset-x-10 md:top-[112px]">
        <h2 data-lines className={cn(big, "max-w-[6.6em]")}>Mornings come in from the&nbsp;right</h2>
        <p data-rise className="mt-5 max-w-[22em] text-[18px] leading-relaxed md:text-[19px]">Kitchens face east, so the first coffee is a warm one.</p>
      </div>

      <div data-beat="0.45,0.48,0.565,0.6" className="isolate absolute inset-x-5 bottom-28 md:inset-x-10 md:bottom-11">
        <div data-shade aria-hidden className="absolute -inset-x-5 -bottom-28 -top-16 -z-10 bg-[linear-gradient(0deg,rgb(16_20_24/0.8)_55%,transparent)] md:hidden" />
        <h2 data-lines className={cn(big, "max-w-[6em]")}>Lift the lid at&nbsp;noon</h2>
        <p data-rise className="mt-5 max-w-[21em] text-[18px] leading-relaxed md:text-[19px]">Look where the light falls. It reaches the back of the living room, five metres in.</p>
      </div>

      <div data-beat="0.715,0.745,0.79,0.82" className="absolute inset-x-5 top-[104px] md:inset-x-10 md:top-[112px]">
        <h2 data-lines className={cn(big, "max-w-[7em]")}>Evenings stay a while</h2>
        <p data-rise className="mt-5 max-w-[22em] text-[18px] leading-relaxed md:text-[19px]">Bedrooms and balconies look west. Nobody has built in front of them, and nobody may.</p>
      </div>

      <div data-beat="0.925,0.96" className="absolute inset-x-5 top-[104px] flex flex-col gap-6 md:inset-x-10 md:top-[112px]">
        <h2 data-lines className={cn(big, "max-w-[7.5em]")}>Which hour is&nbsp;yours?</h2>
        <a data-rise href="#homes" className={cn(button, "h-14 self-start px-8 text-[17px]")}>Pick a home by its light</a>
      </div>
    </div>
  );
}

/** A point on the sun's arc, rounded so the server and the browser write the same number. */
const arc = (a: number, r: number) => [+(100 + Math.cos(a) * r).toFixed(2), +(106 - Math.sin(a) * r).toFixed(2)];

const lit = (h: Home, t: number) => t >= h.sun[0] && t <= h.sun[1];

/** The front of the house. Every window belongs to a home, and lights up when the sun is in it. */
function Homes() {
  const [hour, setHour] = useState(8);
  const [open, setOpen] = useState("3B");
  const home = HOMES.find((h) => h.id === open)!;
  const inSun = HOMES.filter((h) => lit(h, hour)).length;
  const turn = ((hour - 6) / 15) * Math.PI;
  return (
    <section id="homes" className="scroll-mt-16 py-20 md:py-28">
      <div className={wrap}>
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <h2 className={cn(title, "max-w-[9em]")}>When do you want the sun?</h2>
          <p className="max-w-[26em] text-[18px] leading-relaxed text-[var(--soft)]">Move the hour. The homes with sun in them light up. Then pick one.</p>
        </div>
        <div className="mt-12 grid gap-12 md:mt-16 lg:grid-cols-[1.25fr_1fr] lg:gap-20">
          <div>
            <div className="relative overflow-hidden rounded-[4px] bg-[var(--moss)] px-4 pt-[26%] md:px-10">
              <svg viewBox="0 0 200 108" aria-hidden className="absolute inset-x-0 top-0 w-full overflow-visible">
                <path d="M8 106A92 92 0 0 1 192 106" fill="none" stroke="#a67a26" strokeWidth="0.7" />
                {Array.from({ length: 16 }, (_, i) => { const a = (i / 15) * Math.PI, [x1, y1] = arc(a, 90), [x2, y2] = arc(a, 94); return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#a67a26" strokeWidth="0.7" />; })}
                <circle cx={arc(turn, 92)[0]} cy={arc(turn, 92)[1]} r="5" fill="#e09a2b" />
              </svg>
              <ul className="relative mx-auto grid max-w-[560px] gap-[3px] rounded-t-[3px] bg-[#fffaf0] p-[3px] pb-0">
                {[5, 4, 3, 2, 1].map((f) => {
                  const row = HOMES.filter((h) => h.floor === f).reverse();
                  return (
                    <li key={f} className={cn(f === 5 && "mx-[6%]")}>
                      <ul className="grid gap-[3px]" style={{ gridTemplateColumns: row.map((h) => `${h.size}fr`).join(" ") }}>
                        {row.map((h) => (
                          <li key={h.id}>
                            <button type="button" aria-pressed={h.id === open} onClick={() => setOpen(h.id)} className={cn("relative flex h-[62px] w-full items-center justify-center gap-[7%] bg-[#e9e0cf] transition-colors md:h-[84px]", lit(h, hour) && "bg-[#ffdf9e]", focus, "focus-visible:z-10 focus-visible:ring-offset-0", h.id === open && "z-10 outline-3 -outline-offset-3 outline-[var(--clay)]")}>
                              <span className="sr-only">Home {h.id}, {h.free ? "free" : "sold"}, {lit(h, hour) ? "in the sun" : "in the shade"}</span>
                              {Array.from({ length: h.size > 90 ? 4 : h.size > 60 ? 3 : 2 }, (_, i) => <span key={i} className={cn("h-[52%] w-[16%] rounded-[1px] transition-colors", !h.free ? "bg-[#c9bfac]" : lit(h, hour) ? "bg-[#f7a531]" : "bg-[#7f8f88]")} />)}
                              {!h.free && <span aria-hidden className="absolute bottom-1 left-1.5 text-[12px] font-medium text-[#5d5342]">Sold</span>}
                            </button>
                          </li>
                        ))}
                      </ul>
                    </li>
                  );
                })}
              </ul>
            </div>
            <label className="mt-7 grid gap-3">
              <span className="flex items-baseline justify-between text-[17px]"><span className={cn(display, "text-[34px] leading-none tabular-nums")}>{clock(hour)}</span><span>{inSun === 0 ? "Everyone is in the shade" : `${inSun} of 14 homes in the sun`}</span></span>
              <input type="range" min={6} max={21} step={0.5} value={hour} onChange={(e) => setHour(+e.target.value)} aria-valuetext={clock(hour)} aria-label="Hour of the day" className="h-11 w-full accent-[var(--clay)]" />
            </label>
          </div>
          <div aria-live="polite" className="lg:pt-6">
            <p className={cn(display, "text-[clamp(5rem,10vw,9.5rem)] leading-[0.85]")}>{home.id}</p>
            <p className="mt-5 text-[24px] font-semibold">{home.rooms}, {home.size} m²</p>
            <dl className="mt-7 grid text-[18px]">
              {[["Floor", `${home.floor} of 5`], ["Looks", home.side === "Corner" ? "Two ways, from the corner" : home.side], ["Sun", `${clock(home.sun[0])} to ${clock(home.sun[1])}`], ["Price", home.free ? home.price : "Sold"]].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-6 border-t border-[var(--ink)]/25 py-3.5 last:border-b"><dt className="text-[var(--soft)]">{k}</dt><dd className="font-semibold tabular-nums">{v}</dd></div>
              ))}
            </dl>
            {/* One bar for the day, with the sunny part filled in. */}
            <div className="mt-8" aria-hidden>
              <div className="relative h-4 rounded-full bg-[#d9d2c0]"><span className="absolute inset-y-0 rounded-full bg-[#f0a02f] transition-[left,right] duration-500 ease-out motion-reduce:transition-none" style={{ left: `${((home.sun[0] - 6) / 15) * 100}%`, right: `${100 - ((home.sun[1] - 6) / 15) * 100}%` }} /></div>
              <div className="mt-2 flex justify-between text-[15px] tabular-nums text-[var(--soft)]"><span>06:00</span><span>Noon</span><span>21:00</span></div>
            </div>
            <a href="#see" className={cn(button, "mt-8 h-14 w-full text-[17px] sm:w-auto sm:px-9")}>{home.free ? `See ${home.id} on Saturday` : "Ask about a similar home"}</a>
          </div>
        </div>
      </div>
    </section>
  );
}

function House() {
  return (
    <section id="house" className="scroll-mt-16 bg-[#1f332b] py-20 text-[#f3ede1] md:py-28">
      <div className={wrap}>
        <h2 className={cn(title, "max-w-[11em]")}>Brick outside, oak inside, and a table on the&nbsp;roof</h2>
        <div className="mt-14 grid gap-x-6 gap-y-12 md:mt-20 md:grid-cols-12">
          <figure className="md:col-span-8">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`${ASSETS}/living.webp`} alt="A corner living room with long window shapes of sun on an oak floor" loading="lazy" className="aspect-[3/2] w-full rounded-[4px] object-cover" />
            <figcaption className="mt-4 max-w-[34em] text-[18px] leading-relaxed">Corner rooms get windows on two sides. The sills are low and wide enough to sit on.</figcaption>
          </figure>
          <figure className="md:col-span-4 md:self-end">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`${ASSETS}/kitchen.webp`} alt="A sage green kitchen with a tall window and morning sun" loading="lazy" className="aspect-[4/5] w-full rounded-[4px] object-cover" />
            <figcaption className="mt-4 text-[18px] leading-relaxed">Every kitchen has its own window. We gave up two parking spaces for that.</figcaption>
          </figure>
          <figure className="grid items-center gap-6 md:col-span-12 md:grid-cols-[1.5fr_1fr] md:gap-16">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`${ASSETS}/roof.webp`} alt="A shared roof garden with a long table and tall grasses at golden hour" loading="lazy" className="aspect-[16/9] w-full rounded-[4px] object-cover" />
            <figcaption>
              <p className={cn(display, "text-[clamp(1.9rem,3.4vw,3.3rem)] leading-[1.05]")}>The roof belongs to all fourteen</p>
              <p className="mt-5 max-w-[26em] text-[18px] leading-relaxed">A long table, a tap, three planters for each floor, and the last sun in the street.</p>
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}

const field = "h-14 w-full rounded-[4px] border border-[#8a8672] bg-white px-4 text-[17px] text-[var(--ink)] outline-none transition-colors hover:border-[var(--ink)] focus-visible:border-[var(--clay)] focus-visible:ring-2 focus-visible:ring-[var(--clay)]";

function See() {
  const [sent, setSent] = useState(false);
  return (
    <section id="see" className="scroll-mt-16 py-20 md:py-28">
      <div className={cn(wrap, "grid gap-14 lg:grid-cols-[1fr_1.1fr] lg:gap-24")}>
        <div>
          <h2 className={title}>Come at the hour you&nbsp;like</h2>
          <p className="mt-6 max-w-[27em] text-[18px] leading-relaxed text-[var(--soft)]">We show each home when the sun is in it. Tell us which one, and we will be at the door with coffee. 22 Linden Street, five minutes from the station.</p>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); setSent(true); }} onChange={() => setSent(false)} className="grid content-start gap-5 sm:grid-cols-2">
          <label className="grid gap-2 text-[16px] font-semibold">Home
            <select name="home" defaultValue="3B" className={field}>{HOMES.filter((h) => h.free).map((h) => <option key={h.id} value={h.id}>{h.id}, {h.rooms.toLowerCase()}</option>)}</select>
          </label>
          <label className="grid gap-2 text-[16px] font-semibold">When
            <select name="when" className={field}><option>Morning, from 08:00</option><option>Noon, from 12:00</option><option>Evening, from 17:00</option></select>
          </label>
          <label className="grid gap-2 text-[16px] font-semibold">Name<input name="name" required autoComplete="name" className={field} /></label>
          <label className="grid gap-2 text-[16px] font-semibold">Phone<input type="tel" name="phone" required autoComplete="tel" className={field} /></label>
          <button type="submit" className={cn(button, "mt-2 h-14 text-[17px] sm:col-span-2")}>Book a visit</button>
          <p role="status" className="min-h-6 text-[16px] text-[var(--soft)] sm:col-span-2">{sent ? "This is a preview, so nothing was booked. Connect the form to your own calendar." : ""}</p>
        </form>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="overflow-hidden bg-[var(--clay)] pt-14 text-[#fff4e2]">
      <div className={cn(wrap, "flex flex-col gap-8 text-[17px] md:flex-row md:justify-between")}>
        <p className="max-w-[28em] leading-relaxed">Sundial House is a made-up building. Swap in your own homes, prices and address. Floor areas and sun hours are examples.</p>
        <nav aria-label="Footer" className="flex flex-wrap content-start gap-x-8 gap-y-2 font-medium">
          {LINKS.map((l) => <a key={l.href} href={l.href} className={cn("py-1.5 underline-offset-[6px] hover:underline", focus)}>{l.label}</a>)}
        </nav>
      </div>
      <p aria-hidden className={cn(display, "mt-10 select-none whitespace-nowrap text-center text-[12.1vw] leading-[0.9]")}>Sundial House</p>
    </footer>
  );
}
