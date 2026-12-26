"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { Film, type FilmContext } from "@/components/cinema/film";
import { PhoneMenu } from "@/components/cinema/menu";
import { usePast } from "@/components/cinema/use-past";
import { ASSETS } from "@/lib/ondee/assets";
import { LENGTHS, LINKS, PRICES, SERVICES, TEAM } from "@/lib/ondee/data";

/** three.js loads only when the film starts, so the words and the first picture never wait for it. */
const mount = (ctx: FilmContext) => import("./film").then((m) => m.mountOndee(ctx));

const focus = "outline-none focus-visible:ring-2 focus-visible:ring-current focus-visible:ring-offset-2 focus-visible:ring-offset-transparent";
const button = cn("inline-flex h-[52px] items-center justify-center rounded-[14px] bg-[var(--wine)] px-7 text-[16px] font-semibold text-[#fdeee7] transition-colors duration-200 hover:bg-[#7c2430]", focus);
const display = "font-[family-name:var(--font-caprasimo)] font-normal tracking-[-0.02em]";
const wrap = "mx-auto max-w-[1440px] px-5 md:px-10";
const title = cn(display, "text-balance text-[clamp(2.6rem,5.4vw,5.2rem)] leading-[0.98]");

export function OndeePage() {
  const [service, setService] = useState("cut");
  const [length, setLength] = useState(1);
  return (
    <div className="bg-[var(--blush)] font-[family-name:var(--font-mulish)] text-[var(--plum)] antialiased [color-scheme:light] [--blush:#f8e5dc] [--copper:#b8521f] [--plum:#35121a] [--rose:#eec3b3] [--soft:#7a4f50] [--wine:#5a1620] selection:bg-[var(--wine)] selection:text-white">
      <Nav />
      <main>
        <Film mount={mount} poster={`${ASSETS}/poster.webp`} screens={12} className="bg-[#1c0906] text-[var(--rose)]">
          <Words />
        </Film>
        <Services onPick={setService} />
        <Prices length={length} onLength={setLength} onPick={setService} />
        <Team />
        <Booking service={service} onService={setService} length={length} onLength={setLength} />
      </main>
      <Footer />
    </div>
  );
}

function Nav() {
  const solid = usePast("services");
  return (
    <header className={cn("fixed inset-x-0 top-0 z-50 transition-colors duration-300", solid ? "bg-[var(--blush)] text-[var(--plum)]" : "text-[#fff1ea]")}>
      <div className="mx-auto flex h-[76px] max-w-[1520px] items-center justify-between px-5 md:px-10">
        <a href="#top" className={cn(display, "text-[32px] leading-none", focus)}>Ondée</a>
        <nav aria-label="Main" className="hidden items-center gap-9 text-[16px] font-semibold md:flex">
          {LINKS.map((l) => <a key={l.href} href={l.href} className={cn("py-2 underline-offset-[7px] hover:underline", focus)}>{l.label}</a>)}
        </nav>
        <a href="#book" className={cn("hidden h-11 items-center rounded-[12px] px-6 text-[16px] font-semibold transition-colors duration-200 md:inline-flex", focus, solid ? "bg-[var(--wine)] text-[#fdeee7] hover:bg-[#7c2430]" : "bg-[#fff1ea] text-[var(--plum)] hover:bg-[var(--rose)]")}>Book a chair</a>
        <PhoneMenu links={LINKS} action={{ href: "#book", label: "Book a chair" }} className="-mr-2" panelClassName={cn("bg-[var(--wine)] text-[#fdeee7]", display)} actionClassName="flex h-14 items-center justify-center rounded-[14px] bg-[#fdeee7] font-[family-name:var(--font-mulish)] text-[17px] font-semibold text-[var(--wine)]" />
      </div>
    </header>
  );
}

const big = `${display} text-[clamp(3.1rem,8vw,8.4rem)] leading-[0.9]`;
const lead = "max-w-[24em] text-pretty text-[18px] font-medium leading-relaxed md:text-[21px]";

/** Shade behind the words, so they read over any colour of hair. */
const Shade = ({ side }: { side: "left" | "right" | "low" }) => (
  <div data-shade aria-hidden className={cn("absolute inset-0", side !== "low" && "max-md:bg-[linear-gradient(to_top,rgba(22,6,5,.92),rgba(22,6,5,.66)_30%,transparent_58%)]", side === "left" && "md:bg-[radial-gradient(95%_100%_at_0%_100%,rgba(22,6,5,.86),rgba(22,6,5,.55)_42%,transparent_74%)]", side === "right" && "md:bg-[radial-gradient(95%_100%_at_100%_100%,rgba(22,6,5,.86),rgba(22,6,5,.55)_42%,transparent_74%)]", side === "low" && "bg-[linear-gradient(to_top,rgba(22,6,5,.88),rgba(22,6,5,.45)_34%,transparent_62%)]")} />
);
const place = "absolute inset-x-5 bottom-9 md:inset-x-10 md:bottom-12";

