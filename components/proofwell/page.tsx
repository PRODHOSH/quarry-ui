"use client";

import { useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Film, type FilmContext } from "@/components/cinema/film";
import { PhoneMenu } from "@/components/cinema/menu";
import { usePast } from "@/components/cinema/use-past";
import { ASSETS } from "@/lib/proofwell/assets";
import { DRAW, GROUPS, LINKS } from "@/lib/proofwell/data";

/** three.js loads only when the film starts, so the words and the first picture never wait for it. */
const mount = (ctx: FilmContext) => import("./film").then((m) => m.mountProofwell(ctx));

const focus = "outline-none focus-visible:ring-3 focus-visible:ring-[var(--blue)] focus-visible:ring-offset-3";
const button = cn("inline-flex h-12 items-center justify-center rounded-full bg-[var(--red)] px-6 text-[17px] font-semibold text-white transition-colors duration-200 hover:bg-[#9d1d12]", focus);
const display = "font-[family-name:var(--font-londrina)] font-black";
const wrap = "mx-auto max-w-[1400px] px-5 md:px-10";
const title = cn(display, "text-[clamp(3rem,7.4vw,7.4rem)] leading-[0.88]");
const grid = "bg-[linear-gradient(#a9c3d8_1px,transparent_1px),linear-gradient(90deg,#a9c3d8_1px,transparent_1px)] bg-[length:28px_28px]";

export function ProofwellPage() {
  return (
    <div data-site className="bg-[var(--paper)] font-[family-name:var(--font-onest)] text-[var(--lead)] antialiased [color-scheme:light] [--blue:#1f5fae] [--green:#1e7a48] [--lead:#1f2228] [--paper:#f4efe2] [--red:#c4281b] [--soft:#555a62] [--yellow:#f0b429] selection:bg-[var(--yellow)]">
      <Nav />
      <main>
        <Film mount={mount} poster={`${ASSETS}/poster.webp`} screens={13} className="bg-[#cfc6b2] text-[var(--red)]">
          <Words />
        </Film>
        <Try />
        <Classes />
        <Room />
        <Join />
      </main>
      <Footer />
    </div>
  );
}

function Nav() {
  const solid = usePast("try");
  return (
    <header className={cn("fixed inset-x-0 top-0 z-50 transition-colors duration-300", solid && "bg-[var(--paper)]")}>
      <div className="mx-auto flex h-[76px] max-w-[1480px] items-center justify-between px-5 md:px-10">
        <a href="#top" className={cn(display, "text-[34px] leading-none", focus)}>Proofwell</a>
        <nav aria-label="Main" className="hidden items-center gap-9 text-[17px] font-medium md:flex">
          {LINKS.map((l) => <a key={l.href} href={l.href} className={cn("py-2 underline-offset-[6px] hover:underline", focus)}>{l.label}</a>)}
        </nav>
        <a href="#join" className={cn(button, "hidden h-11 md:inline-flex")}>Come once, free</a>
        <PhoneMenu links={LINKS} action={{ href: "#join", label: "Come once, free" }} className="-mr-2" panelClassName={cn("bg-[var(--yellow)] text-[var(--lead)]", display)} actionClassName="flex h-14 items-center justify-center rounded-full bg-[var(--red)] font-[family-name:var(--font-onest)] text-[18px] font-semibold text-white" />
      </div>
    </header>
  );
}

const big = cn(display, "text-[clamp(3.4rem,8.4vw,8.6rem)] leading-[0.86]");
const note = "mt-4 max-w-[19em] text-[18px] font-medium leading-relaxed md:text-[20px]";

