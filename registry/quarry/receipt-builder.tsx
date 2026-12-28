"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { cn } from "@/lib/utils";

export type ReceiptItem = { id: string; name: string; note?: string; price: number };
type Row = { key: number; kind: "item" | "void" | "total" | "bar"; name: string; amount?: string };

/**
 * A pricing section with a till. Tick what you want and each line is printed as you go, changes of mind included.
 * Pay and the receipt is totalled, torn off along the teeth and handed to you.
 */
export function ReceiptBuilder({
  shop,
  lines = [],
  items,
  start = [],
  currency = "USD",
  period = "a month",
  tax,
  pay = "Pay and tear off",
  thanks = "Thank you, come again",
  onPay,
  body = "#e5532d",
  className,
}: {
  /** Name at the top of the receipt. */
  shop: string;
  /** Small print under the name, such as an address. */
  lines?: string[];
  items: ReceiptItem[];
  /** Ids ticked from the start. */
  start?: string[];
  currency?: string;
  period?: string;
  /** Share of tax to add, such as 0.2. */
  tax?: number;
  pay?: string;
  thanks?: string;
  onPay?: (ids: string[], total: number) => void;
  /** Colour of the printer. */
  body?: string;
  className?: string;
}) {
  const [picked, setPicked] = useState(start);
  const [rows, setRows] = useState<Row[]>(() => start.map((id, i) => ({ key: i, kind: "item", name: items.find((x) => x.id === id)?.name ?? "", amount: money(items.find((x) => x.id === id)?.price ?? 0, currency) })));
  const [torn, setTorn] = useState<{ rows: Row[]; id: number } | null>(null);
  const paper = useRef<HTMLDivElement>(null);
  const tall = useRef(0);
  const count = useRef(start.length);
  const light = useRef<HTMLSpanElement>(null);
  const busy = useRef(false);
  const sum = items.filter((x) => picked.includes(x.id)).reduce((t, x) => t + x.price, 0), due = sum * (1 + (tax ?? 0));

  const print = (more: Omit<Row, "key">[]) => setRows((r) => [...r, ...more.map((m) => ({ ...m, key: count.current++ }))]);
  const toggle = (item: ReceiptItem) => {
    const has = picked.includes(item.id);
    setPicked(has ? picked.filter((p) => p !== item.id) : [...picked, item.id]);
    // A till cannot take ink back, so a change of mind is printed too.
    print([has ? { kind: "void", name: item.name, amount: `-${money(item.price, currency)}` } : { kind: "item", name: item.name, amount: money(item.price, currency) }]);
  };
  const checkout = () => {
    if (busy.current || !picked.length) return;
    busy.current = true;
    const end: Omit<Row, "key">[] = [...(tax ? [{ kind: "item" as const, name: `Tax ${Math.round(tax * 100)}%`, amount: money(sum * tax, currency) }] : []), { kind: "total", name: `Total ${period}`, amount: money(due, currency) }, { kind: "bar", name: thanks }];
    const done = [...rows, ...end.map((m) => ({ ...m, key: count.current++ }))];
    setRows(done);
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTimeout(() => {
      setTorn({ rows: done, id: count.current });
      setRows([]);
      setPicked([]);
      tall.current = 0;
      busy.current = false;
      onPay?.(picked, due);
    }, calm ? 60 : 1150);
  };

  // New lines push the paper up in small jerks, one row of dots at a time.
  useLayoutEffect(() => {
    const el = paper.current;
    if (!el) return;
    const h = el.offsetHeight, grew = h - tall.current, first = tall.current === 0;
    tall.current = h;
    if (grew <= 0 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const from = first ? h : grew, ms = Math.min(1000, 160 + from * 7);
    const a = el.animate([{ transform: `translateY(${from}px)` }, { transform: "none" }], { duration: ms, easing: `steps(${Math.max(4, Math.round(from / 4))}, end)` });
    const b = light.current?.animate([{ opacity: 1 }, { opacity: 0.25 }], { duration: 90, iterations: Math.ceil(ms / 90), direction: "alternate" });
    return () => {
      if (a.playState === "running") return;
      b?.cancel();
    };
  }, [rows]);
  useEffect(() => {
    if (!torn) return;
    document.getElementById(`receipt-${torn.id}`)?.focus({ preventScroll: true });
  }, [torn]);

  return (
    <div className={cn("@container w-full", className)} style={{ "--till": body } as CSSProperties}>
      <div className="mx-auto grid max-w-5xl grid-cols-1 items-end gap-x-[6cqw] gap-y-12 @3xl:grid-cols-[1.1fr_1fr]">
        <fieldset className="min-w-0 self-center">
          <legend className="sr-only">Choose what you need</legend>
          <ul className="border-t-2 border-current">
            {items.map((x) => {
              const has = picked.includes(x.id);
              return (
                <li key={x.id} className="border-b border-current/25">
                  <label className="group/row flex cursor-pointer items-center gap-4 py-[clamp(.9rem,2cqw,1.35rem)]">
                    <input type="checkbox" checked={has} onChange={() => toggle(x)} className="peer sr-only" />
                    <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-[5px] border-2 border-current outline-offset-2 transition-[scale,background-color] duration-150 peer-checked:bg-[var(--till)] peer-focus-visible:outline-2 group-active/row:scale-90">
                      <svg viewBox="0 0 24 24" className="size-6 overflow-visible" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 13l5 5L20 5" pathLength="1" strokeDasharray="1" className="transition-[stroke-dashoffset] duration-200 [transition-timing-function:cubic-bezier(.23,1,.32,1)]" strokeDashoffset={has ? 0 : 1} style={{ opacity: has ? 1 : 0 }} /></svg>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[clamp(1.15rem,2.6cqw,1.6rem)] font-semibold leading-tight">{x.name}</span>
                      {x.note && <span className="mt-0.5 block text-sm opacity-75">{x.note}</span>}
                    </span>
                    <span className="shrink-0 text-lg tabular-nums">{money(x.price, currency)}</span>
                  </label>
                </li>
              );
            })}
          </ul>
          <button type="button" onClick={checkout} disabled={!picked.length} className="mt-7 inline-flex h-14 items-center gap-3 rounded-full bg-current px-7 text-base font-semibold transition-[scale,opacity] duration-150 active:scale-[.97] disabled:opacity-40">
            <span className="text-[var(--till-ground,#fff)]">{pay}</span>
            <span className="tabular-nums text-[var(--till-ground,#fff)] opacity-75">{money(due, currency)}</span>
          </button>
          <p className="sr-only" aria-live="polite">{`Total ${money(due, currency)} ${period}`}</p>
        </fieldset>

        <div className="relative mx-auto w-full max-w-[21rem] pt-6">
          {/* The paper comes up out of the slot. Everything still inside the printer is cut off. */}
          <div className="relative z-10 mx-[9%] flex min-h-[23rem] flex-col justify-end overflow-hidden pt-8 [clip-path:inset(0_-40px_0_-40px)]">
            <div ref={paper} className="drop-shadow-[0_10px_12px_rgb(30_15_5/22%)]">
              <Paper shop={shop} lines={lines} rows={rows} />
            </div>
          </div>
          <Printer light={light} />
          {torn && (
            <div key={torn.id} id={`receipt-${torn.id}`} tabIndex={-1} aria-label="Your receipt" className="absolute inset-x-[9%] bottom-[7.5rem] z-20 outline-none">
              <Tear>
                <Paper shop={shop} lines={lines} rows={torn.rows} ripped />
              </Tear>
              <button type="button" onClick={() => setTorn(null)} className="absolute -right-3 -top-3 grid size-10 place-items-center rounded-full bg-[#1e1a17] text-white transition-[scale] duration-150 active:scale-95" aria-label="Put the receipt away">
                <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const money = (v: number, currency: string) => new Intl.NumberFormat("en", { style: "currency", currency, minimumFractionDigits: v % 1 ? 2 : 0 }).format(v);
/** The teeth of the cutter, along the top and, once torn, the bottom. */
const teeth = (bottom: boolean) => {
  const n = 26, out: string[] = [];
  for (let i = 0; i <= n * 2; i++) out.push(`${((i / (n * 2)) * 100).toFixed(2)}% ${i % 2 ? 0 : 6}px`);
  if (bottom) for (let i = n * 2; i >= 0; i--) out.push(`${((i / (n * 2)) * 100).toFixed(2)}% calc(100% - ${i % 2 ? 0 : 6}px)`);
  else out.push("100% 100%", "0 100%");
  return `polygon(${out.join(",")})`;
};

function Paper({ shop, lines, rows, ripped = false }: { shop: string; lines: string[]; rows: Row[]; ripped?: boolean }) {
  return (
    <div
      className={cn("bg-[#fffdf7] bg-[linear-gradient(90deg,rgb(90_60_20/11%),transparent_7%_90%,rgb(90_60_20/9%))] px-5 pt-7 font-mono text-[13px] leading-[1.55] text-[#2a2724]", ripped ? "pb-8" : "pb-3")}
      style={{ clipPath: teeth(ripped) }}
    >
      <p className="text-center text-2xl font-black leading-none tracking-tight" style={{ fontFamily: "var(--receipt-font, inherit)" }}>{shop}</p>
      {lines.map((l) => <p key={l} className="mt-1 text-center text-xs first-of-type:mt-2">{l}</p>)}
      <p aria-hidden className="my-2 overflow-hidden whitespace-nowrap opacity-60">{"- ".repeat(40)}</p>
      <ul>
        {rows.map((r) => (
          <li key={r.key}>
            {r.kind === "bar" ? (
              <div className="pt-3 text-center">
                <span aria-hidden className="block h-11" style={{ background: BARS }} />
                <p className="mt-2 text-xs">{r.name}</p>
              </div>
            ) : r.kind === "total" ? (
              <p className="mt-2 flex justify-between border-t-2 border-dashed border-current/60 pt-2 text-[17px] font-bold"><span>{r.name}</span><span className="tabular-nums">{r.amount}</span></p>
            ) : (
              <p className="flex justify-between gap-3"><span className="truncate">{r.kind === "void" ? `VOID ${r.name}` : r.name}</span><span className="tabular-nums">{r.amount}</span></p>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

const BARS = `linear-gradient(90deg,${(() => {
  let x = 0, seed = 7;
  const out: string[] = [];
  while (x < 100) {
    seed = (seed * 73 + 41) % 101;
    const a = 0.7 + (seed % 4) * 0.55, b = 0.7 + (seed % 3) * 0.6;
    out.push(`#2a2724 ${x.toFixed(2)}% ${Math.min(100, x + a).toFixed(2)}%`, `transparent ${Math.min(100, x + a).toFixed(2)}% ${Math.min(100, x + a + b).toFixed(2)}%`);
    x += a + b;
  }
  return out.join(",");
})()})`;

/** Rips from left to right, then lets go. Drag it about, it swings from where you hold it. */
function Tear({ children }: { children: React.ReactNode }) {
  const el = useRef<HTMLDivElement>(null);
  const s = useRef({ x: 0, y: 0, a: 0, vx: 0, vy: 0, va: 0, tx: 0, ty: 0, held: false, raf: 0, last: 0, px: 0, py: 0 });
  const wake = () => {
    const m = s.current;
    if (m.raf) return;
    m.last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.03, (now - m.last) / 1000);
      m.last = now;
      const k = m.held ? 520 : 120, d = Math.exp(-dt * (m.held ? 30 : 13));
      m.vx = (m.vx + (m.tx - m.x) * k * dt) * d;
      m.vy = (m.vy + (m.ty - m.y) * k * dt) * d;
      m.va = (m.va + ((m.held ? m.vx * 0.012 : -3.2) - m.a) * 90 * dt) * Math.exp(-dt * 9);
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      m.a += m.va * dt;
      if (el.current) el.current.style.transform = `translate(${m.x}px, ${m.y}px) rotate(${m.a}deg)`;
      m.raf = m.held || Math.abs(m.vx) + Math.abs(m.vy) + Math.abs(m.va) > 0.4 ? requestAnimationFrame(tick) : 0;
    };
    m.raf = requestAnimationFrame(tick);
  };
  useEffect(() => {
    const m = s.current, calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (calm) {
      if (el.current) el.current.style.transform = "translateY(-26px) rotate(-2deg)";
      return;
    }
    const rip = el.current!.animate([{ transform: "none" }, { transform: "rotate(-1.2deg) translateY(-3px)" }, { transform: "rotate(-2.6deg) translateY(-9px)" }], { duration: 260, easing: "cubic-bezier(.4,0,1,1)" });
    rip.finished.then(() => {
      Object.assign(m, { y: -9, a: -2.6, vy: -420, va: -26, ty: -30 });
      wake();
    }).catch(() => {});
    return () => {
      rip.cancel();
      cancelAnimationFrame(m.raf);
      m.raf = 0;
    };
  }, []);
  return (
    <div
      ref={el}
      className="origin-bottom-right cursor-grab touch-none select-none drop-shadow-[0_22px_24px_rgb(30_15_5/30%)] active:cursor-grabbing"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        Object.assign(s.current, { held: true, px: e.clientX - s.current.x, py: e.clientY - s.current.y });
        wake();
      }}
      onPointerMove={(e) => {
        if (!s.current.held) return;
        Object.assign(s.current, { tx: e.clientX - s.current.px, ty: e.clientY - s.current.py });
        wake();
      }}
      onPointerUp={() => void (s.current.held = false)}
      onPointerCancel={() => void (s.current.held = false)}
    >
      {children}
    </div>
  );
}

function Printer({ light }: { light: React.RefObject<HTMLSpanElement | null> }) {
  return (
    <div aria-hidden className="relative">
      <div className="absolute inset-x-[5%] -top-2 h-5 rounded-[6px] bg-[#1b1715] shadow-[inset_0_3px_5px_#000]" />
      <div className="relative z-10 h-[7.5rem] rounded-[14px_14px_26px_26px] bg-[linear-gradient(color-mix(in_oklab,var(--till)_84%,#fff),var(--till)_18%_70%,color-mix(in_oklab,var(--till)_78%,#2a0d02))] shadow-[inset_0_2px_0_rgb(255_255_255/45%),inset_0_-8px_14px_rgb(60_15_0/25%),0_26px_34px_-16px_rgb(40_15_5/55%)]">
        <div className="absolute inset-x-[5%] top-0 h-2 rounded-b-md" style={{ background: "repeating-linear-gradient(90deg,#e8e4dc 0 3px,#8d877e 3px 5px)" }} />
        <div className="absolute inset-x-[8%] top-7 h-px bg-black/20 shadow-[0_1px_0_rgb(255_255_255/30%)]" />
        <div className="absolute bottom-7 left-[9%] flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-full bg-[#fff4e2] shadow-[inset_0_-3px_4px_rgb(90_50_20/25%),0_2px_3px_rgb(60_15_0/35%)]"><span className="h-3.5 w-3 border-b-2 border-dashed border-[#2a1a10] bg-[linear-gradient(#2a1a10,#2a1a10)] bg-[length:100%_2px] bg-no-repeat" /></span>
          <span className="relative size-2.5 rounded-full bg-[#5e1c0a]"><span ref={light} className="absolute inset-0 rounded-full bg-[#ffe08a] opacity-30 shadow-[0_0_8px_#ffe08a]" /></span>
        </div>
        <div className="absolute bottom-7 right-[9%] grid grid-cols-7 gap-1.5">{Array.from({ length: 21 }, (_, i) => <span key={i} className="size-1.5 rounded-full bg-black/35 shadow-[0_1px_0_rgb(255_255_255/25%)]" />)}</div>
      </div>
    </div>
  );
}
