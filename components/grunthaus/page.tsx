"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { Film, type FilmContext } from "@/components/cinema/film";
import { PhoneMenu } from "@/components/cinema/menu";
import { usePast } from "@/components/cinema/use-past";
import { ASSETS } from "@/lib/grunthaus/assets";
import { BAR_KG, DAYS, DROP, LIFT, LINKS, LOAD, PLATES, PRICES, STEP, STOPS, WEEK, type Plate } from "@/lib/grunthaus/data";

/** three.js loads only when the film starts, so the words and the first picture never wait for it. */
const mount = (ctx: FilmContext) => import("./film").then((m) => m.mountGrunthaus(ctx));

const focus = "outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--acid)]";
const button = cn("inline-flex h-12 items-center justify-center bg-[var(--ink)] px-7 text-[16px] font-bold text-[var(--acid)] transition-colors duration-200 hover:bg-[var(--red)] hover:text-white", focus);
const wide = "font-[family-name:var(--font-anybody)] font-black [font-stretch:150%]";
const thin = "font-[family-name:var(--font-anybody)] font-black [font-stretch:62%]";
const wrap = "mx-auto max-w-[1440px] px-5 md:px-10";
const title = cn(thin, "text-[clamp(3.4rem,9vw,9rem)] uppercase leading-[0.9] tracking-[-0.015em]");

export function GrunthausPage() {
  return (
    <div data-site className="bg-[var(--acid)] font-[family-name:var(--font-hanken)] text-[var(--ink)] antialiased [color-scheme:light] [--acid:#dff42e] [--chalk:#f6f5ea] [--ink:#15150f] [--red:#c8281a] selection:bg-[var(--ink)] selection:text-[var(--acid)]">
      <Nav />
      <main>
        <Film clear mount={mount} poster={`${ASSETS}/poster.webp`} posterClassName="object-[62%_50%]" screens={13} className="bg-[var(--acid)] text-[var(--ink)]">
          <Weight />
          <Words />
        </Film>
        <Week />
        <Load />
        <Join />
      </main>
      <Footer />
    </div>
  );
}

function Nav() {
  const solid = usePast("week");
  return (
    <header className={cn("fixed inset-x-0 top-0 z-50 transition-colors duration-300", solid && "bg-[var(--acid)]")}>
      <div className="mx-auto flex h-[72px] max-w-[1520px] items-center justify-between px-5 md:px-10">
        <a href="#top" className={cn(wide, "text-[21px] uppercase leading-none", focus)}>Grunthaus</a>
        <nav aria-label="Main" className="hidden items-center gap-9 text-[16px] font-bold md:flex">
          {LINKS.map((l) => <a key={l.href} href={l.href} className={cn("py-2 decoration-[3px] underline-offset-[6px] hover:underline", focus)}>{l.label}</a>)}
        </nav>
        <a href="#join" className={cn(button, "hidden h-11 md:inline-flex")}>Try a class</a>
        <PhoneMenu links={LINKS} action={{ href: "#join", label: "Try a class" }} className="-mr-2" panelClassName={cn("bg-[var(--ink)] text-[var(--acid)]", thin, "uppercase")} actionClassName="flex h-14 items-center justify-center bg-[var(--acid)] font-[family-name:var(--font-hanken)] text-[17px] font-bold normal-case text-[var(--ink)]" />
      </div>
    </header>
  );
}

/** The number on the wall, behind the bar. It is real text under the 3D, so the bar's shadow falls on it. */
function Weight() {
  return (
    <div aria-hidden className="absolute inset-0 -z-10 grid place-items-center overflow-hidden pb-[16svh] group-data-[film=failed]/film:hidden group-data-[film=loading]/film:hidden">
      <div data-number className="font-[family-name:var(--font-anybody)] font-black leading-[0.72] text-white [font-stretch:calc(var(--wide,50)*1%)]">
        <span data-digits className="block text-[min(34vw,74svh)] tabular-nums tracking-[-0.03em]">20</span>
      </div>
    </div>
  );
}

const big = cn(thin, "uppercase tracking-[-0.015em]");

