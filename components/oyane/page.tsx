"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { Film, type FilmContext } from "@/components/cinema/film";
import { PhoneMenu } from "@/components/cinema/menu";
import { usePast } from "@/components/cinema/use-past";
import { ASSETS } from "@/lib/oyane/assets";
import { LINKS, PIECES, PLAN, type Piece } from "@/lib/oyane/data";

/** three.js loads only when the film starts, so the words and the first picture never wait for it. */
const mount = (ctx: FilmContext) => import("./film").then((m) => m.mountOyane(ctx));

const focus = "outline-none focus-visible:ring-2 focus-visible:ring-current focus-visible:ring-offset-4 focus-visible:ring-offset-transparent";
const button = cn("inline-flex h-12 items-center justify-center bg-[var(--wine)] px-7 text-[17px] font-medium text-[#fbeae6] transition-colors duration-200 hover:bg-[#7a1a30] disabled:cursor-not-allowed disabled:bg-[#8d6f70]", focus);
const display = "font-[family-name:var(--font-viaoda)] font-normal";
const wrap = "mx-auto max-w-[1480px] px-5 md:px-10";
const title = cn(display, "text-[clamp(2.9rem,6.6vw,6.8rem)] leading-[1.02]");

type Line = { piece: Piece; size: string };

export function OyanePage() {
  const [bag, setBag] = useState<Line[]>([]);
  return (
    <div data-site className="bg-[var(--blush)] font-[family-name:var(--font-jost)] text-[var(--ink)] antialiased [color-scheme:light] [--blush:#eedcd8] [--ink:#211216] [--rose:#b14653] [--soft:#6b4c50] [--wine:#540d1e] selection:bg-[var(--wine)] selection:text-[#fbeae6]">
      <Nav count={bag.length} />
      <main>
        <Film mount={mount} poster={`${ASSETS}/poster.webp`} screens={14} className="bg-[#3d0813] text-[#f3c9c3]">
          <Words />
        </Film>
        <Pieces add={(l) => setBag((b) => [...b, l])} />
        <Cloth />
        <Pictures />
        <Order bag={bag} drop={(i) => setBag((b) => b.filter((_, n) => n !== i))} />
      </main>
      <Footer />
    </div>
  );
}

function Nav({ count }: { count: number }) {
  const solid = usePast("pieces");
  return (
    <header className={cn("fixed inset-x-0 top-0 z-50 transition-colors duration-300", solid ? "bg-[var(--blush)] text-[var(--ink)]" : "text-[#fbeae6]")}>
      <div className="mx-auto flex h-[80px] max-w-[1560px] items-center justify-between px-5 md:px-10">
        <a href="#top" className={cn(display, "text-[34px] leading-none", focus)}>Oyane</a>
        <nav aria-label="Main" className="hidden items-center gap-9 text-[18px] md:flex">
          {LINKS.map((l) => <a key={l.href} href={l.href} className={cn("py-2 underline-offset-[7px] hover:underline", focus)}>{l.label}</a>)}
        </nav>
        <a href="#order" className={cn("hidden py-2 text-[18px] underline-offset-[7px] hover:underline md:block", focus)}>Bag <span className="tabular-nums" aria-live="polite">{count}</span></a>
        <PhoneMenu links={LINKS} action={{ href: "#order", label: `Bag, ${count}` }} className="-mr-2" panelClassName={cn("bg-[var(--wine)] text-[#fbeae6]", display)} actionClassName="flex h-14 items-center justify-center bg-[#fbeae6] font-[family-name:var(--font-jost)] text-[18px] font-medium text-[var(--wine)]" />
      </div>
    </header>
  );
}

const big = cn(display, "text-[clamp(3.6rem,9.4vw,10rem)] leading-[0.95]");
const mid = cn(display, "text-[clamp(3.2rem,7vw,7.4rem)] leading-[0.98]");
const note = "mt-5 max-w-[21em] text-[19px] leading-relaxed md:text-[21px]";

