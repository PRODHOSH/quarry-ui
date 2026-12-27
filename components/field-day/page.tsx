"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { Film, type FilmContext } from "@/components/cinema/film";
import { PhoneMenu } from "@/components/cinema/menu";
import { usePast } from "@/components/cinema/use-past";
import { ASSETS } from "@/lib/field-day/assets";
import { CARE, euros, FRIDAYS, LINKS, MOST, STARTER, STEMS, WRAPPING, type StemId } from "@/lib/field-day/data";

/** three.js loads only when the film starts, so the words and the first picture never wait for it. */
const mount = (ctx: FilmContext) => import("./film").then((m) => m.mountFieldDay(ctx));

const focus = "outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--blue)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--cream)]";
const button = cn("inline-flex h-[52px] items-center justify-center rounded-full bg-[var(--leaf)] px-7 text-[17px] font-semibold text-white transition-colors duration-200 hover:bg-[#1a6a48]", focus);
const display = "font-[family-name:var(--font-rammetto)] font-normal tracking-[-0.02em]";
const title = cn(display, "text-balance text-[clamp(2.4rem,5.6vw,5.4rem)] leading-[0.98]");
const wrap = "mx-auto max-w-[1440px] px-5 md:px-10";

/** What the visitor wants to order. "own" is the bunch they put together themselves. */
type Choice = "own" | (typeof FRIDAYS)[number]["id"];

export function FieldDayPage() {
  const [bunch, setBunch] = useState<StemId[]>(STARTER);
  const [choice, setChoice] = useState<Choice>("own");
  return (
    <div className="bg-[var(--cream)] font-[family-name:var(--font-albert)] text-[var(--leaf)] antialiased [--berry:#b3132b] [--blue:#2340b8] [--cream:#fff6e0] [--leaf:#0f4c33] [--pink:#ffb9b0] [--sun:#ffd02e] selection:bg-[var(--berry)] selection:text-white">
      <Nav />
      <main>
        <Film mount={mount} poster={`${ASSETS}/poster.webp`} screens={12} className="bg-[#ffd9a6] text-[var(--berry)]">
          <Words />
        </Film>
        <Build bunch={bunch} setBunch={setBunch} onOrder={() => setChoice("own")} />
        <Fridays onPick={setChoice} />
        <Care />
        <Order bunch={bunch} choice={choice} onPick={setChoice} />
      </main>
      <Footer />
    </div>
  );
}

function Logo() {
  return <span className={cn(display, "text-[23px] leading-none")}>Field Day</span>;
}

function Nav() {
  const solid = usePast("build");
  return (
    <header className={cn("fixed inset-x-0 top-0 z-50 transition-colors duration-300", solid && "bg-[var(--cream)]")}>
      <div className="mx-auto flex h-[76px] max-w-[1520px] items-center justify-between px-5 md:px-10">
        <a href="#top" aria-label="Field Day Flowers, back to the top" className={cn("rounded-md", focus)}><Logo /></a>
        <nav aria-label="Main" className="hidden items-center gap-9 text-[17px] font-medium md:flex">
          {LINKS.map((l) => <a key={l.href} href={l.href} className={cn("rounded-md py-2 decoration-2 underline-offset-[7px] hover:underline", focus)}>{l.label}</a>)}
        </nav>
        <a href="#order" className={cn(button, "hidden h-11 px-6 md:inline-flex")}>Order flowers</a>
        <PhoneMenu links={LINKS} action={{ href: "#order", label: "Order flowers" }} className="-mr-2" panelClassName={cn("bg-[var(--sun)] text-[var(--leaf)]", display)} actionClassName={cn(button, "h-14 font-[family-name:var(--font-albert)] tracking-normal")} />
      </div>
    </header>
  );
}

/** The big words stand in the field itself, so here they are for screen readers, and for browsers that cannot show the film. */
function Words() {
  return (
    <div className="absolute inset-0 text-[var(--leaf)]">
      <h1 id="top" className={cn(display, "sr-only text-[clamp(3.4rem,11vw,11rem)] leading-[0.92] text-[var(--berry)] group-data-[film=failed]/film:not-sr-only group-data-[film=failed]/film:absolute group-data-[film=failed]/film:inset-x-5 group-data-[film=failed]/film:top-[18%] group-data-[film=failed]/film:text-center")}>Good things grow here</h1>
      <p className="sr-only">Cut at six, yours by noon. Flowers from our own field, on your table the same day.</p>
      <div data-beat="0.80,0.88" className="absolute inset-0">
        <div className="absolute inset-x-5 bottom-8 md:inset-x-10 md:bottom-auto md:top-1/2 md:-translate-y-1/2">
          <h2 data-lines className={cn(display, "text-[clamp(2.9rem,7.6vw,7.8rem)] leading-[0.92] max-md:text-center md:max-w-[5.4em]")}>Bring the field home</h2>
          <div data-rise className="mt-6 flex max-md:justify-center md:mt-9"><a href="#build" className={cn(button, "h-14 px-8 text-[18px]")}>Build a bunch</a></div>
        </div>
      </div>
    </div>
  );
}

