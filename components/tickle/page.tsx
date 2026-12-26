"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { Film, type FilmContext } from "@/components/cinema/film";
import { PhoneMenu } from "@/components/cinema/menu";
import { usePast } from "@/components/cinema/use-past";
import { ASSETS } from "@/lib/tickle/assets";
import { CASE_PRICE, CASE_SIZE, FLAVOURS, INSIDE, LINKS, SHOPS } from "@/lib/tickle/data";

/** three.js loads only when the film starts, so the words and the first picture never wait for it. */
const mount = (ctx: FilmContext) => import("./film").then((m) => m.mountTickle(ctx));

const focus = "outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--milk)]";
const button = cn("inline-flex h-[52px] items-center justify-center rounded-full bg-[var(--ink)] px-7 text-[17px] font-semibold text-[var(--milk)] transition-colors duration-200 hover:bg-[#6d0a26]", focus);
const display = "font-[family-name:var(--font-bagel)] font-normal tracking-[-0.03em]";
const title = cn(display, "text-balance text-[clamp(3rem,7.4vw,7.2rem)] leading-[0.88]");
const wrap = "mx-auto max-w-[1440px] px-5 md:px-10";

/** How a flavour count reads: "4 lime". */
const mix = (cans: number[]) => FLAVOURS.map((f, i) => ({ ...f, n: cans.filter((c) => c === i).length })).filter((f) => f.n);

export function TicklePage() {
  const [cans, setCans] = useState(() => Array.from({ length: CASE_SIZE }, (_, i) => i % 3));
  return (
    <div className="bg-[var(--milk)] font-[family-name:var(--font-onest)] text-[var(--ink)] antialiased [--ink:#3a0518] [--lime:#bfe534] [--milk:#fff4e6] [--orange:#ff6a2b] [--pink:#ff7f9e] selection:bg-[var(--ink)] selection:text-[var(--milk)]">
      <Nav />
      <main>
        <Film mount={mount} poster={`${ASSETS}/poster.webp`} screens={14} className="bg-[#ff6a2b] text-[var(--ink)]">
          <Words />
        </Film>
        <Case cans={cans} setCans={setCans} />
        <Inside />
        <Shops />
        <Order cans={cans} />
      </main>
      <Footer />
    </div>
  );
}

const JIGGLE = ["-rotate-3 translate-y-[3%]", "rotate-[4deg] -translate-y-[5%]", "-rotate-[4deg] translate-y-[4%]", "rotate-3 -translate-y-[4%]", "-rotate-[5deg] translate-y-[5%]", "rotate-[3deg]"];
/** The name, with every letter a little out of line. It is the same wordmark that is printed on the cans. */
function Wordmark({ className }: { className?: string }) {
  return <span className={cn(display, "inline-flex leading-none", className)}>{[..."Tickle"].map((l, i) => <span key={i} aria-hidden className={cn("inline-block", JIGGLE[i])}>{l}</span>)}<span className="sr-only">Tickle</span></span>;
}

function Nav() {
  const solid = usePast("case");
  return (
    <header className={cn("fixed inset-x-0 top-0 z-50 transition-colors duration-300", solid && "bg-[var(--milk)]")}>
      <div className="mx-auto flex h-[76px] max-w-[1520px] items-center justify-between px-5 md:px-10">
        <a href="#top" aria-label="Tickle, back to the top" className={cn("rounded-md", focus)}><Wordmark className="text-[32px]" /></a>
        <nav aria-label="Main" className="hidden items-center gap-9 text-[17px] font-medium md:flex">
          {LINKS.map((l) => <a key={l.href} href={l.href} className={cn("rounded-md py-2 decoration-2 underline-offset-[7px] hover:underline", focus)}>{l.label}</a>)}
        </nav>
        <a href="#order" className={cn(button, "hidden h-11 px-6 md:inline-flex")}>Order a case</a>
        <PhoneMenu links={LINKS} action={{ href: "#order", label: "Order a case" }} className="-mr-2" panelClassName={cn("bg-[var(--lime)] text-[var(--ink)]", display)} actionClassName={cn(button, "h-14 font-[family-name:var(--font-onest)] tracking-normal")} />
      </div>
    </header>
  );
}

