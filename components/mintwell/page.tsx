"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { Film, type FilmContext } from "@/components/cinema/film";
import { PhoneMenu } from "@/components/cinema/menu";
import { usePast } from "@/components/cinema/use-past";
import { ASSETS } from "@/lib/mintwell/assets";
import { DAYS, FIRST_VISIT, LINKS, PLAN, QUESTIONS, TIMES, TREATMENTS } from "@/lib/mintwell/data";

/** three.js loads only when the film starts, so the words never wait for it. */
const mount = (ctx: FilmContext) => import("./film").then((m) => m.mountMintwell(ctx));

const focus = "outline-none focus-visible:ring-2 focus-visible:ring-[var(--navy)] focus-visible:ring-offset-2";
const button = cn("inline-flex h-12 items-center justify-center rounded-full bg-[var(--navy)] px-7 text-[16px] font-bold text-white transition-colors duration-200 hover:bg-[#2a478a]", focus);
const display = "font-[family-name:var(--font-gabarito)] font-black tracking-[-0.03em]";
const wrap = "mx-auto max-w-[1360px] px-5 md:px-10";
const title = cn(display, "text-balance text-[clamp(2.5rem,5vw,4.75rem)] leading-[1]");

export function MintwellPage() {
  const [treatment, setTreatment] = useState("check-up");
  return (
    <div className="bg-[var(--white)] font-[family-name:var(--font-nunito-sans)] text-[var(--navy)] antialiased [color-scheme:light] [--butter:#f8cf5e] [--navy:#15275a] [--sky:#7fb0f5] [--soft:#52608a] [--white:#fffdf8] selection:bg-[var(--butter)]">
      <Nav />
      <main>
        <Film mount={mount} poster={`${ASSETS}/poster.webp`} posterClassName="object-[74%_50%]" screens={13} className="bg-[#9cc4f8] text-[var(--navy)]">
          <Words />
        </Film>
        <Prices onPick={setTreatment} />
        <FirstVisit />
        <Questions />
        <Booking treatment={treatment} onPick={setTreatment} />
      </main>
      <Footer />
    </div>
  );
}

function Logo() {
  return (
    <span className={cn(display, "flex items-center gap-2 text-[26px] leading-none")}>
      <svg viewBox="0 0 24 24" aria-hidden className="size-[26px]" fill="currentColor"><path d="M7.2 2.4C4 2.4 2 4.9 2 8.1c0 2.6 1.1 4.2 1.8 6.4.7 2.300.8 7.100 3.300 7.100 2.400 0 1.900-6.300 4.900-6.300s2.500 6.300 4.900 6.300c2.500 0 2.600-4.800 3.300-7.100.7-2.200 1.800-3.800 1.800-6.400 0-3.200-2-5.700-5.200-5.700-2 0-3 1.100-4.800 1.100S9.200 2.400 7.200 2.400Z" /></svg>
      Mintwell
    </span>
  );
}

function Nav() {
  const solid = usePast("prices");
  return (
    <header className={cn("fixed inset-x-0 top-0 z-50 transition-colors duration-300", solid && "bg-[var(--white)]")}>
      <div className="mx-auto flex h-[76px] max-w-[1520px] items-center justify-between px-5 md:px-10">
        <a href="#top" aria-label="Mintwell Dental, back to the top" className={cn("rounded-md", focus)}><Logo /></a>
        <nav aria-label="Main" className="hidden items-center gap-9 text-[16px] font-semibold md:flex">
          {LINKS.map((l) => <a key={l.href} href={l.href} className={cn("rounded-md py-2 decoration-2 underline-offset-[6px] hover:underline", focus)}>{l.label}</a>)}
        </nav>
        <a href="#book" className={cn(button, "hidden h-11 px-6 md:inline-flex")}>Book a visit</a>
        <PhoneMenu links={LINKS} action={{ href: "#book", label: "Book a visit" }} className="-mr-2" panelClassName={cn("bg-[var(--butter)] text-[var(--navy)]", display)} actionClassName={cn(button, "h-14 text-[17px]")} />
      </div>
    </header>
  );
}

const big = `${display} text-[clamp(3.1rem,7.4vw,7.75rem)] leading-[0.88]`;
const lead = "max-w-[25em] text-pretty text-[18px] leading-relaxed md:text-[20px]";
/** Words sit on the left on wide screens and at the foot of the picture on phones. */
const beside = "isolate absolute inset-x-5 bottom-9 md:inset-x-auto md:bottom-auto md:left-10 md:top-1/2 md:w-[46%] md:-translate-y-1/2 lg:left-[max(2.5rem,calc(50vw-720px))]";