/** Everything written over the film. The numbers are film time, from 0 to 1. */
function Words() {
  return (
    <div className="absolute inset-0 text-[#fff1ea]">
      <div aria-hidden className="absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-[#160605]/75 to-transparent" />
      <div data-beat="-0.1,-0.01,0.08,0.12" className="absolute inset-0">
        <Shade side="left" />
        <div className={place}>
          <h1 id="top" data-lines className={cn(big, "max-w-[6em]")}>For hair that moves</h1>
          <p data-rise className={cn(lead, "mt-5")}>Five stylists, seven chairs, and nobody rushing you out of yours.</p>
        </div>
      </div>
      <div data-beat="0.25,0.29,0.35,0.385" className="absolute inset-0">
        <Shade side="right" />
        <div className={cn(place, "md:flex md:flex-col md:items-end md:text-right")}>
          <h2 data-lines className={cn(big, "max-w-[7em]")}>Copper, if you&nbsp;dare</h2>
          <p data-rise className={cn(lead, "mt-5")}>Mixed at the chair, painted by hand, planned so it grows out well.</p>
        </div>
      </div>
      <div data-beat="0.475,0.51,0.57,0.605" className="absolute inset-0">
        <Shade side="left" />
        <div className={place}>
          <h2 data-lines className={cn(big, "max-w-[7em]")}>Waves that last till Thursday</h2>
          <p data-rise className={cn(lead, "mt-5")}>We show you how to do them at home. It takes six minutes.</p>
        </div>
      </div>
      <div data-beat="0.685,0.72,0.775,0.81" className="absolute inset-0">
        <Shade side="low" />
        <div className={cn(place, "text-center")}>
          <h2 data-lines className={cn(big, "mx-auto max-w-[6em]")}>Every curl, one by&nbsp;one</h2>
          <p data-rise className={cn(lead, "mx-auto mt-5")}>Cut dry, the way you wear it.</p>
        </div>
      </div>
      <div data-beat="0.925,0.955" className="absolute inset-0">
        <Shade side="low" />
        <div className={cn(place, "flex flex-col gap-6 md:flex-row md:items-end md:justify-between")}>
          <h2 data-lines className={cn(big, "max-w-[7em]")}>Your chair is&nbsp;ready</h2>
          <div data-rise className="md:pb-3"><a href="#book" className={cn(button, "h-14 bg-[#fff1ea] px-8 text-[17px] text-[var(--plum)] hover:bg-[var(--rose)]")}>Book a chair</a></div>
        </div>
      </div>
    </div>
  );
}

