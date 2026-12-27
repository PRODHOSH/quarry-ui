"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Film, type FilmContext } from "@/components/cinema/film";
import { PhoneMenu } from "@/components/cinema/menu";
import { usePast } from "@/components/cinema/use-past";
import { ASSETS } from "@/lib/flockdesk/assets";
import { KINDS, LINKS } from "@/lib/flockdesk/data";

/** three.js loads only when the film starts, so the words and the first picture never wait for it. */
const mount = (ctx: FilmContext) => import("./film").then((m) => m.mountFlockdesk(ctx));

const focus = "outline-none focus-visible:ring-3 focus-visible:ring-[var(--cobalt)] focus-visible:ring-offset-3";
const button = cn("inline-flex h-12 items-center justify-center rounded-full bg-[var(--navy)] px-7 text-[17px] font-semibold text-white transition-colors duration-200 hover:bg-[var(--cobalt)]", focus);
const display = "font-[family-name:var(--font-dela)] font-normal";
const wrap = "mx-auto max-w-[1480px] px-5 md:px-10";
const title = cn(display, "text-[clamp(2.3rem,5.2vw,5.4rem)] leading-[1.02]");

export function FlockdeskPage() {
  return (
    <div data-site className="bg-[var(--air)] font-[family-name:var(--font-familjen)] text-[var(--navy)] antialiased [color-scheme:light] [--air:#cfe6f7] [--cobalt:#2148e0] [--navy:#0d1b3d] [--soft:#3b4a70] [--sun:#ffc21a] [--tomato:#ff5138] selection:bg-[var(--sun)]">
      <Nav />
      <main>
        <Film mount={mount} poster={`${ASSETS}/poster.webp`} posterClassName="object-[62%_50%]" screens={13} className="bg-[var(--air)] text-[var(--cobalt)]">
          <Words />
        </Film>
        <Inbox />
        <Limits />
        <Price />
      </main>
      <Footer />
    </div>
  );
}

function Nav() {
  const solid = usePast("inbox");
  return (
    <header className={cn("fixed inset-x-0 top-0 z-50 transition-colors duration-300", solid && "bg-[var(--air)]")}>
      <div className="mx-auto flex h-[80px] max-w-[1560px] items-center justify-between px-5 md:px-10">
        <a href="#top" className={cn(display, "text-[24px] leading-none", focus)}>Flockdesk</a>
        <nav aria-label="Main" className="hidden items-center gap-9 text-[17px] font-semibold md:flex">
          {LINKS.slice(0, 2).map((l) => <a key={l.href} href={l.href} className={cn("py-2 decoration-2 underline-offset-[7px] hover:underline", focus)}>{l.label}</a>)}
        </nav>
        <a href="#start" className={cn(button, "hidden h-11 md:inline-flex")}>Start free</a>
        <PhoneMenu links={LINKS} action={{ href: "#start", label: "Start free" }} className="-mr-2" panelClassName={cn("bg-[var(--sun)] text-[var(--navy)]", display)} actionClassName="flex h-14 items-center justify-center rounded-full bg-[var(--navy)] font-[family-name:var(--font-familjen)] text-[18px] font-semibold text-white" />
      </div>
    </header>
  );
}

const big = cn(display, "text-[clamp(2.75rem,6.7vw,7.2rem)] leading-[0.98]");
const mid = cn(display, "text-[clamp(2.4rem,5vw,5.4rem)] leading-[1]");
const note = "mt-5 max-w-[22em] text-[18px] font-medium leading-relaxed md:text-[21px]";

/** Everything written over the film. The numbers are film time, from 0 to 1. */
function Words() {
  const at = "isolate absolute inset-x-5 top-28 md:inset-x-auto md:left-10 md:top-auto md:bottom-14 md:w-[52vw]";
  const shade = <div data-shade aria-hidden className="absolute -inset-x-5 -top-28 -bottom-24 -z-10 bg-[linear-gradient(180deg,rgb(207_230_247/0.95)_74%,rgb(207_230_247/0))] md:-left-10 md:-right-24 md:-top-52 md:-bottom-14 md:bg-[radial-gradient(ellipse_100%_100%_at_0%_100%,rgb(207_230_247/0.95)_30%,rgb(207_230_247/0.7)_58%,rgb(207_230_247/0)_100%)]" />;
  return (
    <div className="absolute inset-0 text-[var(--navy)]">
      <div aria-hidden className="absolute inset-x-0 top-0 h-32 bg-[linear-gradient(rgb(207_230_247/0.85),rgb(207_230_247/0))]" />
      <div data-beat="-0.1,-0.01,0.075,0.11" className={at}>
        {shade}
        <h1 id="top" data-lines className={big}>Nine thousand questions</h1>
        <p data-rise className={note}>That is one busy week in a small shop. Flockdesk finds the six that keep coming back.</p>
      </div>
      <div data-beat="0.19,0.22,0.32,0.35" className={at}>
        {shade}
        <h2 data-lines className={mid}>Read them, and they&nbsp;rhyme</h2>
      </div>
      <div data-beat="0.43,0.46,0.52,0.55" className={at}>
        {shade}
        <h2 data-lines className={mid}>So we sort them in&nbsp;the&nbsp;air</h2>
      </div>
      <div data-beat="0.65,0.68,0.76,0.79" className={at}>
        {shade}
        <h2 data-lines className={cn(mid, "max-w-[7em]")}>And land them by&nbsp;kind</h2>
      </div>
      <div data-beat="0.92,0.955" className={at}>
        {shade}
        <h2 data-lines className={cn(mid, "max-w-[7em]")}>Write six answers, go&nbsp;outside</h2>
        <a data-rise href="#inbox" className={cn(button, "mt-7 h-14 text-[18px]")}>Try the inbox</a>
      </div>
    </div>
  );
}

