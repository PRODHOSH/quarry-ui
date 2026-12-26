"use client";

import { useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Film, type FilmContext } from "@/components/cinema/film";
import { PhoneMenu } from "@/components/cinema/menu";
import { usePast } from "@/components/cinema/use-past";
import { ASSETS } from "@/lib/aperta/assets";
import { CLINICS, EXAM, LINKS, PRICES, SIGHT } from "@/lib/aperta/data";

/** three.js loads only when the film starts, so the words and the first picture never wait for it. */
const mount = (ctx: FilmContext) => import("./film").then((m) => m.mountAperta(ctx));

const focus = "outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--amber)] focus-visible:ring-offset-2 focus-visible:ring-offset-transparent";
const button = cn("inline-flex h-[52px] items-center justify-center rounded-lg bg-[var(--amber)] px-7 text-[17px] font-bold text-[var(--deep)] transition-colors duration-200 hover:bg-[#ffc56b]", focus);
const display = "font-[family-name:var(--font-unbounded)] font-extrabold tracking-[-0.05em]";
const wrap = "mx-auto max-w-[1440px] px-5 md:px-10";
const title = cn(display, "text-balance text-[clamp(2.05rem,4.1vw,4rem)] leading-[1.04]");

export function ApertaPage() {
  const [visit, setVisit] = useState("exam");
  return (
    <div className="bg-[var(--mist)] font-[family-name:var(--font-atkinson)] text-[var(--deep)] antialiased [--amber:#f7ac3b] [--deep:#062a2d] [--mist:#eef5f1] [--sea:#b9dfd3] [--soft:#3f6163] selection:bg-[var(--amber)] selection:text-[var(--deep)]">
      <Nav />
      <main>
        <Film mount={mount} poster={`${ASSETS}/poster.webp`} posterClassName="object-[80%_50%]" screens={13} className="bg-[#020c0d] text-[var(--amber)]">
          <Words />
        </Film>
        <Sight />
        <Exam />
        <Prices onPick={setVisit} />
        <Booking visit={visit} onPick={setVisit} />
      </main>
      <Footer />
    </div>
  );
}

function Logo() {
  return (
    <span className="flex items-center gap-2.5 font-[family-name:var(--font-unbounded)] text-[21px] font-extrabold leading-none tracking-[-0.04em]">
      <svg viewBox="0 0 28 28" aria-hidden className="size-7"><circle cx="14" cy="14" r="12.5" fill="none" stroke="currentColor" strokeWidth="3" /><circle cx="14" cy="14" r="5.5" fill="var(--amber)" /></svg>
      Aperta
    </span>
  );
}

function Nav() {
  const solid = usePast("sight");
  return (
    <header className={cn("fixed inset-x-0 top-0 z-50 transition-colors duration-300", solid ? "bg-[var(--mist)] text-[var(--deep)]" : "text-white")}>
      <div className="mx-auto flex h-[76px] max-w-[1520px] items-center justify-between px-5 md:px-10">
        <a href="#top" aria-label="Aperta Eye Clinic, back to the top" className={cn("rounded-md", focus)}><Logo /></a>
        <nav aria-label="Main" className="hidden items-center gap-9 text-[17px] md:flex">
          {LINKS.map((l) => <a key={l.href} href={l.href} className={cn("rounded-md py-2 decoration-2 underline-offset-[7px] hover:underline", focus)}>{l.label}</a>)}
        </nav>
        <a href="#book" className={cn(button, "hidden h-11 px-6 md:inline-flex")}>Book an exam</a>
        <PhoneMenu links={LINKS} action={{ href: "#book", label: "Book an exam" }} className="-mr-2" panelClassName={cn("bg-[var(--deep)] text-white", display)} actionClassName={cn(button, "h-14 font-[family-name:var(--font-atkinson)] tracking-normal")} />
      </div>
    </header>
  );
}

const big = `${display} text-[clamp(2.35rem,5.9vw,6.2rem)] leading-[0.98]`;
const lead = "max-w-[25em] text-pretty text-[19px] leading-relaxed text-white/90 md:text-[22px]";
const place = "absolute inset-x-5 bottom-10 md:inset-x-10 md:bottom-12";