/** Everything written over the film. The numbers are film time, from 0 to 1. */
function Words() {
  return (
    <div className="absolute inset-0">
      <div data-beat="-0.1,-0.01,0.05,0.085" className="absolute inset-x-5 bottom-9 flex flex-col gap-5 md:inset-x-10 md:bottom-11 md:flex-row md:items-end md:justify-between">
        <h1 id="top" data-lines className={cn(big, "max-w-[5.2em] text-[clamp(4.4rem,11.5vw,12rem)] leading-[0.88]")}>Lift the heavy thing</h1>
        <div data-rise className="max-w-[20em] md:pb-2">
          <p className="text-[18px] font-medium leading-snug md:text-[20px]">A barbell gym for people who have never touched a barbell. Scroll, and we will put some weight on.</p>
        </div>
      </div>

      {STOPS.slice(1).map((s, i) => {
        const a = LOAD + STEP * i;
        return (
          <div key={s.when} data-beat={[a + 0.045, a + 0.062, a + STEP - 0.012, a + STEP + 0.01].map((n) => n.toFixed(4)).join(",")} className="absolute inset-x-5 bottom-9 md:inset-x-10 md:bottom-11">
            <h2 data-lines className={cn(big, "text-[clamp(3.6rem,8vw,8rem)] leading-[0.88]")}>{s.when}</h2>
            <p data-rise className="mt-4 max-w-[24em] text-[18px] font-medium leading-snug md:text-[21px]"><span className="sr-only">{s.kg} kilos. </span>{s.text}</p>
          </div>
        );
      })}

      <div data-beat={`${LIFT + 0.02},${LIFT + 0.05},${DROP - 0.02},${DROP}`} className="absolute inset-x-5 bottom-9 text-center md:bottom-11">
        <h2 data-lines className={cn(big, "mx-auto max-w-[8.6em] text-[clamp(3.2rem,6.6vw,7rem)] leading-[0.88]")}>Keep scrolling. That is you&nbsp;lifting.</h2>
      </div>

      <div data-beat={`${DROP + 0.075},${DROP + 0.11}`} className="absolute inset-x-5 bottom-9 flex flex-col gap-6 md:inset-x-10 md:bottom-11 md:flex-row md:items-end md:justify-between">
        <h2 data-lines className={cn(big, "max-w-[6.4em] text-[clamp(3.9rem,9.4vw,10rem)] leading-[0.88]")}>Come and be bad at&nbsp;it first</h2>
        <a data-rise href="#join" className={cn(button, "h-14 self-start px-9 text-[18px] md:self-auto")}>Try one class for €14</a>
      </div>
    </div>
  );
}

const LEVEL = { New: "bg-white", Any: "bg-transparent", Strong: "bg-[var(--ink)] text-[var(--acid)]" } as const;