const small = "absolute inset-x-5 bottom-8 flex items-end justify-between gap-6 md:inset-x-10 md:bottom-10";
const line = `max-w-[13em] text-balance text-[20px] font-medium leading-snug md:text-[26px]`;

/** The giant words are drawn behind the can, so here they are only for screen readers. */
function Words() {
  return (
    <div className="absolute inset-0">
      <h1 id="top" className="sr-only">Tickle, soda with too many bubbles</h1>
      <div data-beat="-0.1,-0.01,0.075,0.105" className="absolute inset-0">
        <div className={small}><p data-lines className={line}>Pressed fruit, spring water, too many bubbles.</p></div>
      </div>
      {FLAVOURS.map((f, i) => (
        <div key={f.id} data-beat={["0.125,0.155,0.205,0.235", "0.265,0.295,0.345,0.375", "0.405,0.435,0.485,0.515"][i]} className="absolute inset-0">
          <div className={small}>
            <div><h2 className="sr-only">{f.name}</h2><p data-lines className={line}>{f.text}</p></div>
            <p data-rise className={cn(display, "shrink-0 text-right text-[30px] leading-[0.95] md:text-[44px]")}>{f.sugar}<span className="mt-1 block font-[family-name:var(--font-onest)] text-[17px] font-medium tracking-normal">sugar</span></p>
          </div>
        </div>
      ))}
      <div data-beat="0.64,0.67,0.715,0.745" className="absolute inset-0 text-[var(--milk)]">
        <div data-shade aria-hidden className="absolute inset-0 bg-[linear-gradient(to_top,rgba(90,3,28,.85),transparent_34%)]" />
        <div className={small}><p data-lines className={line}>Mostly in the nose, sometimes behind the ears.</p></div>
      </div>
      <div data-beat="0.93,0.965" className="absolute inset-0">
        <div className={cn(small, "justify-center md:justify-center")}><div data-rise><a href="#case" className={cn(button, "h-14 px-8 text-[18px]")}>Fill a case</a></div></div>
      </div>
    </div>
  );
}