/** One stem, cut out of the sheet the film uses. */
function Stem({ cell, className, style }: { cell: number; className?: string; style?: React.CSSProperties }) {
  return <span aria-hidden className={cn("block bg-no-repeat", className)} style={{ backgroundImage: `url(${ASSETS}/flowers.webp)`, backgroundSize: "400% 300%", backgroundPosition: `${((cell % 4) / 3) * 100}% ${(Math.floor(cell / 4) / 2) * 100}%`, ...style }} />;
}

const count = (bunch: StemId[], id: StemId) => bunch.filter((s) => s === id).length;
const total = (bunch: StemId[]) => (bunch.length ? WRAPPING : 0) + bunch.reduce((n, id) => n + (STEMS.find((s) => s.id === id)?.price ?? 0), 0);

function Build({ bunch, setBunch, onOrder }: { bunch: StemId[]; setBunch: (b: StemId[]) => void; onOrder: () => void }) {
  const full = bunch.length >= MOST;
  const remove = (id: StemId) => { const i = bunch.lastIndexOf(id); if (i >= 0) setBunch(bunch.filter((_, n) => n !== i)); };
  return (
    <section id="build" className="scroll-mt-16 py-20 md:py-28">
      <div className={cn(wrap, "grid gap-10 lg:grid-cols-[1fr_1.12fr] lg:gap-16")}>
        <div className="lg:sticky lg:top-28 lg:self-start">
          <h2 className={cn(title, "text-[var(--berry)]")}>Build it stem by stem</h2>
          <Arrangement bunch={bunch} />
        </div>
        <div>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
            {STEMS.map((s) => {
              const n = count(bunch, s.id);
              return (
                <li key={s.id} className="relative">
                  <button type="button" disabled={full} onClick={() => setBunch([...bunch, s.id])} aria-label={`Add one ${s.name}, ${euros(s.price)}`} className={cn("group block w-full overflow-hidden rounded-[20px] bg-[#ffe6b0] pb-4 text-left transition-colors duration-200 enabled:hover:bg-[var(--sun)] disabled:cursor-not-allowed", focus)}>
                    <Stem cell={s.cell} className="mx-auto aspect-square w-[88%] origin-bottom transition-transform duration-500 ease-out group-enabled:group-hover:-translate-y-1 group-enabled:group-hover:rotate-3" />
                    <span className="mt-2 flex items-baseline justify-between gap-2 px-4 text-[17px]"><b className="font-semibold">{s.name}</b><span className="tabular-nums">{euros(s.price)}</span></span>
                  </button>
                  {n > 0 && (
                    <button type="button" onClick={() => remove(s.id)} aria-label={`Take out one ${s.name}, you have ${n}`} className={cn("absolute right-2.5 top-2.5 flex h-11 items-center gap-2 rounded-full bg-[var(--leaf)] pl-4 pr-3.5 text-[17px] font-semibold tabular-nums text-white transition-colors hover:bg-[var(--berry)]", focus)}>
                      {n}
                      <svg viewBox="0 0 16 16" aria-hidden className="size-4" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M3 8h10" /></svg>
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
          <div className="mt-8 flex flex-wrap items-center justify-between gap-5">
            <p aria-live="polite" className="text-[18px]">
              <span className={cn(display, "mr-3 text-[40px] leading-none text-[var(--berry)] max-sm:mb-2 max-sm:block")}>{euros(total(bunch))}</span>
              {full ? "That is a full bunch." : `${bunch.length} stems, wrapping included`}
            </p>
            <div className="flex items-center gap-2">
              <button type="button" disabled={!bunch.length} onClick={() => setBunch([])} className={cn("h-[52px] rounded-full px-5 text-[17px] font-semibold underline-offset-4 enabled:hover:underline disabled:opacity-40", focus)}>Start over</button>
              <a href="#order" onClick={onOrder} aria-disabled={!bunch.length} className={cn(button, !bunch.length && "pointer-events-none opacity-40")}>Order this bunch</a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** The stems fan out from one hand. Tall ones go to the back, and every new one makes room for itself. */
function Arrangement({ bunch }: { bunch: StemId[] }) {
  const seen: Record<string, number> = {};
  const items = bunch.map((id, i) => {
    const n = (seen[id] = (seen[id] ?? 0) + 1);
    const cell = STEMS.find((s) => s.id === id)!.cell;
    // The golden angle spreads any number of stems without two landing on the same line.
    const spread = ((i * 0.618 + 0.5) % 1) * 2 - 1;
    const back = cell === 7 || cell === 8;
    return { key: `${id}-${n}`, cell, angle: spread * Math.min(44, 14 + bunch.length * 3.2), lift: back ? 1.12 : 0.98 - (i % 3) * 0.1, z: back ? 0 : 1 + (i % 3) };
  });
  return (
    <div className="relative mx-auto mt-4 aspect-[10/11] w-full max-w-[600px] overflow-hidden">
      {items.map((it) => (
        <Stem key={it.key} cell={it.cell} className="absolute bottom-[20%] left-[21%] aspect-square w-[58%] origin-bottom transition-transform duration-700 ease-[cubic-bezier(.2,1.3,.4,1)] motion-safe:starting:translate-y-1/2" style={{ zIndex: it.z, transform: `rotate(${it.angle}deg) scale(${it.lift})` }} />
      ))}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`${ASSETS}/wrap.webp`} alt="" loading="lazy" className="absolute inset-x-0 bottom-0 z-10 mx-auto w-[72%]" />
      {!bunch.length && <p className="absolute inset-x-0 top-1/3 text-center text-[19px]">Pick your first stem.</p>}
    </div>
  );
}

function Fridays({ onPick }: { onPick: (c: Choice) => void }) {
  return (
    <section id="fridays" className="scroll-mt-16 bg-[var(--blue)] py-20 text-[var(--cream)] md:py-28">
      <div className={wrap}>
        <div className="grid gap-6 md:grid-cols-[1.3fr_1fr] md:items-end md:gap-16">
          <h2 className={title}>Flowers every Friday</h2>
          <p className="max-w-[26em] text-[19px] leading-relaxed md:pb-2">Whatever is best that morning, at your door before lunch. Skip a week or stop whenever you like.</p>
        </div>
        <ul className="mt-14 md:mt-20">
          {FRIDAYS.map((f, i) => (
            <li key={f.id} className="border-t border-[var(--cream)]/35 last:border-b">
              <a href="#order" onClick={() => onPick(f.id)} className="group grid items-center gap-x-8 gap-y-2 py-7 outline-none focus-visible:bg-white/10 md:grid-cols-[250px_1.1fr_1.4fr_auto] md:py-4">
                <span className="flex h-[104px] items-end max-md:order-last max-md:hidden">
                  {[[6, 3], [0, 4, 7], [11, 1, 7, 4, 2]][i].map((cell, n) => <Stem key={cell} cell={cell} className="-mr-16 aspect-square h-full shrink-0 origin-bottom transition-transform duration-500 ease-out group-hover:-translate-y-2" style={{ transitionDelay: `${n * 40}ms` }} />)}
                </span>
                <span className={cn(display, "text-[clamp(2rem,3.6vw,3.4rem)] leading-none")}>{f.name}</span>
                <span className="text-[18px] leading-relaxed"><b className="font-semibold">{f.stems}.</b> {f.text}</span>
                <span className={cn(display, "text-[clamp(2rem,3.6vw,3.4rem)] leading-none text-[var(--sun)]")}>{f.price}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Care() {
  return (
    <section id="care" className="scroll-mt-16 overflow-hidden bg-[var(--pink)] py-20 md:py-28">
      <div className={cn(wrap, "grid gap-10 lg:grid-cols-[1fr_1fr]")}>
        <div className="relative">
          <h2 className={cn(title, "text-[var(--berry)]")}>Ten days, not four</h2>
          <Stem cell={4} className="mx-auto mt-6 aspect-square w-[min(100%,560px)] lg:-mb-40 lg:w-[620px]" />
        </div>
        <ol className="self-center">
          {CARE.map((c) => (
            <li key={c.title} className="border-t-2 border-[var(--berry)]/25 py-6 last:border-b-2">
              <h3 className={cn(display, "text-[26px] leading-tight md:text-[32px]")}>{c.title}</h3>
              <p className="mt-1.5 text-[19px] leading-relaxed">{c.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

const field = cn("h-14 w-full rounded-2xl border-2 border-[var(--leaf)]/25 bg-white px-4 text-[18px] font-normal text-[var(--leaf)] transition-colors [color-scheme:light] hover:border-[var(--leaf)]/50", focus);

function Order({ bunch, choice, onPick }: { bunch: StemId[]; choice: Choice; onPick: (c: Choice) => void }) {
  const [sent, setSent] = useState(false);
  const list = STEMS.map((s) => ({ ...s, n: count(bunch, s.id) })).filter((s) => s.n);
  const label = "grid gap-2 text-[17px] font-semibold";
  return (
    <section id="order" className="scroll-mt-16 bg-[var(--sun)] py-20 md:py-28">
      <div className={cn(wrap, "grid gap-12 lg:grid-cols-[1fr_1.3fr] lg:gap-20")}>
        <div>
          <h2 className={title}>Order by nine, there by noon</h2>
          <p className="mt-6 max-w-[25em] text-[19px] leading-relaxed">We deliver by bicycle, Tuesday to Saturday. After nine, your flowers come the next morning.</p>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); setSent(true); }} onChange={() => setSent(false)} className="grid content-start gap-6 sm:grid-cols-2">
          <label className={cn(label, "sm:col-span-2")}>Flowers
            <select name="flowers" value={choice} onChange={(e) => onPick(e.target.value)} className={field}>
              <option value="own">My own bunch, {euros(total(bunch))}</option>
              {FRIDAYS.map((f) => <option key={f.id} value={f.id}>{f.name} every Friday, {f.price}</option>)}
            </select>
          </label>
          {choice === "own" && <p className="-mt-2 text-[17px] sm:col-span-2">{list.length ? list.map((s) => `${s.n} ${s.name.toLowerCase()}`).join(", ") : <>Your bunch is empty. <a href="#build" className={cn("rounded font-semibold underline underline-offset-4", focus)}>Pick some stems</a></>}</p>}
          <label className={label}>Date<input type="date" name="date" required className={field} /></label>
          <label className={label}>Phone<input type="tel" name="phone" required autoComplete="tel" className={field} /></label>
          <label className={cn(label, "sm:col-span-2")}>Address<input name="address" required autoComplete="street-address" className={field} /></label>
          <label className={cn(label, "sm:col-span-2")}><span>Words for the card <span className="font-normal">(optional)</span></span><textarea name="card" rows={3} maxLength={180} className={cn(field, "h-auto py-3")} /></label>
          <button type="submit" className={cn(button, "h-14 text-[18px] sm:col-span-2")}>Place order</button>
          <p role="status" className="min-h-7 text-[17px] sm:col-span-2">{sent ? "This is a preview, so nothing was sent. Connect the form to your shop to take real orders." : ""}</p>
        </form>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="overflow-hidden bg-[var(--leaf)] pt-16 text-[var(--cream)] md:pt-20">
      <div className={wrap}>
        <div className="flex flex-col gap-8 text-[18px] md:flex-row md:items-start md:justify-between">
          <p className="max-w-[26em] leading-relaxed">Field Day is a made-up flower farm. Swap the stems, prices and words for your own.</p>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-8 gap-y-2">
            {[...LINKS, { href: "#order", label: "Order" }].map((l) => <a key={l.href} href={l.href} className={cn("rounded-md py-1.5 decoration-2 underline-offset-[7px] hover:underline", focus)}>{l.label}</a>)}
          </nav>
        </div>
      </div>
      <div className="relative mt-24 md:mt-28">
        <p aria-hidden className={cn(display, "select-none whitespace-nowrap text-center text-[16.4vw] leading-[1.05] text-[var(--sun)]")}>Field Day</p>
        <div aria-hidden className="absolute inset-x-0 bottom-0 flex h-[15vw] items-end justify-between">
          {[3, 0, 9, 10, 2, 9, 7, 1, 11, 9, 6, 4, 9, 5].map((cell, i) => <Stem key={i} cell={cell} className="-mx-[2.4vw] aspect-square shrink-0" style={{ height: `${9 + ((i * 7) % 5) * 1.3}vw` }} />)}
        </div>
      </div>
    </footer>
  );
}