/** Everything written over the film. The numbers are film time, from 0 to 1. */
function Words() {
  const at = "isolate absolute inset-x-5 bottom-24 md:inset-x-10 md:bottom-12";
  const shade = <div data-shade aria-hidden className="absolute -inset-x-5 -bottom-24 -top-28 -z-10 bg-[linear-gradient(0deg,rgb(30_6_12/0.7),rgb(30_6_12/0.35)_60%,transparent)] md:hidden" />;
  return (
    <div className="absolute inset-0 text-[#fbeae6]">
      <div aria-hidden className="absolute inset-x-0 top-0 h-32 bg-[linear-gradient(rgb(30_6_12/0.5),transparent)]" />
      <div data-beat="-0.1,-0.01,0.06,0.1" className={at}>
        <h1 id="top" data-lines className={cn(big, "max-w-[6em]")}>Cut from one&nbsp;cloth</h1>
        <p data-rise className={note}>Nine metres of silk, five pieces, and almost nothing on the floor.</p>
      </div>
      <div data-beat="0.235,0.27,0.35,0.38" className={at}>
        {shade}
        <h2 data-lines className={cn(mid, "max-w-[6em]")}>The slip, on the&nbsp;bias</h2>
        <p data-rise className={note}>Turned forty-five degrees before it is cut, so it moves a moment after you do.</p>
      </div>
      <div data-beat="0.525,0.555,0.615,0.645" className={cn(at, "md:text-[var(--wine)]")}>
        {shade}
        <h2 data-lines className={cn(mid, "max-w-[5em]")}>Sixty pleats, by&nbsp;hand</h2>
        <p data-rise className={note}>One afternoon of folding. The iron only comes at the end.</p>
      </div>
      <div data-beat="0.775,0.8,0.83,0.855" className={at}>
        {shade}
        <h2 data-lines className={cn(mid, "max-w-[5em]")}>One long line of&nbsp;ivory</h2>
      </div>
      <div data-beat="0.925,0.96" className={cn(at, "flex flex-col items-start")}>
        {shade}
        <h2 data-lines className={cn(mid, "max-w-[4em]")}>All one wardrobe</h2>
        <a data-rise href="#pieces" className={cn(button, "mt-7 h-14 bg-[#fbeae6] px-9 text-[18px] text-[var(--wine)] hover:bg-white")}>See the pieces</a>
      </div>
    </div>
  );
}

/** One cut-out from the picture sheets. */
function Cut({ piece, className }: { piece: Pick<Piece, "sheet" | "cell">; className?: string }) {
  return <div aria-hidden className={cn("aspect-square bg-[length:300%_200%] bg-no-repeat", className)} style={{ backgroundImage: `url(${ASSETS}/sheet${piece.sheet}.webp)`, backgroundPosition: `${(piece.cell % 3) * 50}% ${Math.floor(piece.cell / 3) * 100}%` }} />;
}

const TONES: Record<string, string> = { Bordeaux: "#dcb8b4", Ivory: "#b9868a", Rose: "#f6e6dd", Ink: "#d99b9b" };

function Pieces({ add }: { add: (l: Line) => void }) {
  return (
    <section id="pieces" className="scroll-mt-16 py-20 md:py-28">
      <div className={wrap}>
        <h2 className={cn(title, "max-w-[8em]")}>Nine pieces that know each&nbsp;other</h2>
        <ul className="mt-12 grid grid-cols-2 gap-x-3 gap-y-10 md:mt-16 md:grid-cols-12 md:gap-x-5 md:gap-y-14">
          {PIECES.map((p, i) => <Item key={p.id} piece={p} add={add} className={["md:col-span-5", "md:col-span-4", "md:col-span-3", "md:col-span-3", "md:col-span-4", "md:col-span-5", "md:col-span-4", "md:col-span-5", "md:col-span-3"][i]} />)}
        </ul>
      </div>
    </section>
  );
}