/** One beat for every line of the proof. The numbers are film time, from 0 to 1. */
function Words() {
  const at = "absolute inset-x-5 bottom-24 md:inset-x-10 md:bottom-12";
  return (
    <div className="absolute inset-0 text-[var(--lead)]">
      <div data-beat="-0.1,-0.01,0.07,0.11" className="absolute inset-x-5 top-[100px] md:inset-x-10 md:top-[108px]">
        <h1 id="top" data-lines className={cn(big, "max-w-[5em]")}>Solve it once, slowly</h1>
        <p data-rise className={note}>Maths and physics for Class 9 to 12, in groups of eight. Here is one real proof. Scroll to draw it.</p>
      </div>
      <div data-beat={`${DRAW.arc[0]},${DRAW.arc[0] + 0.03},0.29,0.32`} className={at}>
        <h2 data-lines className={cn(big, "max-w-[6em]")}>Draw half a&nbsp;circle</h2>
      </div>
      <div data-beat="0.35,0.38,0.455,0.485" className={at}>
        <h2 data-lines className={cn(big, "max-w-[6em]")}>Pick a point. Any&nbsp;point</h2>
        <p data-rise className={note}>Join it to both ends. How big is the angle on top?</p>
      </div>
      <div data-beat="0.51,0.54,0.595,0.62" className={at}>
        <h2 data-lines className={cn(big, "max-w-[6em]")}>Here is the&nbsp;trick</h2>
        <p data-rise className={note}>Join it to the middle too. All three red lines are the same length.</p>
      </div>
      <div data-beat="0.65,0.68,0.75,0.775" className={at}>
        <h2 data-lines className={cn(big, "max-w-[6em]")}>Two quiet triangles</h2>
        <p data-rise className={note}>Two equal sides give two equal angles. Blue twice, green twice, 180 in all.</p>
      </div>
      <div data-beat="0.9,0.935" className={cn(at, "flex flex-col items-start")}>
        <h2 data-lines className={cn(big, "max-w-[6em]")}>You will not forget&nbsp;it</h2>
        <a data-rise href="#try" className={cn(button, "mt-7 h-14 px-8 text-[18px]")}>Now move the point yourself</a>
      </div>
    </div>
  );
}

const R = 170, OX = 220, OY = 232;
const polar = (deg: number, r = R) => { const a = (deg * Math.PI) / 180; return [+(OX + Math.cos(a) * r).toFixed(2), +(OY - Math.sin(a) * r).toFixed(2)] as const; };

/** The same proof, but the visitor holds the point. */
function Try() {
  const [deg, setDeg] = useState(63);
  const svg = useRef<SVGSVGElement>(null);
  const a = deg / 2, b = 90 - a;
  const [px, py] = polar(deg);
  const drag = (e: React.PointerEvent) => {
    if (!(e.buttons & 1)) return;
    const box = svg.current!.getBoundingClientRect(), k = 440 / box.width;
    const d = (Math.atan2(OY - (e.clientY - box.top) * k, (e.clientX - box.left) * k - OX) * 180) / Math.PI;
    setDeg(Math.round(Math.min(172, Math.max(8, d < -90 ? 172 : d)) * 2) / 2);
  };
  const wedge = (x: number, y: number, from: number, to: number, r: number) => { const p = (d: number) => { const q = (d * Math.PI) / 180; return `${(x + Math.cos(q) * r).toFixed(2)} ${(y - Math.sin(q) * r).toFixed(2)}`; }; return `M${x} ${y}L${p(from)}A${r} ${r} 0 0 0 ${p(to)}Z`; };
  return (
    <section id="try" className="scroll-mt-16 py-20 md:py-28">
      <div className={cn(wrap, "grid items-center gap-12 lg:grid-cols-[1fr_1.25fr] lg:gap-20")}>
        <div>
          <h2 className={title}>Try to break&nbsp;it</h2>
          <p className="mt-6 max-w-[27em] text-[18px] leading-relaxed text-[var(--soft)]">Drag the point along the circle. The two small angles change. The one on top never does.</p>
          <p className={cn(display, "mt-9 flex flex-wrap items-baseline gap-x-4 text-[clamp(2.6rem,5vw,5rem)] leading-none tabular-nums")} aria-live="polite">
            <span className="text-[var(--blue)]">{a}°</span><span>+</span><span className="text-[var(--green)]">{b}°</span><span>=</span><span className="text-[var(--red)]">90°</span>
          </p>
          <label className="mt-9 grid max-w-[26em] gap-1 text-[16px] font-semibold">Or use the slider
            <input type="range" min={8} max={172} step={2} value={deg} onChange={(e) => setDeg(+e.target.value)} aria-valuetext={`Blue ${a} degrees, green ${b} degrees, top 90 degrees`} className="h-11 w-full accent-[var(--red)]" />
          </label>
        </div>
        <div className={cn("rounded-[6px] bg-[#fbf8ef] shadow-[0_1px_0_#d8cfb8,0_18px_40px_-24px_rgb(60_45_10/0.55)]", grid)}>
          <svg ref={svg} viewBox="0 0 440 290" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); drag(e); }} onPointerMove={drag} className="block w-full cursor-grab touch-pan-y select-none active:cursor-grabbing" aria-hidden>
            <path d={wedge(OX - R, OY, 0, a, 52)} fill="var(--blue)" fillOpacity="0.3" /><path d={wedge(px, py, 180 + deg, 180 + deg, 1)} fill="none" />
            <path d={wedge(px, py, 180 + a, 180 + deg, 50)} fill="var(--blue)" fillOpacity="0.3" />
            <path d={wedge(OX + R, OY, 180 - b, 180, 48)} fill="var(--green)" fillOpacity="0.3" /><path d={wedge(px, py, 180 + deg, 270 + a, 46)} fill="var(--green)" fillOpacity="0.3" />
            <g fill="none" stroke="var(--lead)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
              <path d={`M${OX - R - 24} ${OY}H${OX + R + 24}`} /><path d={`M${OX - R} ${OY}A${R} ${R} 0 0 1 ${OX + R} ${OY}`} /><path d={`M${OX - R} ${OY}L${px} ${py}L${OX + R} ${OY}`} />
            </g>
            <path d={`M${OX} ${OY}L${px} ${py}`} stroke="var(--red)" strokeWidth="3" strokeLinecap="round" /><circle cx={OX} cy={OY} r="4.5" fill="var(--red)" />
            <circle cx={px} cy={py} r="13" fill="var(--yellow)" stroke="var(--lead)" strokeWidth="2.6" />
            <text x={OX - R + 62} y={OY - 12} fontSize="17" fontWeight="600" fill="var(--blue)">{a}°</text><text x={OX + R - 58} y={OY - 12} fontSize="17" fontWeight="600" textAnchor="end" fill="var(--green)">{b}°</text>
          </svg>
        </div>
      </div>
    </section>
  );
}