function Week() {
  const [day, setDay] = useState<(typeof DAYS)[number]>("Mon");
  const [kept, setKept] = useState<string[]>([]);
  return (
    <section id="week" className="scroll-mt-14 border-t-[6px] border-[var(--ink)] py-20 md:py-28">
      <div className={wrap}>
        <div className="grid gap-10 lg:grid-cols-[1fr_auto] lg:items-end">
          <h2 className={title}>Eight people,<br />one coach</h2>
          <div role="tablist" aria-label="Day" className="grid grid-cols-6 border-[3px] border-[var(--ink)]">
            {DAYS.map((d) => (
              <button key={d} role="tab" id={`tab-${d}`} aria-selected={d === day} aria-controls="classes" type="button" onClick={() => setDay(d)} className={cn("h-14 border-l-[3px] border-[var(--ink)] text-[17px] font-bold transition-colors first:border-l-0 md:w-20", d === day ? "bg-[var(--ink)] text-[var(--acid)]" : "hover:bg-white", focus, "focus-visible:relative focus-visible:z-10")}>{d}</button>
            ))}
          </div>
        </div>
        <ul id="classes" role="tabpanel" aria-labelledby={`tab-${day}`} className="mt-12 border-t-[3px] border-[var(--ink)] md:mt-16">
          {WEEK[day].map((c) => {
            const id = `${day}${c.time}${c.name}`;
            const mine = kept.includes(id);
            return (
              <li key={id} className="grid grid-cols-[1fr_auto] items-center gap-x-5 gap-y-1 border-b-[3px] border-[var(--ink)] py-5 md:grid-cols-[9rem_1fr_12rem_11rem] md:py-6">
                <p className={cn(thin, "text-[40px] leading-none tabular-nums md:text-[52px]")}>{c.time}</p>
                <div className="order-3 col-span-2 md:order-none md:col-span-1">
                  <h3 className="text-[22px] font-bold leading-tight md:text-[28px]">{c.name}</h3>
                  <p className="mt-1.5 flex flex-wrap items-center gap-3 text-[16px]"><span className={cn("border-2 border-[var(--ink)] px-2 text-[14px] font-bold leading-6", LEVEL[c.level])}>{c.level === "New" ? "Never lifted" : c.level === "Any" ? "Anyone" : "Knows the lifts"}</span>with {c.coach}</p>
                </div>
                <p className="hidden text-[17px] font-medium tabular-nums md:block">{c.left - (mine ? 1 : 0) <= 0 ? "Full" : `${c.left - (mine ? 1 : 0)} of ${c.name.startsWith("Open") ? 20 : 8} left`}</p>
                <button type="button" disabled={!c.left} aria-pressed={mine} onClick={() => setKept((k) => (mine ? k.filter((x) => x !== id) : [...k, id]))} className={cn(button, "order-2 px-5 disabled:bg-transparent disabled:text-[var(--ink)] disabled:opacity-60 md:order-none", mine && "bg-white text-[var(--ink)] ring-[3px] ring-inset ring-[var(--ink)]")}>{mine ? "Saved" : c.left ? "Save a spot" : "Full"}</button>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="mt-20 grid gap-3 px-3 md:mt-28 md:grid-cols-[0.8fr_1.5fr_0.8fr]">
        {([["hands", "Two chalked hands around a steel bar", 4 / 5], ["room", "The main floor at six in the morning", 3 / 2], ["kettle", "A row of worn iron kettlebells", 4 / 5]] as const).map(([f, alt]) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={f} src={`${ASSETS}/${f}.webp`} alt={alt} loading="lazy" className="aspect-[4/5] size-full object-cover md:aspect-auto md:h-[min(46vw,720px)]" />
        ))}
      </div>
    </section>
  );
}

/** Works out which plates go on each side, the way people do it in their heads between sets. */
function split(total: number) {
  let rest = (total - BAR_KG) / 2;
  const out: Plate[] = [];
  for (const p of PLATES) while (rest >= p.kg - 0.001) { out.push(p); rest -= p.kg; }
  return out;
}

function Load() {
  const [kg, setKg] = useState(100);
  const plates = split(kg);
  const set = (n: number) => setKg(Math.min(260, Math.max(BAR_KG, n)));
  const said = kg <= 20 ? "The empty bar. A fine place to start." : kg < 60 ? "About one large dog." : kg < 100 ? "One grown person, who is not helping." : kg < 150 ? "A fridge, with the food still in it." : kg < 200 ? "A vending machine leaning on you." : "A small horse. Please call us first.";
  return (
    <section id="load" className="scroll-mt-14 overflow-hidden bg-[var(--ink)] py-20 text-[var(--chalk)] md:py-28">
      <div className={wrap}>
        <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <h2 className={cn(title, "text-[var(--acid)]")}>Load a bar</h2>
          <p className="max-w-[26em] text-[18px] leading-relaxed">Nobody can do plate sums between sets. Pick a number and we will tell you what goes on each side.</p>
        </div>
        <div className="mt-14 flex h-[230px] items-center md:h-[340px]" aria-hidden>
          <span className="h-[14px] min-w-10 flex-1 bg-[#a9adb3]" />
          <span className="h-[52px] w-[14px] bg-[#d5d8dc]" />
          <span className="flex h-[26px] items-center bg-[#c3c7cc]">
            {plates.map((p, i) => (
              <span key={`${i}-${p.kg}`} style={{ width: `clamp(${p.thick * 330}px, ${p.thick * 62}vw, ${p.thick * 900}px)`, height: `clamp(${p.size * 1000}px, ${p.size * 100}vw, ${p.size * 1450}px)`, background: p.color, color: p.ink, animationDelay: `${i * 40}ms` }} className={cn(thin, "mr-[2px] grid shrink-0 animate-[grunt-slide_.38s_cubic-bezier(.2,.9,.25,1)_backwards] place-items-center text-[clamp(13px,1.8vw,26px)] outline outline-1 -outline-offset-1 outline-white/15 motion-reduce:animate-none")}>{p.size > 0.2 ? p.kg : ""}</span>
            ))}
            <span className="w-[clamp(40px,14vw,200px)]" />
          </span>
          <style>{`@keyframes grunt-slide{from{transform:translateX(120px);opacity:0}}`}</style>
        </div>
        <div className="mt-12 grid gap-10 md:grid-cols-[auto_1fr] md:items-center md:gap-16">
          <output htmlFor="kilos" className="flex items-baseline gap-3 text-[var(--acid)]">
            <span className="min-w-[2.05em] font-[family-name:var(--font-anybody)] text-[clamp(6rem,13vw,13rem)] font-black leading-[0.8] tabular-nums" style={{ fontStretch: `${50 + ((kg - 20) / 240) * 55}%` }}>{kg}</span><span className="text-[28px] font-bold">kg</span>
          </output>
          <div>
            <p className="text-[22px] font-bold md:text-[28px]">{said}</p>
            <p className="mt-2 min-h-[3.2em] text-[18px] leading-relaxed text-[var(--chalk)]/80">{plates.length ? `Each side: ${[...new Set(plates.map((p) => p.kg))].map((k) => { const n = plates.filter((p) => p.kg === k).length; return n > 1 ? `${n} × ${k}` : `${k}`; }).join(", ")} kg.` : "Nothing on either side."} The bar is 20 kg.</p>
            <div className="mt-5 flex items-center gap-3">
              <button type="button" aria-label="5 kilos less" onClick={() => set(kg - 5)} className={cn("grid size-12 shrink-0 place-items-center border-[3px] border-[var(--acid)] text-[26px] font-bold leading-none text-[var(--acid)] transition-colors hover:bg-[var(--acid)] hover:text-[var(--ink)]", focus, "focus-visible:ring-white")}>&minus;</button>
              <input id="kilos" type="range" min={20} max={260} step={5} value={kg} onChange={(e) => set(+e.target.value)} aria-label="Weight in kilos" className="h-12 w-full accent-[var(--acid)]" />
              <button type="button" aria-label="5 kilos more" onClick={() => set(kg + 5)} className={cn("grid size-12 shrink-0 place-items-center border-[3px] border-[var(--acid)] text-[26px] font-bold leading-none text-[var(--acid)] transition-colors hover:bg-[var(--acid)] hover:text-[var(--ink)]", focus, "focus-visible:ring-white")}>+</button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

const field = "h-14 w-full border-[3px] border-[var(--ink)] bg-white px-4 text-[17px] outline-none focus-visible:bg-[var(--chalk)] focus-visible:ring-[3px] focus-visible:ring-[var(--ink)]";

function Join() {
  const [sent, setSent] = useState(false);
  return (
    <section id="join" className="scroll-mt-14 bg-[var(--chalk)] py-20 md:py-28">
      <div className={cn(wrap, "grid gap-16 lg:grid-cols-[1.15fr_1fr] lg:gap-24")}>
        <div>
          <h2 className={title}>Three ways in</h2>
          <ul className="mt-12 md:mt-16">
            {PRICES.map((p) => (
              <li key={p.name} className="grid gap-x-8 gap-y-1 border-t-[3px] border-[var(--ink)] py-6 last:border-b-[3px] sm:grid-cols-[1fr_auto]">
                <h3 className="text-[26px] font-bold leading-tight">{p.name}</h3>
                <p className="flex items-baseline gap-2 sm:row-span-2 sm:self-center"><span className={cn(thin, "text-[60px] leading-none")}>{p.price}</span>{p.per && <span className="text-[16px] font-medium">{p.per}</span>}</p>
                <p className="max-w-[26em] text-[17px] leading-relaxed">{p.text}</p>
              </li>
            ))}
          </ul>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); setSent(true); }} onChange={() => setSent(false)} className="grid content-start gap-5 self-start bg-[var(--acid)] p-6 md:p-10">
          <h3 className={cn(thin, "text-[44px] uppercase leading-[0.9]")}>Your first class</h3>
          <label className="grid gap-2 text-[16px] font-bold">Name<input name="name" required autoComplete="given-name" className={field} /></label>
          <label className="grid gap-2 text-[16px] font-bold">Email<input type="email" name="email" required autoComplete="email" className={field} /></label>
          <fieldset className="grid gap-2">
            <legend className="mb-2 text-[16px] font-bold">Have you lifted before?</legend>
            {["Never, and I am nervous", "A little, years ago", "Yes, I know the lifts"].map((t, i) => (
              <label key={t} className="flex min-h-11 cursor-pointer items-center gap-3 text-[17px]"><input type="radio" name="level" value={t} defaultChecked={!i} className="size-5 accent-[var(--ink)]" />{t}</label>
            ))}
          </fieldset>
          <button type="submit" className={cn(button, "h-14 text-[18px]")}>Book for €14</button>
          <p role="status" className="min-h-6 text-[16px] font-medium">{sent ? "This is a preview, so nothing was booked. Connect the form to your own system." : "Bring water and socks. We have the rest."}</p>
        </form>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="overflow-hidden bg-[var(--red)] pt-14 text-white">
      <div className={cn(wrap, "flex flex-col gap-8 text-[17px] md:flex-row md:justify-between")}>
        <p className="max-w-[26em] leading-relaxed">Unit 9, the old tram shed. Open from 06:00 to 21:00, and for key holders whenever they like. Grunthaus is a made-up gym, so swap in your own.</p>
        <nav aria-label="Footer" className="flex flex-wrap content-start gap-x-8 gap-y-2 font-bold">
          {LINKS.map((l) => <a key={l.href} href={l.href} className={cn("py-1.5 decoration-[3px] underline-offset-[6px] hover:underline", focus, "focus-visible:ring-white")}>{l.label}</a>)}
        </nav>
      </div>
      <p aria-hidden className={cn(wide, "mt-8 select-none text-center text-[12.4vw] uppercase leading-[0.76] tracking-[-0.02em]")}>Grunthaus</p>
    </footer>
  );
}