/** Phones only: a wash of sky behind words that would otherwise sit on the tooth. */
const Wash = () => <div data-shade aria-hidden className="absolute -inset-x-5 -bottom-9 -top-28 -z-10 bg-[linear-gradient(to_top,#a5cafa_62%,transparent)] md:hidden" />;

/** Everything written over the film. The numbers are film time, from 0 to 1. */
function Words() {
  return (
    <div className="absolute inset-0">
      <div data-beat="-0.1,-0.01,0.065,0.1" className={beside}>
        <h1 id="top" data-lines className={cn(big, "max-w-[6.2em]")}>Teeth you can forget about</h1>
        <p data-rise className={cn(lead, "mt-5 md:mt-7")}>Come twice a year. We&rsquo;ll do the worrying in between.</p>
        <div data-rise className="mt-7"><a href="#book" className={button}>Book a visit</a></div>
      </div>

      <div data-beat="0.215,0.24,0.285,0.305" className={beside}>
        <Wash />
        <h2 data-lines className={big}>Enamel</h2>
        <p data-rise className={cn(lead, "mt-4 max-w-[19em] md:mt-6")}>The hardest thing your body makes, and the only part of you that can&rsquo;t grow back. This is what a check-up is for.</p>
      </div>
      <div data-beat="0.31,0.328,0.362,0.38" className={beside}>
        <Wash />
        <h2 data-lines className={big}>Dentine</h2>
        <p data-rise className={cn(lead, "mt-4 max-w-[19em] md:mt-6")}>Thousands of tiny tubes. When ice cream hurts, this is the part that is telling you.</p>
      </div>
      <div data-beat="0.385,0.402,0.432,0.45" className={beside}>
        <Wash />
        <h2 data-lines className={big}>Pulp</h2>
        <p data-rise className={cn(lead, "mt-4 max-w-[19em] md:mt-6")}>The living bit. If we do our job, you&rsquo;ll never have to think about it.</p>
      </div>

      <div data-beat="0.575,0.605,0.765,0.79" className={cn(beside, "md:w-[36%]")}>
        <h2 data-lines className={cn(big, "max-w-[5.5em] text-[clamp(2.75rem,5.6vw,6rem)] leading-[0.94]")}>Straighter, a little each night</h2>
        <div data-rise className="mt-6 flex items-center gap-5 md:mt-9">
          <div data-dial className="relative size-[92px] shrink-0 [--along:0] md:size-[112px]">
            <svg viewBox="0 0 100 100" aria-hidden className="absolute inset-0 -rotate-90"><circle cx="50" cy="50" r="45" fill="none" stroke="var(--navy)" strokeOpacity=".16" strokeWidth="8" /><circle cx="50" cy="50" r="45" fill="none" stroke="var(--navy)" strokeWidth="8" strokeLinecap="round" pathLength={1} style={{ strokeDasharray: "var(--along) 2" }} /></svg>
            <p className="absolute inset-0 grid place-content-center text-center"><span data-month className={cn(display, "text-[38px] leading-none tabular-nums md:text-[46px]")}>0</span></p>
          </div>
          <p className="max-w-[15em] text-[17px] leading-relaxed md:text-[19px]">months with clear aligners. You take them out to eat, and nobody else notices.</p>
        </div>
      </div>

      <div data-beat="0.905,0.945" className="absolute inset-0">
        <div data-shade aria-hidden className="absolute inset-0 bg-[linear-gradient(to_top,rgba(255,253,248,.96),rgba(255,253,248,.72)_30%,transparent_58%)]" />
        <div className="absolute inset-x-5 bottom-9 flex flex-col gap-6 md:inset-x-10 md:bottom-12 md:flex-row md:items-end md:justify-between">
          <h2 data-lines className={cn(big, "max-w-[7em]")}>Come in. It&rsquo;s quiet here.</h2>
          <div data-rise className="md:pb-3"><a href="#book" className={cn(button, "h-14 px-8 text-[18px]")}>Book a visit</a></div>
        </div>
      </div>
    </div>
  );
}