/** Twelve cans seen from above. Press one and it becomes the next flavour. */
function Case({ cans, setCans }: { cans: number[]; setCans: (c: number[]) => void }) {
  return (
    <section id="case" className="scroll-mt-16 py-20 md:py-28">
      <div className={cn(wrap, "grid items-center gap-12 lg:grid-cols-[1fr_1.35fr] lg:gap-20")}>
        <div>
          <h2 className={title}>Fill a case</h2>
          <p className="mt-6 max-w-[24em] text-[19px] leading-relaxed">Twelve cans, any mix. Press a can to change its flavour, or fill the lot with one.</p>
          <div className="mt-7 flex flex-wrap gap-2">
            {FLAVOURS.map((f, i) => (
              <button key={f.id} type="button" onClick={() => setCans(cans.map(() => i))} className={cn("h-12 rounded-full px-5 text-[17px] font-semibold transition-transform duration-300 hover:-rotate-2", focus)} style={{ background: f.back }}>All {f.short.toLowerCase()}</button>
            ))}
            <button type="button" onClick={() => setCans(cans.map((_, i) => i % 3))} className={cn("h-12 rounded-full px-5 text-[17px] font-semibold ring-2 ring-inset ring-[var(--ink)] transition-transform duration-300 hover:rotate-2", focus)}>Mixed</button>
          </div>
          <div className="mt-10 flex items-center gap-6">
            <span className={cn(display, "text-[64px] leading-none")}>{CASE_PRICE}</span>
            <a href="#order" className={button}>Order this case</a>
          </div>
          <p aria-live="polite" className="mt-5 text-[17px]">{mix(cans).map((f) => `${f.n} ${f.name.toLowerCase()}`).join(", ")}</p>
        </div>
        <ul className="grid grid-cols-3 gap-[2.5%] rounded-[28px] bg-[#e7b888] p-[3.5%] shadow-[inset_0_0_0_10px_#d39f6b,inset_0_18px_40px_rgba(90,40,0,.35)] sm:grid-cols-4">
          {cans.map((c, i) => (
            <li key={i}>
              <button type="button" onClick={() => setCans(cans.map((v, n) => (n === i ? (v + 1) % 3 : v)))} aria-label={`Can ${i + 1}, ${FLAVOURS[c].name}. Press to change.`} className={cn("block w-full rounded-full transition-transform duration-300 ease-out hover:scale-[1.04] active:scale-95", focus)}>
                <Lid flavour={FLAVOURS[c]} turn={(i * 47) % 360} />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** A can from above: coloured shoulder, steel rim, lid and ring pull. */
function Lid({ flavour, turn }: { flavour: (typeof FLAVOURS)[number]; turn: number }) {
  return (
    <svg viewBox="0 0 200 200" aria-hidden className="block w-full drop-shadow-[0_10px_8px_rgba(80,35,0,.35)]">
      <defs>
        <linearGradient id="steel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" /><stop offset=".35" stopColor="#c9cbd1" /><stop offset=".55" stopColor="#f4f5f7" /><stop offset="1" stopColor="#a7a9b1" /></linearGradient>
        <linearGradient id="dish" x1="1" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#fbfbfc" /><stop offset=".5" stopColor="#c4c6cd" /><stop offset="1" stopColor="#ecedf0" /></linearGradient>
        <radialGradient id="shoulder" cx=".36" cy=".3" r=".8"><stop offset="0" stopColor="#fff" stopOpacity=".55" /><stop offset=".5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#200" stopOpacity=".35" /></radialGradient>
      </defs>
      <circle cx="100" cy="100" r="97" className="transition-[fill] duration-300" fill={flavour.can} />
      <circle cx="100" cy="100" r="97" fill="url(#shoulder)" />
      <circle cx="100" cy="100" r="82" fill="url(#steel)" />
      <circle cx="100" cy="100" r="75" fill="#8d9098" />
      <circle cx="100" cy="100" r="71" fill="url(#dish)" />
      <g transform={`rotate(${turn} 100 100)`}>
        <path d="M100 42c17 0 25 10 25 23s-10 21-25 21-25-8-25-21 8-23 25-23Z" fill="none" stroke="#9a9ca4" strokeWidth="2.4" />
        <path fillRule="evenodd" d="M100 78c14 0 21 9 21 25 0 20-6 39-21 39s-21-19-21-39c0-16 7-25 21-25Zm0 30c-8 0-12 5-12 12 0 8 4 14 12 14s12-6 12-14c0-7-4-12-12-12Z" className="transition-[fill] duration-300" fill={flavour.back} stroke="rgba(40,0,10,.35)" strokeWidth="1.5" />
        <circle cx="100" cy="92" r="6" fill="url(#steel)" stroke="#8d9098" strokeWidth="1" />
      </g>
    </svg>
  );
}

function Inside() {
  return (
    <section id="inside" className="scroll-mt-16 overflow-hidden bg-[var(--pink)] py-20 md:py-28">
      <div className={wrap}>
        <h2 className={title}>Five things in it</h2>
        <ul className="mt-12 md:mt-16">
          {INSIDE.map((x) => (
            <li key={x.name} className="group grid gap-x-10 gap-y-1 border-t-[3px] border-[var(--ink)] py-5 last:border-b-[3px] md:grid-cols-[1.05fr_1fr_1fr] md:items-baseline md:py-6">
              <span className={cn(display, "origin-left text-[clamp(2.6rem,5.2vw,5rem)] leading-[0.95] transition-transform duration-500 ease-out group-hover:-rotate-1 group-hover:scale-[1.03]")}>{x.amount}</span>
              <span className="text-[24px] font-semibold md:text-[30px]">{x.name}</span>
              <span className="text-[18px] leading-relaxed">{x.text}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Shops() {
  return (
    <section id="shops" className="scroll-mt-16 bg-[var(--lime)] py-20 md:py-28">
      <div className={cn(wrap, "grid gap-12 lg:grid-cols-[1fr_1.35fr] lg:gap-20")}>
        <h2 className={title}>In a fridge near you</h2>
        <div className="grid gap-10 sm:grid-cols-3">
          {SHOPS.map((s) => (
            <div key={s.city}>
              <h3 className={cn(display, "text-[38px] leading-none")}>{s.city}</h3>
              <ul className="mt-4 text-[18px] leading-[1.9]">{s.places.map((p) => <li key={p}>{p}</li>)}</ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

const field = cn("h-14 w-full rounded-2xl border-2 border-[var(--ink)]/25 bg-white px-4 text-[18px] font-normal text-[var(--ink)] transition-colors [color-scheme:light] hover:border-[var(--ink)]/50", focus);

function Order({ cans }: { cans: number[] }) {
  const [sent, setSent] = useState(false);
  const label = "grid gap-2 text-[17px] font-semibold";
  return (
    <section id="order" className="scroll-mt-16 py-20 md:py-28">
      <div className={cn(wrap, "grid gap-12 lg:grid-cols-[1fr_1.35fr] lg:gap-20")}>
        <div>
          <h2 className={title}>Send it cold</h2>
          <p className="mt-6 max-w-[24em] text-[19px] leading-relaxed">We can’t, sorry. But it arrives in two days and your fridge does the rest.</p>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); setSent(true); }} onChange={() => setSent(false)} className="grid content-start gap-6 sm:grid-cols-2">
          <div className="flex flex-wrap items-center justify-between gap-4 sm:col-span-2">
            <p className="text-[18px]"><b className="font-semibold">One case, {CASE_PRICE}.</b> {mix(cans).map((f) => `${f.n} ${f.name.toLowerCase()}`).join(", ")}</p>
            <a href="#case" className={cn("rounded text-[17px] font-semibold underline underline-offset-4", focus)}>Change the mix</a>
          </div>
          <label className={label}>Name<input name="name" required autoComplete="name" className={field} /></label>
          <label className={label}>Email<input type="email" name="email" required autoComplete="email" className={field} /></label>
          <label className={cn(label, "sm:col-span-2")}>Address<input name="address" required autoComplete="street-address" className={field} /></label>
          <label className="flex min-h-11 items-center gap-3 text-[17px] sm:col-span-2"><input type="checkbox" name="monthly" className={cn("size-6 accent-[var(--ink)] [color-scheme:light]", focus)} />Send the same case every month</label>
          <button type="submit" className={cn(button, "h-14 text-[18px] sm:col-span-2")}>Order for {CASE_PRICE}</button>
          <p role="status" className="min-h-7 text-[17px] sm:col-span-2">{sent ? "This is a preview, so nothing was sent. Connect the form to your shop to take real orders." : ""}</p>
        </form>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="overflow-hidden bg-[var(--orange)] pt-16 md:pt-20">
      <div className={cn(wrap, "flex flex-col gap-8 text-[18px] md:flex-row md:items-start md:justify-between")}>
        <p className="max-w-[26em] leading-relaxed">Tickle is a made-up soda. Swap the flavours, prices and words for your own.</p>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-8 gap-y-2">
          {[...LINKS, { href: "#order", label: "Order" }].map((l) => <a key={l.href} href={l.href} className={cn("rounded-md py-1.5 decoration-2 underline-offset-[7px] hover:underline", focus)}>{l.label}</a>)}
        </nav>
      </div>
      <p aria-hidden className={cn(display, "mt-14 flex select-none justify-center whitespace-nowrap pb-[3vw] text-[35vw] leading-[0.95] text-[var(--milk)]")}>
        {[..."Tickle"].map((l, i) => <span key={i} className={cn("inline-block transition-transform duration-500 ease-[cubic-bezier(.3,2.4,.5,1)] hover:-translate-y-[9%] hover:rotate-6", JIGGLE[i])}>{l}</span>)}
      </p>
    </footer>
  );
}