function Services({ onPick }: { onPick: (id: string) => void }) {
  return (
    <section id="services" className="scroll-mt-16 py-20 md:py-32">
      <div className={wrap}>
        <h2 className={cn(title, "max-w-[9em]")}>Three things, done properly</h2>
        <ul className="mt-12 grid gap-12 md:mt-16 md:grid-cols-3 md:gap-6">
          {SERVICES.map((s, i) => (
            <li key={s.id} className={cn(i === 1 && "md:mt-24")}>
              <a href="#book" onClick={() => onPick(s.id === "colour" ? "balayage" : s.id)} className={cn("group block rounded-[20px]", focus)}>
                <span className="block aspect-[1/2] max-h-[78svh] w-full overflow-hidden rounded-[20px] md:max-h-none">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={s.image} alt={s.alt} loading="lazy" className="size-full object-cover transition-transform duration-[1400ms] ease-[cubic-bezier(.2,.7,.2,1)] group-hover:scale-[1.04]" />
                </span>
                <span className={cn(display, "mt-6 block text-[42px] leading-none")}>{s.name}</span>
                <span className="mt-3 block max-w-[24em] text-[17px] leading-relaxed text-[var(--soft)]">{s.text}</span>
                <span className="mt-3 inline-flex min-h-11 items-center text-[17px] font-semibold text-[var(--wine)] underline decoration-[var(--wine)]/35 underline-offset-[7px] transition-colors group-hover:decoration-[var(--wine)]">Book {s.id === "curl" ? "a curl cut" : s.id === "cut" ? "a cut" : "colour"}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function LengthPicker({ length, onLength, dark }: { length: number; onLength: (n: number) => void; dark?: boolean }) {
  return (
    <div role="group" aria-label="Your hair length" className="grid grid-cols-3 gap-2">
      {LENGTHS.map((name, i) => (
        <button key={name} type="button" aria-pressed={i === length} onClick={() => onLength(i)} className={cn("flex min-h-14 items-center justify-center rounded-[14px] border-2 px-3 text-[15px] font-semibold leading-tight transition-colors duration-200 sm:px-5 sm:text-[16px]", focus, dark ? (i === length ? "border-[var(--rose)] bg-[var(--rose)] text-[var(--plum)]" : "border-[#fdeee7]/30 hover:border-[#fdeee7]/70") : i === length ? "border-[var(--wine)] bg-[var(--wine)] text-[#fdeee7]" : "border-[var(--wine)]/25 hover:border-[var(--wine)]")}>
          {name}
        </button>
      ))}
    </div>
  );
}

function Prices({ length, onLength, onPick }: { length: number; onLength: (n: number) => void; onPick: (id: string) => void }) {
  return (
    <section id="prices" className="scroll-mt-16 bg-[var(--wine)] py-20 text-[#fdeee7] md:py-32">
      <div className={cn(wrap, "grid gap-12 lg:grid-cols-[1fr_1.25fr] lg:gap-24")}>
        <div className="lg:sticky lg:top-32 lg:self-start">
          <h2 className={cn(title, "max-w-[7em]")}>How long is yours?</h2>
          <p className="mb-8 mt-6 max-w-[25em] text-[18px] leading-relaxed text-[#fdeee7]/85">Longer hair takes more time and more colour, so the price follows the length. Nothing else changes it.</p>
          <LengthPicker length={length} onLength={onLength} dark />
        </div>
        <ul className="self-end">
          {PRICES.map((p) => (
            <li key={p.id} className="border-t border-[#fdeee7]/25 last:border-b">
              <a href="#book" onClick={() => onPick(p.id)} className={cn("group grid grid-cols-[1fr_auto] items-baseline gap-x-6 py-5 transition-colors hover:text-[var(--rose)] md:py-7", focus)}>
                <span className={cn(display, "text-[clamp(1.5rem,2.5vw,2.3rem)] leading-none")}>{p.name}</span>
                <span className={cn(display, "text-[clamp(1.5rem,2.5vw,2.3rem)] leading-none tabular-nums")}>€{p.from[length]}</span>
                <span className="mt-2 text-[16px] text-[#fdeee7]/75">{p.time}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Team() {
  return (
    <section id="team" className="scroll-mt-16 bg-[var(--rose)] py-20 md:py-32">
      <div className={wrap}>
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <h2 className={cn(title, "max-w-[8em]")}>Ask for the right hands</h2>
          <p className="max-w-[23em] text-[18px] leading-relaxed">Not sure who? Tell us about your hair when you book and we&rsquo;ll match you.</p>
        </div>
        <ul className="mt-12 grid grid-cols-2 gap-x-4 gap-y-10 md:mt-16 md:grid-cols-5">
          {TEAM.map((t) => (
            <li key={t.name}>
              <Swatch id={t.name} colours={t.swatch} />
              <h3 className={cn(display, "mt-5 text-[34px] leading-none")}>{t.name}</h3>
              <p className="mt-2 text-[16px] font-semibold leading-snug">{t.does}</p>
              <p className="mt-1 text-[16px] leading-snug text-[#6a3a3d]">{t.days}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** A lock of hair in the stylist's favourite colour, drawn with a few dozen curved lines. */
function Swatch({ id, colours }: { id: string; colours: string[] }) {
  const lines = Array.from({ length: 34 }, (_, i) => {
    const k = i / 33 - 0.5;
    const x = 80 + k * 44, sway = 26 + Math.sin(i * 2.3) * 3;
    return `M${x.toFixed(1)} 14 C${(x + sway).toFixed(1)} 70 ${(x + k * 34 - sway).toFixed(1)} 120 ${(80 + k * 74).toFixed(1)} 172 S${(80 + k * 40 + sway).toFixed(1)} 236 ${(84 + k * 8 + Math.sin(i * 5) * 4).toFixed(1)} ${(276 + Math.sin(i * 3.1) * 9).toFixed(1)}`;
  });
  return (
    <svg viewBox="0 0 160 300" aria-hidden className="h-auto w-full max-w-[190px]">
      <defs><linearGradient id={`hair-${id}`} x1="0" y1="0" x2="0" y2="300" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor={colours[0]} /><stop offset=".34" stopColor={colours[1]} /><stop offset=".56" stopColor={colours[0]} /><stop offset="1" stopColor={colours[1]} /></linearGradient></defs>
      <g fill="none" stroke={`url(#hair-${id})`} strokeLinecap="round">{lines.map((d, i) => <path key={i} d={d} strokeWidth={i % 3 ? 2.4 : 1.4} opacity={i % 4 ? 1 : 0.75} />)}</g>
      <rect x="50" y="8" width="60" height="13" rx="4" fill="var(--wine)" />
    </svg>
  );
}

const field = cn("h-14 w-full rounded-[14px] border-2 border-[var(--wine)]/20 bg-white/70 px-4 text-[17px] text-[var(--plum)] transition-colors hover:border-[var(--wine)]/45", focus);

function Booking({ service, onService, length, onLength }: { service: string; onService: (id: string) => void; length: number; onLength: (n: number) => void }) {
  const [sent, setSent] = useState(false);
  const chosen = PRICES.find((p) => p.id === service) ?? PRICES[0];
  return (
    <section id="book" className="scroll-mt-16 py-20 md:py-32">
      <div className={cn(wrap, "grid gap-12 lg:grid-cols-[1fr_1.25fr] lg:gap-24")}>
        <div>
          <h2 className={cn(title, "max-w-[6em]")}>Save me a chair</h2>
          <p className="mt-7 max-w-[24em] text-[18px] leading-relaxed text-[var(--soft)]">27 Mirror Passage, through the green door. Tuesday to Sunday, 9:00 to 19:00, and until 21:00 on Thursdays.</p>
          <p className="mt-4 max-w-[24em] text-[18px] leading-relaxed text-[var(--soft)]">Bring a photo if you have one. A photo of hair you hated works too.</p>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); setSent(true); }} onChange={() => setSent(false)} className="grid gap-6 sm:grid-cols-2">
          <div className="grid gap-2 text-[16px] font-semibold sm:col-span-2"><p>Hair length</p><LengthPicker length={length} onLength={(n) => { onLength(n); setSent(false); }} /></div>
          <label className="grid gap-2 text-[16px] font-semibold">Service
            <select name="service" value={chosen.id} onChange={(e) => onService(e.target.value)} className={cn(field, "font-normal")}>{PRICES.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
          </label>
          <label className="grid gap-2 text-[16px] font-semibold">Stylist
            <select name="stylist" className={cn(field, "font-normal")}><option>Whoever suits my hair</option>{TEAM.map((t) => <option key={t.name}>{t.name}</option>)}</select>
          </label>
          <label className="grid gap-2 text-[16px] font-semibold">Date<input type="date" name="date" required className={cn(field, "font-normal")} /></label>
          <label className="grid gap-2 text-[16px] font-semibold">Phone<input type="tel" name="phone" required autoComplete="tel" className={cn(field, "font-normal")} /></label>
          <div className="flex flex-col gap-5 pt-2 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-baseline gap-3"><span className={cn(display, "text-[48px] leading-none tabular-nums")}>€{chosen.from[length]}</span><span className="text-[16px] text-[var(--soft)]">{chosen.time}</span></p>
            <button type="submit" className={cn(button, "h-14 px-9 text-[17px]")}>Book this chair</button>
          </div>
          <p role="status" className="min-h-6 text-[16px] text-[var(--soft)] sm:col-span-2">{sent ? "This is a preview, so nothing was sent. Connect the form to your booking system to take real appointments." : ""}</p>
        </form>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="overflow-hidden bg-[var(--plum)] pt-14 text-[#fdeee7]">
      <div className={cn(wrap, "flex flex-col gap-8 text-[17px] md:flex-row md:justify-between")}>
        <p className="max-w-[24em] leading-relaxed text-[#fdeee7]/80">Ondée is a made-up salon. Swap the names, prices and hours for your own.</p>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-8 gap-y-2 font-semibold">
          {[...LINKS, { href: "#book", label: "Book" }].map((l) => <a key={l.href} href={l.href} className={cn("py-1.5 underline-offset-[7px] hover:underline", focus)}>{l.label}</a>)}
        </nav>
      </div>
      <p aria-hidden className={cn(display, "mt-8 select-none pb-[0.1em] text-center text-[29vw] leading-[1] text-[var(--rose)]")}>Ondée</p>
    </footer>
  );
}