function Prices({ onPick }: { onPick: (id: string) => void }) {
  const [plan, setPlan] = useState(false);
  return (
    <section id="prices" className="scroll-mt-16 py-20 md:py-32">
      <div className={wrap}>
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <h2 className={cn(title, "max-w-[9em]")}>The price is on the wall, and it stays there</h2>
          <div role="group" aria-label="How you pay" className="inline-flex self-start rounded-full bg-[#dce9fc] p-1.5 text-[16px] font-bold lg:self-auto">
            {[["Per visit", false], [`Plan, €${PLAN} a month`, true]].map(([label, value]) => (
              <button key={String(value)} type="button" aria-pressed={plan === value} onClick={() => setPlan(value as boolean)} className={cn("h-11 rounded-full px-4 transition-colors duration-200 sm:px-6", focus, plan === value ? "bg-[var(--navy)] text-white" : "hover:bg-white/70")}>{label}</button>
            ))}
          </div>
        </div>
        <ul className="mt-12 grid gap-3 md:mt-16">
          {TREATMENTS.map((t) => (
            <li key={t.id}>
              <a href="#book" onClick={() => onPick(t.id)} className={cn("group grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-1 rounded-[22px] bg-[#eaf2fe] px-5 py-5 transition-colors duration-200 hover:bg-[var(--butter)] md:grid-cols-[1.1fr_1.5fr_9rem_8rem] md:px-8 md:py-6", focus)}>
                <span className={cn(display, "text-[24px] leading-tight md:text-[30px]")}>{t.name}</span>
                <span className="col-start-1 row-start-2 text-[16px] leading-snug text-[var(--soft)] group-hover:text-[var(--navy)] md:col-start-2 md:row-start-1 md:text-[17px]">{t.text}</span>
                <span className="hidden text-[17px] text-[var(--soft)] group-hover:text-[var(--navy)] md:block">{t.time}</span>
                <span className={cn(display, "row-span-2 text-right text-[26px] leading-none tabular-nums md:row-span-1 md:text-[32px]")}>{plan ? (t.plan ? `€${t.plan}` : "Included") : `€${t.price}`}</span>
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-6 max-w-[44em] text-[16px] leading-relaxed text-[var(--soft)]">The plan covers two check-ups and two cleans a year, and takes 15% off everything else. Leave whenever you like.</p>
      </div>
    </section>
  );
}

function FirstVisit() {
  return (
    <section id="first-visit" className="scroll-mt-16 bg-[var(--sky)] py-20 md:py-32">
      <div className={wrap}>
        <h2 className={cn(title, "max-w-[8em]")}>Your first half hour with us</h2>
        <ol className="mt-12 grid gap-10 sm:grid-cols-2 md:mt-20 lg:grid-cols-4 lg:gap-8">
          {FIRST_VISIT.map((s, i) => (
            <li key={s.at} className="relative">
              <div aria-hidden className="mb-6 flex items-center"><span className="size-5 rounded-full border-[5px] border-[var(--navy)] bg-[var(--butter)]" /><span className={cn("h-[3px] flex-1 bg-[var(--navy)]", i === FIRST_VISIT.length - 1 ? "hidden" : "hidden lg:-mr-8 lg:block")} /></div>
              <p className="text-[17px] font-bold">{s.at}</p>
              <h3 className={cn(display, "mt-1 text-[28px] leading-tight")}>{s.title}</h3>
              <p className="mt-2 max-w-[20em] text-[17px] leading-relaxed">{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Questions() {
  return (
    <section id="questions" className="scroll-mt-16 py-20 md:py-32">
      <div className={cn(wrap, "grid gap-12 lg:grid-cols-[1fr_1.3fr] lg:gap-24")}>
        <div>
          <h2 className={cn(title, "max-w-[7em]")}>Things people ask us quietly</h2>
          <div className="mt-10 rounded-[22px] bg-[var(--butter)] p-7 md:max-w-[420px]">
            <h3 className={cn(display, "text-[26px] leading-tight")}>Toothache today?</h3>
            <p className="mt-2 text-[17px] leading-relaxed">Call before eleven and we&rsquo;ll see you the same day.</p>
            <a href="tel:+000000000" className={cn(display, "mt-4 inline-flex min-h-11 items-center rounded-md text-[28px] underline decoration-[3px] underline-offset-[7px]", focus)}>000 000 000</a>
          </div>
        </div>
        <div className="border-t-2 border-[var(--navy)]/12">
          {QUESTIONS.map((x) => (
            <details key={x.q} name="questions" className="group border-b-2 border-[var(--navy)]/12">
              <summary className={cn("flex cursor-pointer list-none items-center justify-between gap-6 rounded-md py-6 [&::-webkit-details-marker]:hidden", focus)}>
                <span className={cn(display, "text-[22px] leading-snug tracking-[-0.015em] md:text-[26px]")}>{x.q}</span>
                <svg viewBox="0 0 24 24" aria-hidden className="size-7 shrink-0 transition-transform duration-300 group-open:rotate-45" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
              </summary>
              <p className="max-w-[36em] pb-7 text-[18px] leading-relaxed text-[var(--soft)]">{x.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

const field = cn("h-14 w-full rounded-2xl border-2 border-[var(--navy)]/18 bg-white px-4 text-[17px] text-[var(--navy)] transition-colors hover:border-[var(--navy)]/40", focus);

function Booking({ treatment, onPick }: { treatment: string; onPick: (id: string) => void }) {
  const [day, setDay] = useState("Tue");
  const [time, setTime] = useState("10:45");
  const [sent, setSent] = useState(false);
  const chosen = TREATMENTS.find((t) => t.id === treatment) ?? TREATMENTS[0];
  return (
    <section id="book" className="scroll-mt-16 bg-[var(--butter)] py-20 md:py-32">
      <div className={cn(wrap, "grid gap-12 lg:grid-cols-[1fr_1.3fr] lg:gap-24")}>
        <div>
          <h2 className={cn(title, "max-w-[6em]")}>Pick a time that suits you</h2>
          <address className="mt-8 text-[18px] not-italic leading-relaxed">3 Orchard Street, second floor.<br />There is a lift, and a rack for bikes.</address>
          <p className="mt-4 text-[18px] leading-relaxed">Monday to Friday, 8:00 to 19:00.</p>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); setSent(true); }} className="grid gap-7 rounded-[28px] bg-[var(--white)] p-5 sm:p-8 md:p-10">
          <label className="grid gap-2 text-[16px] font-bold">What for?
            <select name="treatment" value={treatment} onChange={(e) => { onPick(e.target.value); setSent(false); }} className={cn(field, "font-normal")}>
              {TREATMENTS.map((t) => <option key={t.id} value={t.id}>{t.name}, €{t.price}</option>)}
            </select>
          </label>
          <fieldset>
            <legend className="text-[16px] font-bold">Day</legend>
            <div className="mt-2 grid grid-cols-5 gap-2">
              {DAYS.map((d) => (
                <button key={d} type="button" aria-pressed={d === day} onClick={() => { setDay(d); setTime(TIMES[d][0]); setSent(false); }} className={cn("grid h-16 place-content-center rounded-2xl text-[17px] font-bold transition-colors duration-200", focus, d === day ? "bg-[var(--navy)] text-white" : "bg-[#eaf2fe] hover:bg-[#d3e4fd]")}>
                  {d}<span className={cn("text-[13px] font-semibold", d === day ? "text-white/85" : "text-[var(--soft)]")}>{TIMES[d].length} free</span>
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="text-[16px] font-bold">Time</legend>
            <div className="mt-2 flex min-h-12 flex-wrap gap-2">
              {TIMES[day].map((t) => (
                <button key={t} type="button" aria-pressed={t === time} onClick={() => { setTime(t); setSent(false); }} className={cn("h-12 rounded-full px-5 text-[17px] font-bold tabular-nums transition-colors duration-200", focus, t === time ? "bg-[var(--navy)] text-white" : "bg-[#eaf2fe] hover:bg-[#d3e4fd]")}>{t}</button>
              ))}
            </div>
          </fieldset>
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="grid gap-2 text-[16px] font-bold">Name<input name="name" required autoComplete="name" className={cn(field, "font-normal")} /></label>
            <label className="grid gap-2 text-[16px] font-bold">Phone<input type="tel" name="phone" required autoComplete="tel" className={cn(field, "font-normal")} /></label>
          </div>
          <button type="submit" className={cn(button, "h-14 text-[18px]")}>Book {chosen.name.toLowerCase()}, {day} {time}</button>
          <p role="status" className="-mt-3 min-h-6 text-[16px] text-[var(--soft)]">{sent ? "This is a preview, so nothing was sent. Connect the form to your booking system to take real visits." : "Free to change until the day before."}</p>
        </form>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="bg-[var(--navy)] py-14 text-white md:py-20">
      <div className={cn(wrap, "flex flex-col gap-10 md:flex-row md:items-end md:justify-between")}>
        <div>
          <Logo />
          <p className="mt-5 max-w-[26em] text-[17px] leading-relaxed text-white/80">Mintwell is a made-up dental practice. Swap the prices, times and address for your own.</p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-8 gap-y-2 text-[17px] font-semibold">
          {[...LINKS, { href: "#book", label: "Book" }].map((l) => <a key={l.href} href={l.href} className="rounded-md py-1.5 decoration-2 underline-offset-[6px] outline-none hover:underline focus-visible:ring-2 focus-visible:ring-white">{l.label}</a>)}
        </nav>
      </div>
    </footer>
  );
}
