"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";

type Stage = "write" | "fold" | "sent";
const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * A contact form that is a real letter. Send it and the paper folds in three, slides into its envelope, the flap
 * comes down and a wax seal is pressed on. If sending fails, the letter opens again with every word still there.
 */
export function LetterForm({
  onSend,
  greeting = "Dear friend,",
  children,
  sign = "Send it",
  seal = "Q",
  wax = "#b3241c",
  envelope = "#d8ab74",
  paper = "#fdf8ec",
  ink = "#2b2a33",
  thanks = "On its way",
  note = "We read every letter, and answer within two days.",
  className,
}: {
  /** Gets the filled in form. Return a promise to keep the letter waiting, and throw to hand it back. */
  onSend?: (data: FormData) => void | Promise<void>;
  /** First line of the letter. */
  greeting?: string;
  /** The lines of the letter. Use LetterLine for the gaps to fill in. */
  children: ReactNode;
  sign?: string;
  /** One or two letters pressed into the wax. */
  seal?: string;
  wax?: string;
  envelope?: string;
  paper?: string;
  ink?: string;
  thanks?: string;
  note?: string;
  className?: string;
}) {
  const [stage, setStage] = useState<Stage>("write");
  const [error, setError] = useState("");
  const form = useRef<HTMLFormElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const run = useRef<Animation[]>([]);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    const running = run;
    return () => {
      alive.current = false;
      running.current.forEach((a) => a.cancel());
    };
  }, []);

  const post = async (data: FormData) => {
    const el = root.current!, calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const part = (name: string) => el.querySelector<HTMLElement>(`[data-part=${name}]`)!;
    const move = (name: string, frames: Keyframe[], ms: number, easing = "cubic-bezier(.77,0,.175,1)") => {
      const a = part(name).animate(frames, { duration: calm ? 1 : ms, easing, fill: "both" });
      run.current.push(a);
      return a.finished;
    };
    // Sending and folding happen together. The seal goes on only once the letter has really gone.
    const sending = Promise.resolve().then(() => onSend?.(data)).then(() => "", (err: unknown) => (err instanceof Error && err.message) || "The letter came back.");
    await pause(calm ? 0 : 80);
    await move("low", [{ transform: "rotateX(0)" }, { transform: "rotateX(180deg)" }], 600);
    await move("top", [{ transform: "rotateX(0)" }, { transform: "rotateX(-180deg)" }], 600);
    const sheet = part("sheet"), deep = part("front").offsetHeight, fit = (part("front").offsetWidth * 0.93) / sheet.offsetWidth, rest = deep * 0.24, high = rest - (deep + (sheet.offsetHeight / 3) * fit) / 2 - 6;
    const rise = [{ transform: `translateY(${rest + 90}px) rotate(2.5deg)`, opacity: 0 }, { transform: `translateY(${rest}px)`, opacity: 1 }];
    await Promise.all([move("back", rise, 560, "cubic-bezier(.23,1,.32,1)"), move("front", rise, 560, "cubic-bezier(.23,1,.32,1)"), move("sheet", [{ transform: "none" }, { transform: `translateY(${high}px) scale(${fit})` }], 560)]);
    await move("sheet", [{ transform: `translateY(${high}px) scale(${fit})` }, { transform: `translateY(${rest}px) scale(${fit})` }], 540, "cubic-bezier(.32,.72,0,1)");
    await Promise.all([move("lid", [{ opacity: 1 }, { opacity: 0 }], 1), move("flap", [{ transform: "rotateX(180deg)", opacity: 1 }, { transform: "rotateX(0)", opacity: 1 }], 480)]);
    const problem = await sending;
    if (problem) throw new Error(problem);
    await move("seal", [{ transform: "translate(-50%,-50%) scale(1.7)", opacity: 0 }, { transform: "translate(-50%,-50%) scale(.93)", opacity: 1, offset: 0.65 }, { transform: "translate(-50%,-50%)", opacity: 1 }], 360, "cubic-bezier(.3,0,.5,1)");
    await pause(calm ? 0 : 420);
    // Turn it over to the address.
    await Promise.all([move("sheet", [{ opacity: 1 }, { opacity: 0 }], 1), move("back", [{ opacity: 1 }, { opacity: 0 }], 1), move("front", [{ transform: `translateY(${rest}px)` }, { transform: "translateY(0)" }], 820), move("turn", [{ transform: "rotateY(0) rotateZ(0)" }, { transform: "rotateY(180deg) rotateZ(1.5deg)" }], 820)]);
  };

  const send = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (stage !== "write") return;
    const data = new FormData(e.currentTarget);
    setError("");
    setStage("fold");
    try {
      // Let the folded copy appear before it is moved.
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      await post(data);
      if (alive.current) setStage("sent");
    } catch (err) {
      if (!alive.current) return;
      // Everything runs backwards, and the words are still there.
      for (const a of run.current.splice(0).reverse()) {
        a.playbackRate = -2.4;
        a.play();
        await a.finished.catch(() => {});
      }
      setStage("write");
      setError(err instanceof Error ? err.message : "The letter came back.");
    }
  };
  const again = () => {
    form.current?.reset();
    run.current.splice(0).forEach((a) => a.cancel());
    setStage("write");
    requestAnimationFrame(() => form.current?.querySelector<HTMLElement>("input,textarea")?.focus());
  };

  const folded = stage !== "write", face = "absolute inset-0 [backface-visibility:hidden]";
  const kraft = "bg-[linear-gradient(170deg,color-mix(in_oklab,var(--env)_90%,#fff),var(--env)_55%,color-mix(in_oklab,var(--env)_90%,#5a3208))]";

  return (
    <div ref={root} className={cn("@container relative isolate w-full max-w-2xl", className)} style={{ "--wax": wax, "--env": envelope, "--paper": paper, "--ink": ink } as CSSProperties}>
      {folded && (
        <div data-part="back" aria-hidden className={cn("absolute inset-x-[2%] top-1/2 z-0 -mt-[30%] aspect-[1.6] opacity-0", stage === "sent" && "invisible")}>
          <span className="absolute inset-0 rounded-[5px] bg-[color-mix(in_oklab,var(--env)_66%,#2c1604)] shadow-[0_34px_60px_-28px_rgb(40_25_10/70%)]" />
          <Lining data-part="lid" className="absolute inset-x-0 bottom-full h-[58%] -scale-y-100" />
        </div>
      )}
      <div data-part="sheet" className="relative z-10 [perspective:1800px]">
        <form
          ref={form}
          onSubmit={send}
          inert={folded}
          className={cn("relative rounded-[3px] bg-[var(--paper)] px-[8cqw] pb-[7cqw] pt-[8cqw] text-[clamp(1.2rem,3.7cqw,1.65rem)] leading-[1.75] text-[var(--ink)] shadow-[0_1px_1px_rgb(40_25_10/14%),0_24px_50px_-22px_rgb(40_25_10/45%)]", folded && "invisible")}
        >
          <span aria-hidden className="pointer-events-none absolute inset-0 rounded-[3px] bg-[linear-gradient(transparent_calc(33.33%-14px),rgb(90_60_20/6%)_33.33%,rgb(255_255_255/60%)_calc(33.33%+1px),transparent_calc(33.33%+16px),transparent_calc(66.66%-14px),rgb(90_60_20/6%)_66.66%,rgb(255_255_255/60%)_calc(66.66%+1px),transparent_calc(66.66%+16px))]" />
          <p className="relative">{greeting}</p>
          <div className="relative mt-[.9em] space-y-[.9em]">{children}</div>
          <div className="relative mt-[1.4em] flex flex-wrap items-center gap-x-5 gap-y-2">
            <button type="submit" className="group/send inline-flex h-12 items-center gap-2.5 rounded-full bg-[var(--ink)] pl-5 pr-4 text-base font-medium leading-none text-[var(--paper)] transition-[scale] duration-150 active:scale-[.97]">
              {sign}
              <svg viewBox="0 0 24 24" className="size-5 transition-transform duration-200 [transition-timing-function:cubic-bezier(.23,1,.32,1)] group-hover/send:translate-x-0.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6.5h18v11H3zM3 7l9 6.5L21 7" /></svg>
            </button>
            <p role="alert" className="text-base leading-snug text-[#b3241c]">{error}</p>
          </div>
        </form>
        {folded && (
          <div aria-hidden className={cn("absolute inset-0 [transform-style:preserve-3d]", stage === "sent" && "invisible")}>
            <Third form={form} at={1} className="absolute inset-x-0 top-1/3 h-1/3" />
            <div data-part="low" className="absolute inset-x-0 bottom-0 h-1/3 origin-top [transform-style:preserve-3d]">
              <Third form={form} at={2} className={face} />
              <span className={cn(face, "bg-[linear-gradient(color-mix(in_oklab,var(--paper)_88%,#7a5a30),var(--paper)_26%)] [transform:rotateX(180deg)_translateZ(.6px)]")} />
            </div>
            <div data-part="top" className="absolute inset-x-0 top-0 h-1/3 origin-bottom [transform-style:preserve-3d]">
              <Third form={form} at={0} className={face} />
              <span className={cn(face, "bg-[linear-gradient(0deg,color-mix(in_oklab,var(--paper)_88%,#7a5a30),var(--paper)_26%)] shadow-[0_0_24px_-6px_rgb(40_25_10/35%)] [transform:rotateX(180deg)_translateZ(1.2px)]")} />
            </div>
          </div>
        )}
      </div>
      {folded && (
        <div data-part="front" className="absolute inset-x-[2%] top-1/2 z-20 -mt-[30%] aspect-[1.6] opacity-0 [perspective:1800px]">
          <div data-part="turn" className="absolute inset-0 [transform-style:preserve-3d]">
            <div aria-hidden className={cn(face, "drop-shadow-[0_-1px_1px_rgb(60_30_5/22%)]")}>
              <span className={cn("absolute inset-0 rounded-[5px]", kraft)} style={{ clipPath: "polygon(0 0,50% 52%,100% 0,100% 100%,0 100%)" }} />
              <span className="absolute inset-0 rounded-[5px]" style={{ clipPath: "polygon(0 100%,50% 46%,100% 100%)", background: "linear-gradient(rgb(255 255 255/.22),rgb(80 40 5/.06))" }} />
              <svg viewBox="0 0 160 100" preserveAspectRatio="none" className="absolute inset-0 size-full" fill="none" stroke="#5a3208" strokeOpacity=".28" strokeWidth=".35"><path d="M0 100 50 50.5M160 100 110 50.5" /></svg>
            </div>
            <div data-part="flap" aria-hidden className="absolute inset-x-0 top-0 h-[58%] origin-top opacity-0 [transform-style:preserve-3d]">
              <span className={cn(face, "drop-shadow-[0_3px_4px_rgb(60_30_5/30%)]")}>
                <span className={cn("absolute inset-0", kraft)} style={{ clipPath: FLAP }} />
              </span>
              <Lining className={cn(face, "[transform:rotateX(180deg)]")} />
            </div>
            <span data-part="seal" aria-hidden className="absolute left-1/2 top-[54%] block w-[21%] opacity-0 [backface-visibility:hidden]">
              <Seal letters={seal} />
            </span>
            <div className={cn(face, "rounded-[5px] shadow-[0_34px_60px_-28px_rgb(40_25_10/70%)] [transform:rotateY(180deg)]", kraft)} aria-live="polite">
              {stage === "sent" && (
                <div className="flex size-full flex-col justify-between p-[6cqw] text-[var(--ink)]">
                  <Stamp />
                  <div className="mt-auto max-w-[62%]">
                    <p className="text-[clamp(1.9rem,8.5cqw,4rem)] leading-[.95]">{thanks}</p>
                    <p className="mt-2 text-[clamp(.95rem,2.6cqw,1.15rem)] leading-snug opacity-80">{note}</p>
                    <button type="button" onClick={again} className="mt-4 text-base underline decoration-1 underline-offset-4 transition-opacity duration-150 hover:opacity-70">Write another</button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const FLAP = "polygon(0 0,100% 0,100% 3%,54% 96%,51.5% 99%,48.5% 99%,46% 96%,0 3%)";

/** The patterned paper inside the envelope. */
function Lining({ className, ...rest }: React.ComponentProps<"span">) {
  return (
    <span {...rest} className={cn("block", className)}>
      <span className="absolute inset-0 bg-[color-mix(in_oklab,var(--env)_80%,#fff)]" style={{ clipPath: FLAP }} />
      <span className="absolute inset-x-[4%] top-0 h-[92%]" style={{ clipPath: FLAP, background: "repeating-linear-gradient(135deg,var(--wax) 0 5px,color-mix(in oklab,var(--wax) 18%,#fff6e6) 5px 13px)" }} />
    </span>
  );
}

/** Warm wax pressed by hand, so no two edges are the same. */
function Seal({ letters }: { letters: string }) {
  const edge = Array.from({ length: 60 }, (_, i) => {
    const a = (i / 60) * Math.PI * 2, r = 44 + Math.sin(a * 3 + 1) * 2.4 + Math.sin(a * 7) * 1.5 + Math.sin(a * 2 + 4) * 1.7;
    return `${(50 + Math.cos(a) * r).toFixed(1)} ${(50 + Math.sin(a) * r).toFixed(1)}`;
  }).join("L");
  return (
    <svg viewBox="0 0 100 100" className="block w-full overflow-visible drop-shadow-[0_4px_5px_rgb(50_15_5/45%)]">
      <defs>
        <filter id="letter-wax" x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur in="SourceAlpha" stdDeviation="2.2" result="b" />
          <feSpecularLighting in="b" surfaceScale="4.5" specularConstant=".85" specularExponent="22" lightingColor="#fff" result="s"><feDistantLight azimuth="235" elevation="48" /></feSpecularLighting>
          <feComposite in="s" in2="SourceAlpha" operator="in" result="s" />
          <feDiffuseLighting in="b" surfaceScale="3.5" diffuseConstant="1.05" lightingColor="#fff" result="d"><feDistantLight azimuth="235" elevation="58" /></feDiffuseLighting>
          <feComposite in="SourceGraphic" in2="d" operator="arithmetic" k1="1.08" result="c" />
          <feComposite in="s" in2="c" operator="arithmetic" k2=".5" k3="1" />
          <feComposite in2="SourceAlpha" operator="in" />
        </filter>
      </defs>
      <path d={`M${edge}Z`} fill="var(--wax)" filter="url(#letter-wax)" />
      <circle cx="50" cy="50" r="31" fill="color-mix(in oklab,var(--wax) 88%,#000)" />
      <circle cx="50" cy="50" r="31" fill="none" stroke="#000" strokeOpacity=".35" strokeWidth="2" />
      <path d="M22.500 62a31 31 0 0 0 55 0" fill="none" stroke="#fff" strokeOpacity=".28" strokeWidth="1.4" />
      <g textAnchor="middle" fontSize="42" fontWeight="700">
        <text x="49.3" y="63" fill="#000" fillOpacity=".4">{letters}</text>
        <text x="50.7" y="65" fill="#fff" fillOpacity=".3">{letters}</text>
        <text x="50" y="64" fill="color-mix(in oklab,var(--wax) 94%,#fff)">{letters}</text>
      </g>
    </svg>
  );
}

function Stamp() {
  return (
    <span aria-hidden className="absolute right-[5cqw] top-[5cqw] block w-[19cqw] rotate-3">
      <svg viewBox="0 0 80 96" className="block w-full drop-shadow-[0_2px_2px_rgb(60_30_5/35%)]">
        <path fill="#fbf5e6" d={`M0 0${"h2a2 2 0 0 0 4 0h2".repeat(10)}${"v2a2 2 0 0 0 0 4v2".repeat(12)}${"h-2a2 2 0 0 0 -4 0h-2".repeat(10)}${"v-2a2 2 0 0 0 0 -4v-2".repeat(12)}z`} />
        <path d="M8 8h64v80H8z" fill="color-mix(in oklab,var(--wax) 86%,#fff)" />
        <circle cx="52" cy="30" r="11" fill="#fbe3b0" />
        <path d="M8 66c10-8 20-8 32 0s22 6 32-2v24H8z" fill="#1f3b4d" />
        <path d="M8 74c12-6 20-5 32 1s22 5 32-1v14H8z" fill="#16293a" />
        <path d="M26 60 40 30v30zM43 60V36l13 24zM22 63h38l-6 8H28z" fill="#fbf5e6" />
      </svg>
      {/* The postmark lands a moment after the envelope has turned. */}
      <svg viewBox="0 0 150 60" className="absolute -left-[70%] top-[14%] w-[175%] -rotate-6 text-[var(--ink)] opacity-70 motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-125 motion-safe:duration-300" fill="none" stroke="currentColor" strokeWidth="1.6">
        <circle cx="30" cy="30" r="25" /><circle cx="30" cy="30" r="17" strokeWidth="1" />
        <path d="M58 14q11-7 22 0t22 0 22 0 22 0M60 24q11-7 22 0t22 0 22 0 20 0M60 34q11-7 22 0t22 0 22 0 20 0M58 44q11-7 22 0t22 0 22 0 22 0" />
        <path d="M20 30h20M30 20v20" strokeWidth="1.2" />
      </svg>
    </span>
  );
}

/** A gap in the letter for someone to fill in. It grows with what they write. */
export function LetterLine({ name, label, hint, type = "text", required, long, wide }: { name: string; label: string; hint?: string; type?: string; required?: boolean; /** Several lines. */ long?: boolean; /** Take the whole line. */ wide?: boolean }) {
  const look = "rounded-none border-0 border-b-2 border-dotted border-current/35 bg-transparent px-1 leading-[1.45] text-[var(--wax)] outline-none transition-[border-color] duration-150 placeholder:text-current placeholder:opacity-35 focus:border-solid focus:border-[var(--wax)] [field-sizing:content]";
  return long ? (
    <textarea name={name} aria-label={label} placeholder={hint ?? label} required={required} rows={3} className={cn(look, "block min-h-[4.4em] w-full resize-none")} />
  ) : (
    <input name={name} type={type} aria-label={label} placeholder={hint ?? label} required={required} autoComplete={type === "email" ? "email" : name === "name" ? "name" : undefined} className={cn(look, "min-w-[5em] max-w-full", wide && "w-full")} />
  );
}

/** Copies the written letter as it looks now and shows one third of it. */
function Third({ form, at, className }: { form: React.RefObject<HTMLFormElement | null>; at: number; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const from = form.current;
    if (!from || !box.current) return;
    const copy = from.cloneNode(true) as HTMLFormElement, was = from.querySelectorAll<HTMLInputElement>("input,textarea");
    copy.querySelectorAll<HTMLInputElement>("input,textarea").forEach((el, i) => {
      el.removeAttribute("name");
      el.value = was[i].value;
      Object.assign(el.style, { width: `${was[i].offsetWidth}px`, height: `${was[i].offsetHeight}px`, minWidth: "0", resize: "none" });
    });
    copy.style.cssText = `position:absolute;left:0;top:${(-at * 100)}%;width:100%;height:300%;visibility:visible;box-shadow:none`;
    box.current.replaceChildren(copy);
  }, [form, at]);
  return <div ref={box} inert className={cn("overflow-hidden", className)} />;
}