/** Everything written over the film. The numbers are film time, from 0 to 1. */
function Words() {
  return (
    <div className="absolute inset-0 text-white">
      <div aria-hidden className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#020c0d]/70 to-transparent" />
      <div data-beat="-0.1,-0.01,0.085,0.12" className="absolute inset-0">
        <div data-shade aria-hidden className="absolute inset-0 bg-[linear-gradient(to_top,rgba(2,12,13,.95)_22%,transparent_60%)] md:bg-[linear-gradient(to_right,rgba(2,12,13,.8),transparent_52%)]" />
        <div className={place}>
          <h1 id="top" data-lines className={cn(big, "max-w-[8.4em]")}>A proper look at your eyes</h1>
          <p data-rise className={cn(lead, "mt-6")}>Forty minutes, one optometrist, no rush.</p>
        </div>
      </div>
      <div data-beat="0.185,0.215,0.28,0.31" className="absolute inset-0">
        <div data-shade aria-hidden className="absolute inset-0 bg-[linear-gradient(to_top,rgba(2,12,13,.94)_6%,rgba(2,12,13,.6)_30%,transparent_62%)]" />
        <div className={place}>
          <h2 data-lines className={cn(big, "max-w-[9em]")}>Nobody else has this one</h2>
          <p data-rise className={cn(lead, "mt-6")}>Not even your other eye matches it. So we look at both, up close, every time.</p>
        </div>
      </div>
      <div data-beat="0.365,0.39,0.425,0.45" className="absolute inset-0">
        <div data-shade aria-hidden className="absolute inset-0 bg-[linear-gradient(to_top,rgba(2,12,13,.95)_18%,transparent_58%)] md:bg-[linear-gradient(to_right,rgba(2,12,13,.85),transparent_52%)]" />
        <div className={place}>
          <h2 data-lines className={cn(big, "max-w-[8.6em]")}>Lights down,<br />pupils wide</h2>
          <p data-rise className={cn(lead, "mt-6")}>Now we can see all the way in.</p>
        </div>
      </div>

      <Lens at="0.60,0.62,0.655,0.68" words="Better with one?" />
      <Lens at="0.685,0.70,0.735,0.76" words="Or with two?" />
      <Lens at="0.765,0.78,0.81,0.835" words="There it is." />

      <div data-beat="0.90,0.935" className="absolute inset-0">
        <div data-shade aria-hidden className="absolute inset-0 bg-[linear-gradient(to_top,rgba(2,14,15,.88),rgba(2,14,15,.45)_32%,transparent_60%)]" />
        <div className={cn(place, "flex flex-col gap-7 md:flex-row md:items-end md:justify-between")}>
          <h2 data-lines className={cn(big, "max-w-[9.5em]")}>You can even see the birds</h2>
          <div data-rise className="md:pb-3"><a href="#book" className={cn(button, "h-14 px-8 text-[18px]")}>Book an exam</a></div>
        </div>
      </div>
    </div>
  );
}

const Lens = ({ at, words }: { at: string; words: string }) => (
  <div data-beat={at} className="absolute inset-0">
    <div data-shade aria-hidden className="absolute inset-0 bg-[linear-gradient(to_top,rgba(2,14,15,.85),rgba(2,14,15,.35)_34%,transparent_58%)]" />
    <h2 data-lines className={cn(place, big, "max-w-[6em]")}>{words}</h2>
  </div>
);

/** The same view, seen with three common conditions. A clear lens follows the pointer or the slider. */
function Sight() {
  const [active, setActive] = useState<(typeof SIGHT)[number]>(SIGHT[0]);
  const [at, setAt] = useState({ x: 62, y: 46 });
  const box = useRef<HTMLDivElement>(null);
  const follow = (e: React.PointerEvent) => {
    const r = box.current!.getBoundingClientRect();
    setAt({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
  };
  const photo = `${ASSETS}/view.webp`;
  return (
    <section id="sight" className="scroll-mt-16 py-20 md:py-32">
      <div className={wrap}>
        <h2 className={cn(title, "max-w-[9em]")}>Borrow somebody else&rsquo;s eyes</h2>
        <div role="group" aria-label="Condition" className="mt-10 flex flex-wrap gap-2 md:mt-14">
          {SIGHT.map((s) => (
            <button key={s.id} type="button" aria-pressed={s === active} onClick={() => setActive(s)} className={cn("h-[52px] rounded-lg px-5 text-[17px] transition-colors duration-200", focus, s === active ? "bg-[var(--deep)] text-white" : "bg-[var(--sea)]/55 hover:bg-[var(--sea)]")}>{s.name}</button>
          ))}
        </div>
        <div ref={box} onPointerMove={follow} onPointerDown={follow} className="relative mt-5 aspect-[4/5] touch-pan-y overflow-hidden rounded-xl bg-[var(--deep)] sm:aspect-video md:cursor-none" style={{ "--x": `${at.x}%`, "--y": `${at.y}%` } as React.CSSProperties}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo} alt="A harbour town by the sea" loading="lazy" draggable={false} className="absolute inset-0 size-full scale-[1.03] object-cover transition-[filter] duration-500" style={{ filter: active.filter }} />
          {active.ghost > 0 && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo} alt="" loading="lazy" draggable={false} className="absolute inset-0 size-full scale-[1.03] object-cover opacity-50" style={{ filter: active.filter, translate: `${active.ghost}px -${active.ghost * 0.6}px` }} />
          )}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo} alt="" loading="lazy" draggable={false} className="absolute inset-0 size-full object-cover [--r:clamp(84px,13vw,190px)]" style={{ clipPath: "circle(var(--r) at var(--x) var(--y))" }} />
          <span aria-hidden className="pointer-events-none absolute left-[var(--x)] top-[var(--y)] size-[calc(var(--r)*2+16px)] -translate-x-1/2 -translate-y-1/2 rounded-full border-[8px] border-[#0a1e20] [--r:clamp(84px,13vw,190px)]" />
        </div>
        <div className="mt-6 grid gap-6 md:grid-cols-[1.5fr_1fr] md:items-start md:gap-16">
          <div aria-live="polite">
            <p className="max-w-[34em] text-[19px] leading-relaxed">{active.text}</p>
            <p className="mt-2 text-[19px] font-bold">{active.fix}</p>
          </div>
          <label className="grid gap-2 text-[17px]">Move the lens
            <input type="range" min={8} max={92} value={Math.round(Math.min(92, Math.max(8, at.x)))} onChange={(e) => setAt((v) => ({ ...v, x: Number(e.target.value) }))} className={cn("h-11 w-full accent-[var(--deep)]", focus)} />
          </label>
        </div>
      </div>
    </section>
  );
}