function Item({ piece, add, className }: { piece: Piece; add: (l: Line) => void; className?: string }) {
  const [size, setSize] = useState<string>();
  const [added, setAdded] = useState(false);
  return (
    <li className={cn("group flex flex-col", className)}>
      <div className="relative h-[58vw] overflow-hidden md:h-[clamp(340px,33vw,520px)]" style={{ background: TONES[piece.cloth.split(" ")[0]] }}>
        <Cut piece={piece} className="absolute left-1/2 top-[3%] h-[94%] -translate-x-1/2 transition-transform duration-700 ease-out group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100" />
      </div>
      <div className="mt-4 flex flex-wrap items-baseline justify-between gap-x-4">
        <h3 className="text-[19px] font-medium md:text-[21px]">{piece.name}</h3>
        <p className="text-[19px] tabular-nums md:text-[21px]">€{piece.price}</p>
      </div>
      <p className="text-[17px] text-[var(--soft)]">{piece.cloth}</p>
      <fieldset className="mt-3">
        <legend className="sr-only">Size of the {piece.name.toLowerCase()}</legend>
        <div className="-mx-1 flex flex-wrap">
          {["34", "36", "38", "40", "42"].map((s) => {
            const has = piece.sizes.includes(s);
            return (
              <label key={s} className={cn("relative grid h-11 min-w-10 cursor-pointer place-items-center px-1 text-[17px] tabular-nums has-focus-visible:ring-2 has-focus-visible:ring-[var(--wine)]", !has && "cursor-not-allowed text-[#a88a8b] line-through", size === s && "font-medium underline decoration-2 underline-offset-[6px]")}>
                <input type="radio" name={`size-${piece.id}`} value={s} disabled={!has} checked={size === s} onChange={() => { setSize(s); setAdded(false); }} className="absolute inset-0 cursor-[inherit] opacity-0" />{s}
              </label>
            );
          })}
        </div>
      </fieldset>
      <button type="button" disabled={!size} onClick={() => { if (size) { add({ piece, size }); setAdded(true); } }} className={cn(button, "mt-2 w-full px-3")}>{added ? "In your bag" : size ? `Add size ${size}` : "Choose a size"}</button>
    </li>
  );
}

/** The cutting plan: pick a garment and see which parts of the nine metres it is made from. */
function Cloth() {
  const [on, setOn] = useState<string>("slip");
  const now = PLAN.find((p) => p.of === on)!;
  return (
    <section id="cloth" className="scroll-mt-16 bg-[var(--wine)] py-20 text-[#fbeae6] md:py-28">
      <div className={wrap}>
        <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr] lg:items-end">
          <h2 className={cn(title, "max-w-[7em]")}>Where nine metres&nbsp;go</h2>
          <p className="max-w-[30em] text-[19px] leading-relaxed text-[#eec6c0] lg:justify-self-end">This is our real cutting plan. The parts lock into each other, and the strip at the end becomes a scarf. Choose a piece to find it in the cloth.</p>
        </div>
        <div className="mt-12 overflow-x-auto md:mt-16">
          <svg viewBox="-6 -4 492 146" className="min-w-[760px] w-full" role="img" aria-label={`Cutting plan. ${now.name} uses ${now.metres} metres.`}>
            <rect x="-6" y="-2" width="492" height="142" fill="#8f2438" />
            {Array.from({ length: 47 }, (_, i) => <path key={i} d={`M${-2 + i * 10.4} -2v${i % 5 ? 2 : 4}`} stroke="#fbeae6" strokeWidth=".5" opacity=".7" />)}
            {PLAN.map((p) => p.d.map((d) => (
              <path key={d} d={d} onClick={() => setOn(p.of)} strokeWidth=".9" strokeLinejoin="round" strokeDasharray={p.of === on ? "0" : "3 2"} className="cursor-pointer transition-[fill,stroke] duration-500" fill={p.of === on ? "#fbeae6" : "#8f2438"} stroke={p.of === on ? "#fbeae6" : "#f0b9b4"} />
            )))}
          </svg>
        </div>
        <div className="mt-8 flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <div className="flex flex-wrap gap-x-7 gap-y-1" role="group" aria-label="Pieces in the plan">
            {PLAN.map((p) => <button key={p.of} type="button" aria-pressed={p.of === on} onClick={() => setOn(p.of)} className={cn("min-h-11 text-left text-[19px] underline-offset-[7px] hover:underline", focus, p.of === on ? "underline decoration-2" : "text-[#eec6c0]")}>{p.name}</button>)}
          </div>
          <p className={cn(display, "shrink-0 text-[clamp(3rem,5vw,5rem)] leading-none")} aria-live="polite">{now.metres.toFixed(1)} metres</p>
        </div>
      </div>
    </section>
  );
}