/** A small working inbox. One answer clears a whole kind of question. */
function Inbox() {
  const [open, setOpen] = useState(0);
  const [left, setLeft] = useState<number[]>(() => KINDS.map((k) => k.count));
  const [answers, setAnswers] = useState<string[]>(() => KINDS.map((k) => k.answer));
  const timer = useRef(0);
  useEffect(() => () => cancelAnimationFrame(timer.current), []);
  const k = KINDS[open], total = left.reduce((a, b) => a + b, 0), done = left[open] === 0;
  const send = () => {
    const from = left[open], n = open, start = performance.now(), quick = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tick = (now: number) => {
      const u = quick ? 1 : Math.min(1, (now - start) / 1100), e = 1 - Math.pow(1 - u, 3);
      setLeft((l) => l.map((v, i) => (i === n ? Math.round(from * (1 - e)) : v)));
      if (u < 1) timer.current = requestAnimationFrame(tick);
    };
    cancelAnimationFrame(timer.current); timer.current = requestAnimationFrame(tick);
  };
  return (
    <section id="inbox" className="scroll-mt-16 py-20 md:py-28">
      <div className={wrap}>
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <h2 className={cn(title, "max-w-[9em]")}>Go on, empty&nbsp;it</h2>
          <p className="text-[19px] font-semibold" aria-live="polite"><span className={cn(display, "mr-3 text-[clamp(2.4rem,4.4vw,4.4rem)] leading-none tabular-nums")}>{total.toLocaleString("en")}</span>{total ? "people waiting" : "Nobody is waiting. Go outside."}</p>
        </div>
        <div className="mt-10 overflow-hidden rounded-[28px] bg-white md:grid md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <ul className="flex flex-col p-3 md:p-4">
            {KINDS.map((x, i) => (
              <li key={x.id}>
                <button type="button" aria-pressed={i === open} onClick={() => setOpen(i)} className={cn("relative flex min-h-[68px] w-full items-center gap-4 overflow-hidden rounded-2xl px-4 text-left transition-colors", focus, "focus-visible:ring-offset-0", i === open ? "bg-[var(--air)]" : "hover:bg-[#eef6fc]")}>
                  <span aria-hidden className="grid h-10 w-[60px] shrink-0 items-end overflow-hidden rounded-md bg-[#0d1b3d]/8"><span className="block w-full origin-bottom" style={{ background: x.color, height: 40, transform: `scaleY(${left[i] ? 0.12 + 0.88 * (left[i] / KINDS[0].count) : 0})` }} /></span>
                  <span className={cn("min-w-0 flex-1 text-[18px] font-semibold", !left[i] && "text-[var(--soft)] line-through")}>{x.name}</span>
                  <span className="text-[18px] font-semibold tabular-nums">{left[i] ? left[i].toLocaleString("en") : "Done"}</span>
                </button>
              </li>
            ))}
          </ul>
          <div className="flex flex-col p-6 transition-colors duration-500 md:p-10" style={{ background: k.color, color: k.dark ? "#fff" : "#0d1b3d" }}>
            <div className="flex flex-wrap gap-2.5">
              {k.asks.map(([who, text]) => <p key={who} className={cn("rounded-2xl rounded-bl-sm bg-white px-4 py-2.5 text-[17px] leading-snug text-[var(--navy)] transition-[opacity,transform] duration-500", done && "-translate-y-6 opacity-0")}><span className="font-bold">{who}</span> {text}</p>)}
            </div>
            <label className="mt-7 block text-[18px] font-bold">Your one answer
              <textarea rows={4} value={answers[open]} onChange={(e) => setAnswers((a) => a.map((v, i) => (i === open ? e.target.value : v)))} className="mt-3 block w-full resize-y rounded-2xl border-0 bg-white p-4 text-[18px] font-medium leading-relaxed text-[var(--navy)] outline-none focus-visible:ring-4 focus-visible:ring-[var(--navy)]/60" />
            </label>
            <button type="button" onClick={send} disabled={done || !answers[open].trim()} className={cn("mt-5 h-14 self-start rounded-full bg-white px-7 text-[18px] font-bold text-[var(--navy)] outline-none transition-opacity focus-visible:ring-4 focus-visible:ring-current", done && "opacity-80")}>{done ? "All answered" : `Answer ${left[open].toLocaleString("en")} people`}</button>
          </div>
        </div>
      </div>
    </section>
  );
}