function Exam() {
  return (
    <section id="exam" className="scroll-mt-16 bg-[var(--deep)] py-20 text-white md:py-32">
      <div className={wrap}>
        <h2 className={cn(title, "max-w-[8em]")}>What we do with forty minutes</h2>
        <ol className="mt-12 md:mt-20 lg:flex">
          {EXAM.map((e, i) => (
            <li key={e.title} style={{ flexGrow: parseInt(e.time) }} className="grid grid-cols-[84px_1fr] gap-x-5 border-t border-white/25 py-6 lg:block lg:basis-0 lg:border-l lg:border-t-0 lg:py-0 lg:pl-5 lg:pr-6 lg:[min-width:9.5rem]">
              <Pupil open={0.28 + i * 0.13} />
              <div>
                <p className="text-[17px] text-[var(--sea)] lg:mt-10">{e.time}</p>
                <h3 className="mt-1 font-[family-name:var(--font-unbounded)] text-[21px] font-bold leading-tight tracking-[-0.04em]">{e.title}</h3>
                <p className="mt-2 max-w-[18em] text-[17px] leading-relaxed text-white/80">{e.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/** A small eye that opens a little wider at every step. */
function Pupil({ open }: { open: number }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden className="size-[84px] lg:size-[104px]">
      <circle cx="50" cy="50" r="48" fill="#1f6d66" />
      {Array.from({ length: 60 }, (_, i) => {
        const a = (i / 60) * Math.PI * 2, r = 47 - (i % 3) * 3;
        return <line key={i} x1={(50 + Math.cos(a) * 48 * open).toFixed(2)} y1={(50 + Math.sin(a) * 48 * open).toFixed(2)} x2={(50 + Math.cos(a + 0.03) * r).toFixed(2)} y2={(50 + Math.sin(a + 0.03) * r).toFixed(2)} stroke={i % 2 ? "#b9dfd3" : "#f7ac3b"} strokeWidth={i % 2 ? 1 : 1.6} opacity={i % 2 ? 0.7 : 0.9} />;
      })}
      <circle cx="50" cy="50" r={48 * open} fill="#021314" />
      <circle cx={50 - 15 * open - 4} cy={50 - 15 * open - 4} r="4.5" fill="#fff" />
    </svg>
  );
}

function Prices({ onPick }: { onPick: (id: string) => void }) {
  return (
    <section id="prices" className="scroll-mt-16 bg-[var(--sea)] py-20 md:py-32">
      <div className={cn(wrap, "grid gap-12 lg:grid-cols-[1fr_1.4fr] lg:gap-24")}>
        <div>
          <h2 className={cn(title, "max-w-[6em]")}>In large print</h2>
          <p className="mt-6 max-w-[23em] text-[19px] leading-relaxed">The whole price, first time. If your exam shows nothing new, that is good news and it costs the same.</p>
        </div>
        <ul>
          {PRICES.map((p) => (
            <li key={p.id} className="border-t-2 border-[var(--deep)]/20 last:border-b-2">
              <a href="#book" onClick={() => onPick(p.id)} className={cn("grid gap-x-8 gap-y-1 rounded-md py-6 transition-[padding] duration-300 hover:pl-3 sm:grid-cols-[1fr_auto] sm:items-baseline", focus)}>
                <span className={cn(display, "text-[clamp(1.25rem,2.1vw,1.9rem)] leading-tight")}>{p.name}</span>
                <span className={cn(display, "text-[clamp(1.25rem,2.1vw,1.9rem)] leading-tight tabular-nums max-sm:row-start-3")}>{p.price}</span>
                <span className="text-[18px] text-[#23494b]">{p.text}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const field = cn("h-14 w-full rounded-lg border-2 border-[var(--deep)]/30 bg-white px-4 text-[18px] text-[var(--deep)] transition-colors [color-scheme:light] hover:border-[var(--deep)]/60", focus);

function Booking({ visit, onPick }: { visit: string; onPick: (id: string) => void }) {
  const [sent, setSent] = useState(false);
  return (
    <section id="book" className="scroll-mt-16 py-20 md:py-32">
      <div className={cn(wrap, "grid gap-12 lg:grid-cols-[1fr_1.4fr] lg:gap-24")}>
        <div>
          <h2 className={cn(title, "max-w-[6em]")}>Come and be looked at</h2>
          <p className="mt-6 max-w-[24em] text-[19px] leading-relaxed text-[var(--soft)]">Bring your glasses, your lenses and the names of any medicines. Your sight can be blurry for a few hours after, so don&rsquo;t drive home.</p>
          <p className="mt-8 max-w-[24em] rounded-xl bg-[var(--amber)] p-6 text-[19px] leading-relaxed"><strong>Sudden flashes, a shadow, or pain?</strong> Don&rsquo;t book. Go to an emergency department now.</p>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); setSent(true); }} onChange={() => setSent(false)} className="grid content-start gap-6 sm:grid-cols-2">
          <label className="grid gap-2 text-[17px] font-bold">Visit
            <select name="visit" value={visit} onChange={(e) => onPick(e.target.value)} className={cn(field, "font-normal")}>{PRICES.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
          </label>
          <label className="grid gap-2 text-[17px] font-bold">Clinic
            <select name="clinic" className={cn(field, "font-normal")}>{CLINICS.map((c) => <option key={c}>{c}</option>)}</select>
          </label>
          <label className="grid gap-2 text-[17px] font-bold">Date<input type="date" name="date" required className={cn(field, "font-normal")} /></label>
          <label className="grid gap-2 text-[17px] font-bold">Phone<input type="tel" name="phone" required autoComplete="tel" className={cn(field, "font-normal")} /></label>
          <label className="grid gap-2 text-[17px] font-bold sm:col-span-2">Name<input name="name" required autoComplete="name" className={cn(field, "font-normal")} /></label>
          <button type="submit" className={cn(button, "h-14 text-[18px] sm:col-span-2")}>Book this visit</button>
          <p role="status" className="min-h-7 text-[17px] text-[var(--soft)] sm:col-span-2">{sent ? "This is a preview, so nothing was sent. Connect the form to your booking system to take real visits." : ""}</p>
        </form>
      </div>
    </section>
  );
}

/** Three rows that shrink like a sight test. */
function Footer() {
  return (
    <footer className="bg-[var(--deep)] py-16 text-white md:py-24">
      <div className={wrap}>
        <div aria-hidden className="select-none text-center font-[family-name:var(--font-unbounded)] font-extrabold leading-none">
          <p className="text-[27vw] leading-[0.95] md:text-[21vw]">A</p>
          <p className="mt-[0.18em] text-[13vw] tracking-[0.18em] md:text-[9vw]">PER</p>
          <p className="mt-[0.35em] text-[6.2vw] tracking-[0.4em] md:text-[4vw]">TAEYE</p>
          <p className="mt-[0.6em] text-[3.4vw] tracking-[0.55em] text-white/80 md:text-[1.9vw]">CLINIC</p>
        </div>
        <div className="mt-20 flex flex-col gap-8 text-[18px] md:flex-row md:items-end md:justify-between">
          <p className="max-w-[26em] leading-relaxed text-white/80">Aperta is a made-up clinic, and nothing here is medical advice. Swap the prices, clinics and words for your own.</p>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-8 gap-y-2">
            {[...LINKS, { href: "#book", label: "Book" }].map((l) => <a key={l.href} href={l.href} className={cn("rounded-md py-1.5 decoration-2 underline-offset-[7px] hover:underline", focus)}>{l.label}</a>)}
          </nav>
        </div>
      </div>
    </footer>
  );
}