function Pictures() {
  return (
    <section className="py-20 md:py-28">
      <div className={cn(wrap, "grid gap-12 md:grid-cols-12 md:gap-5")}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`${ASSETS}/field.webp`} alt="A person seen from behind in a long bordeaux dress, a silk scarf flying in the wind on a salt flat" loading="lazy" className="w-full md:col-span-7" />
        <div className="flex flex-col justify-between gap-12 md:col-span-5 md:pl-8">
          <div>
            <h2 className={cn(display, "text-[clamp(2.6rem,4.2vw,4.4rem)] leading-[1.04]")}>We sew it when you order&nbsp;it</h2>
            <p className="mt-6 max-w-[27em] text-[19px] leading-relaxed text-[var(--soft)]">No warehouse, no sale season. Four people in one room, about twelve days from your order to your door. If a seam gives up, send it back and we mend it for free.</p>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${ASSETS}/stairs.webp`} alt="The ivory belted coat from behind, on wide stone stairs, with a rose scarf" loading="lazy" className="w-full md:max-w-[440px]" />
        </div>
      </div>
    </section>
  );
}

const field = "h-14 w-full border border-[#9d7376] bg-[#fbf3f1] px-4 text-[18px] text-[var(--ink)] outline-none transition-colors hover:border-[var(--ink)] focus-visible:border-[var(--wine)] focus-visible:ring-2 focus-visible:ring-[var(--wine)]";

function Order({ bag, drop }: { bag: Line[]; drop: (i: number) => void }) {
  const [sent, setSent] = useState(false);
  return (
    <section id="order" className="scroll-mt-16 bg-[#d9a7a4] py-20 md:py-28">
      <div className={cn(wrap, "grid gap-12 lg:grid-cols-2 lg:gap-24")}>
        <div>
          <h2 className={title}>Your bag</h2>
          {bag.length === 0 ? <p className="mt-6 max-w-[24em] text-[19px] leading-relaxed">Nothing in it yet. Pick a size on any piece and it lands here. <a href="#pieces" className={cn("font-medium underline underline-offset-[6px]", focus)}>Back to the pieces</a></p> : (
            <ul className="mt-8 border-t border-[var(--ink)]/40">
              {bag.map((l, i) => (
                <li key={i} className="grid grid-cols-[72px_1fr_auto] items-center gap-4 border-b border-[var(--ink)]/40 py-3">
                  <Cut piece={l.piece} className="h-[72px]" />
                  <p className="text-[19px]"><span className="font-medium">{l.piece.name}</span><br />Size {l.size}</p>
                  <p className="text-right text-[19px] tabular-nums">€{l.piece.price}<br /><button type="button" onClick={() => drop(i)} aria-label={`Remove ${l.piece.name}, size ${l.size}`} className={cn("min-h-8 text-[17px] underline underline-offset-4", focus)}>Remove</button></p>
                </li>
              ))}
            </ul>
          )}
        </div>
        <form onSubmit={(e) => { e.preventDefault(); setSent(true); }} onChange={() => setSent(false)} className="grid content-start gap-5 text-[18px] font-medium sm:grid-cols-2">
          <label className="grid gap-2">Name<input name="name" required autoComplete="name" className={field} /></label>
          <label className="grid gap-2">Email<input name="email" type="email" required autoComplete="email" className={field} /></label>
          <label className="grid gap-2 sm:col-span-2">Anything we should know about the fit<input name="fit" className={field} /></label>
          <p className="flex items-baseline justify-between border-t border-[var(--ink)]/40 pt-5 sm:col-span-2"><span>Total</span><span className="text-[32px] tabular-nums">€{bag.reduce((s, l) => s + l.piece.price, 0).toLocaleString("en")}</span></p>
          <button type="submit" disabled={!bag.length} className={cn(button, "h-14 text-[18px] sm:col-span-2")}>Ask us to make it</button>
          <p role="status" className="min-h-6 font-normal sm:col-span-2">{sent ? "This is a preview, so nothing was ordered. Connect the form to your own shop." : ""}</p>
        </form>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="overflow-hidden bg-[var(--ink)] pt-14 text-[#f0d9d5]">
      <div className={cn(wrap, "flex flex-col gap-8 text-[18px] md:flex-row md:justify-between")}>
        <p className="max-w-[28em] leading-relaxed">Oyane is a made-up fashion house. Swap in your own pieces, prices and cutting plan.</p>
        <nav aria-label="Footer" className="flex flex-wrap content-start gap-x-8 gap-y-2">
          {LINKS.map((l) => <a key={l.href} href={l.href} className={cn("py-1.5 underline-offset-[7px] hover:underline", focus)}>{l.label}</a>)}
        </nav>
      </div>
      <p aria-hidden className={cn(display, "mt-6 select-none whitespace-nowrap text-center text-[33vw] leading-[1.12] text-[var(--rose)]")}>Oyane</p>
    </footer>
  );
}