function Classes() {
  const [open, setOpen] = useState("nine");
  const g = GROUPS.find((x) => x.id === open)!;
  return (
    <section id="classes" className="scroll-mt-16 bg-[var(--yellow)] py-20 md:py-28">
      <div className={wrap}>
        <h2 className={cn(title, "max-w-[8em]")}>Eight chairs, one&nbsp;board</h2>
        <div className="mt-12 grid gap-10 md:mt-16 lg:grid-cols-[1.3fr_1fr] lg:gap-16">
          <div role="tablist" aria-label="Groups" className="grid border-t-3 border-[var(--lead)]">
            {GROUPS.map((x) => (
              <button key={x.id} role="tab" id={`tab-${x.id}`} aria-controls="group" aria-selected={x.id === open} onClick={() => setOpen(x.id)} className={cn("grid grid-cols-[1fr_auto] items-baseline gap-x-6 border-b-3 border-[var(--lead)] px-1 py-5 text-left transition-colors hover:bg-[#ffc94f] md:grid-cols-[1.1fr_1fr_auto] md:px-4", focus, x.id === open && "bg-[var(--paper)] hover:bg-[var(--paper)]")}>
                <span className={cn(display, "text-[clamp(2rem,3.4vw,3.2rem)] leading-none md:col-start-1 md:row-start-1")}>{x.name}</span>
                <span className="row-start-2 text-[17px] font-medium md:col-start-2 md:row-start-1">{x.for}</span>
                <span className="text-[17px] font-semibold md:col-start-3">{x.seats ? `${x.seats} seats left` : "Full"}</span>
              </button>
            ))}
          </div>
          <div role="tabpanel" id="group" aria-labelledby={`tab-${open}`} className="rounded-[6px] bg-[var(--paper)] p-7 md:p-9">
            <p className="text-[17px] font-medium">{g.days}<br />{g.time}</p>
            <p className="mt-6 flex items-baseline gap-2"><span className="text-[clamp(2.6rem,4.4vw,4rem)] font-bold leading-none tracking-[-0.03em] tabular-nums">{g.fee}</span><span className="text-[17px]">{g.fee === "₹0" ? "always" : "a month"}</span></p>
            <ul className="mt-7 grid gap-3 text-[18px]">{g.topics.map((t) => <li key={t} className="border-t border-[var(--lead)]/30 pt-3">{t}</li>)}</ul>
            <a href="#join" className={cn(button, "mt-8 h-14 w-full text-[18px]")}>{g.seats ? "Sit in on one class" : "Join the waiting list"}</a>
          </div>
        </div>
      </div>
    </section>
  );
}

