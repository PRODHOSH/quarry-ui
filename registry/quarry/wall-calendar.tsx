"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";

const DAY = 864e5;
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
const at = (day: string) => Date.parse(`${day}T00:00:00Z`);
const monthOf = (day: string) => day.slice(0, 7);
const shift = (month: string, by: number) => {
  const [y, m] = month.split("-").map(Number);
  return iso(Date.UTC(y, m - 1 + by, 1)).slice(0, 7);
};
const localToday = () => {
  const d = new Date();
  return iso(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
};
const never = () => () => {};
/** The same wobble for the same day, so the pen marks do not jump about. */
const wobble = (day: string, n: number) => {
  const s = Math.sin(at(day) / DAY * 12.9898 + n * 78.233) * 43758.5453;
  // Rounded, because servers and browsers disagree on the last few digits of a sine.
  return Math.round((s - Math.floor(s) - 0.5) * 1e4) / 1e4;
};

/** A quick circle drawn by hand: it starts loose, goes round once and overshoots. */
function ring(day: string) {
  const w = (n: number) => wobble(day, n), points = Array.from({ length: 15 }, (_, i) => {
    const a = -2.2 + (i / 14) * 7.1 + w(1) * 0.5, r = 1 + i * 0.008 + w(i + 2) * 0.07;
    return [50 + Math.cos(a) * 41 * r, 50 + Math.sin(a) * 37 * r].map((v) => Math.round(v * 100) / 100);
  });
  return points.slice(1, -1).reduce((d, p, i) => {
    const q = points[i + 2];
    return `${d}Q${p[0].toFixed(1)} ${p[1].toFixed(1)} ${((p[0] + q[0]) / 2).toFixed(1)} ${((p[1] + q[1]) / 2).toFixed(1)}`;
  }, `M${points[0][0].toFixed(1)} ${points[0][1].toFixed(1)}`);
}

/** One pull of a wide marker, a little uneven along both edges. */
const stroke = (day: string, a: number, b: number) => {
  const w = (n: number, by = 3) => (wobble(day, n) * by).toFixed(1), y = (base: number, n: number) => (base + wobble(day, n) * 3.4).toFixed(1);
  return `M${a} ${y(10, 1)}Q${(a + b) / 2} ${y(8.5, 2)} ${b} ${y(9.5, 3)}l${w(4, 1.4)} 11l${w(5, 1.4)} 10Q${(a + b) / 2} ${y(32, 6)} ${a} ${y(30.5, 7)}Z`;
};

export type Dates = { from: string; to?: string };

/**
 * A date picker that hangs on a wall. Months flip up over the rings, and the days you pick are circled in pen with a
 * marker line through the nights between. Works with one date or a range, and fully from the keyboard.
 */
export function WallCalendar({
  value,
  defaultValue,
  onChange,
  mode = "range",
  month: startMonth,
  min,
  max,
  isOff,
  pictures,
  locale = "en-GB",
  weekStart = 1,
  pen = "#d3261f",
  marker = "#ffd83d",
  footer,
  className,
}: {
  /** Days are written like 2027-03-14. */
  value?: Dates | null;
  defaultValue?: Dates | null;
  onChange?: (dates: Dates) => void;
  mode?: "single" | "range";
  /** The month it opens on, like 2027-03. Left out, it is the month of the value, or this month. */
  month?: string;
  min?: string;
  max?: string;
  /** Return true for days nobody can pick. They are crossed out. */
  isOff?: (day: string) => boolean;
  /** Up to twelve pictures, January first. Fewer than twelve and they repeat. */
  pictures?: string[];
  locale?: string;
  /** 0 for Sunday, 1 for Monday. */
  weekStart?: number;
  /** Colour of the pen. */
  pen?: string;
  /** Colour of the marker between the two days. */
  marker?: string;
  /** Something written along the bottom of the page. */
  footer?: ReactNode;
  className?: string;
}) {
  const root = useRef<HTMLDivElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const grab = useRef<string | null>(null);
  const uid = useId();
  const today = useSyncExternalStore(never, localToday, () => "");
  const [own, setOwn] = useState<Dates | null>(defaultValue ?? null);
  const dates = value === undefined ? own : value;
  const [picked, setMonth] = useState<string | null>(startMonth ?? (dates ? monthOf(dates.from) : null));
  const month = picked ?? monthOf(today || "2027-01-01");
  const [flip, setFlip] = useState<{ from: string; by: number; n: number } | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);

  const go = (to: string) => {
    if (to === month || (min && to < monthOf(min)) || (max && to > monthOf(max))) return;
    setFlip((f) => ({ from: month, by: to > month ? 1 : -1, n: (f?.n ?? 0) + 1 }));
    setMonth(to);
  };

  useEffect(() => {
    const el = top.current;
    if (!flip || !el) return;
    // Only the sheets fade. Fading the thing that turns would flatten it, and the picture would show through the back.
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches, shade = el.querySelector("[data-shade]");
    const down = "rotateX(0deg)", over = "rotateX(172deg)", mid = "rotateX(78deg) translateY(-1%)";
    const frames = flip.by > 0 ? [{ transform: down }, { transform: mid, offset: 0.46 }, { transform: over }] : [{ transform: over }, { transform: mid, offset: 0.54 }, { transform: down }];
    const time = still ? 1 : flip.by > 0 ? 620 : 560, a = el.animate(frames, { duration: time, easing: "cubic-bezier(0.45,0.05,0.3,1)", fill: "both" });
    shade?.animate([{ opacity: flip.by > 0 ? 0 : 0.5 }, { opacity: 0.35, offset: 0.4 }, { opacity: flip.by > 0 ? 0.6 : 0 }], { duration: time, fill: "both" });
    el.querySelector("[data-back]")?.animate(flip.by > 0 ? [{ opacity: 1 }, { opacity: 1, offset: 0.78 }, { opacity: 0 }] : [{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 1 }], { duration: time, fill: "both" });
    a.onfinish = () => setFlip(null);
    return () => {
      a.onfinish = null;
      a.cancel();
    };
  }, [flip]);

  // Moving with the arrow keys can cross into another month, so the focus follows once that page is there.
  useEffect(() => {
    if (!grab.current) return;
    root.current?.querySelector<HTMLElement>(`[data-live] [data-day="${grab.current}"]`)?.focus();
    grab.current = null;
  });

  const off = (d: string) => (min && d < min) || (max && d > max) || !!isOff?.(d);
  const choose = (d: string) => {
    if (off(d)) return;
    const next = mode === "single" || !dates || dates.to || d <= dates.from ? { from: d } : { from: dates.from, to: d };
    setOwn(next);
    setCursor(d);
    onChange?.(next);
  };
  const keys = (e: KeyboardEvent, d: string) => {
    const week = (new Date(at(d)).getUTCDay() - weekStart + 7) % 7, step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7, Home: -week, End: 6 - week }[e.key];
    let to = step === undefined ? "" : iso(at(d) + step * DAY);
    if (e.key === "PageUp" || e.key === "PageDown") {
      const m = shift(monthOf(d), e.key === "PageUp" ? -1 : 1), last = new Date(at(`${shift(m, 1)}-01`) - DAY).getUTCDate();
      to = `${m}-${String(Math.min(last, Number(d.slice(8)))).padStart(2, "0")}`;
    }
    if (!to) return;
    e.preventDefault();
    if ((min && to < min) || (max && to > max)) return;
    grab.current = to;
    setCursor(to);
    go(monthOf(to));
  };

  const say = (d: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, { timeZone: "UTC", ...o }).format(at(d));
  const page = (m: string, live: boolean) => {
    const first = `${m}-01`, lead = (new Date(at(first)).getUTCDay() - weekStart + 7) % 7, start = at(first) - lead * DAY;
    const stop = cursor && monthOf(cursor) === m ? cursor : dates && monthOf(dates.from) === m ? dates.from : today && monthOf(today) === m ? today : first;
    const pic = pictures?.length ? pictures[(Number(m.slice(5)) - 1) % pictures.length] : null;
    return (
      <div data-live={live || undefined} inert={!live} className="relative bg-[#fbf8f1] text-[#1f1c18] [background-image:linear-gradient(rgb(0_0_0/9%),transparent_9%)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {pic && <div className="p-[5%] pb-0"><img src={pic} alt="" className="aspect-[16/9] w-full object-cover" /></div>}
        <div className={cn("flex items-end justify-between px-[6%] pb-2", pic ? "pt-4" : "pt-9")}>
          <h3 id={live ? `${uid}t` : undefined} aria-live={live ? "polite" : undefined} className="text-[clamp(1.7rem,10cqw,2.6rem)] font-semibold leading-none tracking-[-0.045em]">
            {say(first, { month: "long" })} <span className="font-normal opacity-55">{m.slice(0, 4)}</span>
          </h3>
          <span className="-mb-1.5 flex">
            {[-1, 1].map((by) => (
              <button key={by} type="button" aria-label={by < 0 ? "Month before" : "Next month"} onClick={() => go(shift(m, by))} disabled={by < 0 ? !!min && m <= monthOf(min) : !!max && m >= monthOf(max)} className="grid size-10 place-items-center rounded-full transition-[background-color,scale] duration-150 hover:bg-black/7 active:scale-95 disabled:opacity-25 focus-visible:outline-2 focus-visible:outline-current">
                <svg aria-hidden viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={by < 0 ? "M4 12.5 10 6.5 16 12.5" : "M4 7.5 10 13.5 16 7.5"} /></svg>
              </button>
            ))}
          </span>
        </div>
        <table role="grid" aria-labelledby={live ? `${uid}t` : undefined} className="mx-[4%] w-[92%] table-fixed border-collapse">
          <thead><tr>{Array.from({ length: 7 }, (_, i) => <th key={i} scope="col" abbr={say(iso(start + i * DAY), { weekday: "long" })} className="pb-1 text-xs font-medium opacity-60">{say(iso(start + i * DAY), { weekday: "short" })}</th>)}</tr></thead>
          <tbody>
            {Array.from({ length: 6 }, (_, w) => {
              const days = Array.from({ length: 7 }, (_, i) => iso(start + (w * 7 + i) * DAY)), to = dates?.to;
              const a = to ? days.findIndex((d) => d >= dates.from && d <= to && monthOf(d) === m) : -1, b = to ? days.findLastIndex((d) => d >= dates.from && d <= to && monthOf(d) === m) : -1;
              const before = to ? Math.max(0, Math.floor((at(days[0]) - at(dates.from)) / DAY / 7) + 1) : 0;
              return (
                <tr key={w} className="relative h-[clamp(2.5rem,12.4cqw,3.1rem)] border-t border-[#1f1c18]/12">
                  {days.map((d, i) => {
                    const here = monthOf(d) === m, end = here && (d === dates?.from || d === to), inside = here && !!to && d > dates.from && d < to, no = off(d);
                    return (
                      <td key={d} aria-selected={end || inside} className="relative p-0 text-center">
                        {i === a && b >= a && (
                          <svg key={`${dates?.from}${to}`} aria-hidden viewBox="0 0 100 40" preserveAspectRatio="none" className="pointer-events-none absolute inset-y-0 left-0 h-full mix-blend-multiply motion-safe:animate-[wall-mark_.26s_cubic-bezier(.4,0,.3,1)_backwards]" style={{ width: `${(b - a + 1) * 100}%`, animationDelay: `${before * 0.2 + 0.08}s` }}>
                            <path d={stroke(d, (d === dates?.from ? 50 : 6) / (b - a + 1), 100 - (days[b] === to ? 50 : 6) / (b - a + 1))} fill={marker} fillOpacity=".85" />
                          </svg>
                        )}
                        {here && (
                          <button type="button" data-day={d} tabIndex={d === stop ? 0 : -1} aria-disabled={no || undefined} aria-current={d === today ? "date" : undefined} aria-label={say(d, { weekday: "long", day: "numeric", month: "long", year: "numeric" })} onClick={() => choose(d)} onKeyDown={(e) => keys(e, d)} className={cn("group/day absolute inset-0 grid place-items-center text-[clamp(1rem,4.6cqw,1.15rem)] font-medium tabular-nums transition-colors duration-100 focus-visible:z-10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-current", no ? "cursor-not-allowed" : "hover:bg-black/6")}>
                            <span className={cn("relative", no && "opacity-55")}>
                              {Number(d.slice(8))}
                              {d === today && <span className="absolute inset-x-0 -bottom-1 h-0.5 rounded-full" style={{ background: pen }} />}
                            </span>
                            {no && <svg aria-hidden viewBox="0 0 100 100" className="pointer-events-none absolute size-[58%] opacity-45"><path d={`M${20 + wobble(d, 4) * 14} 78 ${80 + wobble(d, 5) * 14} 24`} stroke="currentColor" strokeWidth="5" strokeLinecap="round" /></svg>}
                            {end && <svg key={d} aria-hidden viewBox="0 0 100 100" className="pointer-events-none absolute left-1/2 top-1/2 h-[118%] w-auto -translate-x-1/2 -translate-y-1/2 overflow-visible"><path pathLength={1} d={ring(d)} fill="none" stroke={pen} strokeWidth="5.5" strokeLinecap="round" className="[stroke-dasharray:1] motion-safe:animate-[wall-pen_.42s_cubic-bezier(.5,.1,.3,1)_backwards]" /></svg>}
                          </button>
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
        <div className="min-h-10 px-[6%] pb-4 pt-2 text-sm">{footer}</div>
      </div>
    );
  };

  // Going on, the old page lifts off the new one. Going back, the page you want swings down on top of the old one.
  const upper = flip?.by === 1 ? flip.from : month, under = flip?.by === -1 ? flip.from : month;
  return (
    <div ref={root} className={cn("relative w-full max-w-md select-none pt-4 [container-type:inline-size]", className)}>
      <style>{"@keyframes wall-pen{from{stroke-dashoffset:1}}@keyframes wall-mark{from{clip-path:inset(0 100% 0 0)}}"}</style>
      <div className="relative [perspective:2600px]">
        <span aria-hidden className="absolute inset-x-1 -bottom-1.5 top-6 bg-[#e6e0d3] shadow-[0_22px_30px_-12px_rgb(0_0_0/45%)]" />
        <span aria-hidden className="absolute inset-x-0.5 -bottom-[3px] top-6 bg-[#f1ecdf] shadow-[0_1px_1px_rgb(0_0_0/14%)]" />
        <div className="relative">{page(under, !flip || flip.by === 1)}</div>
        {flip && (
          <div key={flip.n} ref={top} className="absolute inset-x-0 top-0 z-10 origin-top [transform-style:preserve-3d]">
            <div className="[backface-visibility:hidden]">{page(upper, flip.by === -1)}</div>
            <div data-back aria-hidden className="absolute inset-0 bg-[#efe9dc] [backface-visibility:hidden] [transform:rotateX(180deg)]" />
            <div data-shade aria-hidden className="pointer-events-none absolute inset-0 bg-black/40 opacity-0 [backface-visibility:hidden]" />
          </div>
        )}
        <div aria-hidden className="pointer-events-none absolute inset-x-[4%] -top-3 z-20 flex justify-between">
          {Array.from({ length: 15 }, (_, i) => (
            <span key={i} className={cn("relative h-7 w-[9px]", Math.abs(i - 7) < 2 && "invisible")}>
              <span className="absolute -left-0.5 bottom-0 size-2.5 rounded-full bg-[#2a2622] shadow-[inset_0_1px_2px_#000]" />
              <span className="absolute left-0 top-0 h-[23px] w-[5px] rounded-full bg-[linear-gradient(90deg,#6f7377,#f5f6f7_45%,#7d8286)]" />
            </span>
          ))}
        </div>
        <svg aria-hidden viewBox="0 0 80 40" className="pointer-events-none absolute -top-6 left-1/2 z-20 w-16 -translate-x-1/2 overflow-visible"><path d="M2 36h22c8 0 6-22 16-22s8 22 16 22h22" fill="none" stroke="#8b9094" strokeWidth="4" strokeLinecap="round" /><path d="M2 35h22c8 0 6-22 16-22s8 22 16 22h22" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="1.2" /><circle cx="40" cy="9" r="6" fill="#4b4642" /><circle cx="38.5" cy="7.5" r="2" fill="#fff" fillOpacity=".6" /></svg>
      </div>
    </div>
  );
}