function Limits() {
  const list = [["It never answers alone", "Flockdesk sorts and fills in names, links and dates. A person writes the answer and presses send."], ["It says when it is unsure", "Odd messages go in a seventh pile with your name on it, instead of a wrong guess."], ["It forgets on time", "Messages are deleted after 90 days, or sooner if you prefer."]];
  return (
    <section className="bg-[var(--cobalt)] py-20 text-white md:py-28">
      <div className={cn(wrap, "grid gap-12 md:grid-cols-[5fr_7fr]")}>
        <h2 className={title}>What it will not&nbsp;do</h2>
        <ul>
          {list.map(([a, b]) => <li key={a} className="border-t-2 border-white/40 py-7 first:border-t-0 first:pt-0 md:first:pt-3"><h3 className={cn(display, "text-[clamp(1.5rem,2.5vw,2.5rem)] leading-tight")}>{a}</h3><p className="mt-3 max-w-[34em] text-[19px] leading-relaxed">{b}</p></li>)}
        </ul>
      </div>
    </section>
  );
}

const field = "h-14 w-full rounded-2xl bg-white px-5 text-[18px] text-[var(--navy)] outline-none focus-visible:ring-4 focus-visible:ring-[var(--navy)]";

function Price() {
  const [step, setStep] = useState(9);
  const [sent, setSent] = useState(false);
  const many = step * 1000, price = many <= 1000 ? 0 : Math.round((19 + Math.pow(step - 1, 0.86) * 8) / 1) , hours = Math.round((many * 1.6) / 60);
  return (
    <section id="price" className="scroll-mt-16 bg-[var(--sun)] py-20 md:py-28">
      <div className={cn(wrap, "grid gap-14 lg:grid-cols-2 lg:gap-24")}>
        <div>
          <h2 className={title}>Pay for the flock you&nbsp;have</h2>
          <label className="mt-10 block max-w-[560px] text-[19px] font-semibold">
            <span className="flex justify-between"><span>Messages a month</span><span className="tabular-nums">{many.toLocaleString("en")}</span></span>
            <input type="range" min={1} max={40} value={step} onChange={(e) => setStep(+e.target.value)} className="mt-3 h-11 w-full accent-[var(--navy)]" />
          </label>
          <p aria-live="polite" className="mt-6"><span className={cn(display, "block text-[clamp(4rem,9vw,9rem)] leading-none tabular-nums")}>{price ? `€${price}` : "Free"}</span><span className="mt-4 block text-[19px] font-medium">{price ? "a month, everybody on your team included" : "for as long as you stay small"}. Typing those by hand takes about {hours.toLocaleString("en")} hours.</span></p>
        </div>
        <form id="start" onSubmit={(e) => { e.preventDefault(); setSent(true); }} onChange={() => setSent(false)} className="grid scroll-mt-28 content-start gap-5 text-[18px] font-semibold lg:pt-4">
          <h3 className={cn(display, "text-[clamp(1.7rem,2.8vw,2.8rem)] leading-tight")}>Bring last week&rsquo;s inbox</h3>
          <label className="grid gap-2">Work email<input name="email" type="email" required autoComplete="email" className={field} /></label>
          <label className="grid gap-2">Where do people write to you?<select name="from" className={field}><option>Email</option><option>Chat on our site</option><option>Social messages</option><option>All of them, sadly</option></select></label>
          <button type="submit" className={cn(button, "h-14 text-[18px]")}>Start free</button>
          <p role="status" className="min-h-7 font-medium">{sent ? "This is a preview, so nothing was sent. Connect the form to your own sign-up." : "Fourteen days, no card."}</p>
        </form>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="overflow-hidden bg-[var(--navy)] pt-14 text-[#dbe7f5]">
      <div className={cn(wrap, "flex flex-col gap-8 text-[17px] md:flex-row md:justify-between")}>
        <p className="max-w-[28em] leading-relaxed">Flockdesk is a made-up product. Swap in your own name, prices and promises.</p>
        <nav aria-label="Footer" className="flex flex-wrap content-start gap-x-8 gap-y-2 font-semibold">
          {LINKS.map((l) => <a key={l.href} href={l.href} className={cn("py-1.5 underline-offset-[7px] hover:underline", focus)}>{l.label}</a>)}
        </nav>
      </div>
      <p aria-hidden className={cn(display, "mt-8 select-none whitespace-nowrap pb-[0.1em] text-center text-[15.6vw] leading-[1.1] text-[var(--tomato)]")}>Flockdesk</p>
    </footer>
  );
}