function Room() {
  return (
    <section className="py-20 md:py-28">
      <div className={cn(wrap, "grid gap-10 md:grid-cols-12 md:gap-6")}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`${ASSETS}/class.webp`} alt="A small class seen from the back row while a teacher draws a parabola on the board" loading="lazy" className="aspect-[3/2] w-full rounded-[6px] object-cover md:col-span-8" />
        <div className="md:col-span-4 md:self-end md:pl-6">
          <h2 className={cn(display, "text-[clamp(2.4rem,4vw,4.2rem)] leading-[0.92]")}>The teacher draws. Then you&nbsp;do</h2>
          <p className="mt-5 text-[18px] leading-relaxed text-[var(--soft)]">No slides and no shortcuts to learn by heart. Each class is two problems, done fully, with time to ask why.</p>
        </div>
        <ol className="grid gap-x-6 gap-y-8 border-t-3 border-[var(--lead)] pt-8 md:col-span-7 md:grid-cols-3">
          {[["Look", "Ten minutes with the question and no pen."], ["Draw", "Put it on paper, big. Most answers are in the picture."], ["Say it", "Explain it to the person next to you. Then you own it."]].map(([a, b]) => <li key={a}><p className={cn(display, "text-[34px] leading-none")}>{a}</p><p className="mt-3 text-[17px] leading-relaxed text-[var(--soft)]">{b}</p></li>)}
        </ol>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`${ASSETS}/desk.webp`} alt="Hands drawing a triangle on graph paper next to a steel tumbler of tea" loading="lazy" className="aspect-[4/3] w-full rounded-[6px] object-cover md:col-span-5" />
      </div>
    </section>
  );
}

const field = "h-14 w-full rounded-[6px] border-2 border-[var(--lead)] bg-white px-4 text-[18px] outline-none focus-visible:border-[var(--blue)] focus-visible:ring-3 focus-visible:ring-[var(--blue)]/40";

function Join() {
  const [sent, setSent] = useState(false);
  return (
    <section id="join" className="scroll-mt-16 bg-[var(--blue)] py-20 text-white md:py-28">
      <div className={cn(wrap, "grid gap-12 lg:grid-cols-2 lg:gap-24")}>
        <div>
          <h2 className={title}>The first class is&nbsp;free</h2>
          <p className="mt-6 max-w-[26em] text-[18px] leading-relaxed">Bring one problem you are stuck on. If it is not clear by the end, the second class is free too. First floor, 14 Temple Road, above the stationery shop.</p>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); setSent(true); }} onChange={() => setSent(false)} className="grid content-start gap-5 text-[17px] font-semibold sm:grid-cols-2">
          <label className="grid gap-2">Student<input name="name" required autoComplete="name" className={cn(field, "text-[var(--lead)]")} /></label>
          <label className="grid gap-2">Phone<input name="phone" type="tel" required autoComplete="tel" className={cn(field, "text-[var(--lead)]")} /></label>
          <label className="grid gap-2 sm:col-span-2">Group<select name="group" className={cn(field, "text-[var(--lead)]")}>{GROUPS.map((g) => <option key={g.id}>{g.name}, {g.for}</option>)}</select></label>
          <button type="submit" className={cn(button, "h-14 bg-[var(--yellow)] text-[18px] text-[var(--lead)] hover:bg-[#ffd061] focus-visible:ring-white sm:col-span-2")}>Save me a chair</button>
          <p role="status" className="min-h-6 text-[16px] font-medium sm:col-span-2">{sent ? "This is a preview, so nothing was sent. Connect the form to your own inbox." : ""}</p>
        </form>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="overflow-hidden bg-[var(--lead)] pt-14 text-[var(--paper)]">
      <div className={cn(wrap, "flex flex-col gap-8 text-[17px] md:flex-row md:justify-between")}>
        <p className="max-w-[28em] leading-relaxed">Proofwell is a made-up coaching class. Swap in your own groups, fees and address. The proof is real, and about 2,500 years old.</p>
        <nav aria-label="Footer" className="flex flex-wrap content-start gap-x-8 gap-y-2 font-medium">
          {LINKS.map((l) => <a key={l.href} href={l.href} className={cn("py-1.5 underline-offset-[6px] hover:underline", focus)}>{l.label}</a>)}
        </nav>
      </div>
      <p aria-hidden className={cn(display, "mt-8 select-none whitespace-nowrap text-center text-[25vw] leading-[0.82] text-[var(--yellow)]")}>Proofwell</p>
    </footer>
  );
}
