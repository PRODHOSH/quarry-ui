"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { AGENT_ICONS } from "@/components/site/agent-icons";
import { ComponentThumb, useSeen } from "@/components/site/component-thumb";
import { CopyButton } from "@/components/site/copy-button";
import { usePreviews } from "@/components/site/use-previews";
import { NAMESPACE_SETUP } from "@/lib/site";
import type { ThemeId } from "@/lib/themes";
import { cn } from "@/lib/utils";

const ASKS: { say: string; name: string; title: string; theme: ThemeId }[] = [
  { say: "Add the lock code from @quarry to my login page", name: "lock-code", title: "Lock Code", theme: "sunlight" },
  { say: "Find a footer with water in it from @quarry", name: "pool-footer", title: "Pool Footer", theme: "flare" },
  { say: "What does @quarry have for picking dates?", name: "wall-calendar", title: "Wall Calendar", theme: "sunlight" },
];

/** Milliseconds per letter, then when each step lands after the last letter, and how long the result stays. */
const LETTER = 34, STEPS = [500, 1300, 2100], SHOW = 2500, STAY = 6500, TICK = 50;

/** What asking for a component looks like, from the sentence to the thing on the page. */
export function AskDemo() {
  const [at, setAt] = useState(0);
  const [time, setTime] = useState(0);
  const [box, seen] = useSeen("0px");
  const on = usePreviews(), ask = ASKS[at], typed = ask.say.length * LETTER, end = typed + SHOW + STAY;
  // With previews paused, everything is simply there.
  const now = on ? time : end;

  useEffect(() => {
    if (!seen || !on) return;
    const id = setInterval(() => setTime((t) => t + TICK), TICK);
    return () => clearInterval(id);
  }, [seen, on]);
  const done = on && time >= end;
  useEffect(() => {
    if (!done) return;
    const id = setTimeout(() => { setAt((i) => (i + 1) % ASKS.length); setTime(0); });
    return () => clearTimeout(id);
  }, [done]);

  const letters = Math.min(ask.say.length, Math.floor(now / LETTER)), shown = now > typed + SHOW;
  const steps = ["Searched @quarry", `Found ${ask.title}`, "Added it to your project"];

  return (
    <div ref={box} className="grid overflow-hidden rounded-2xl border lg:grid-cols-[1fr_1.15fr]">
      <div className="flex min-w-0 flex-col gap-7">
        <ul className="flex grow flex-col divide-y border-b">
          {ASKS.map((a, i) => (
            <li key={a.name} className={cn("flex grow items-center justify-between gap-3 pr-3 transition-colors", i === at && "bg-card")}>
              <button type="button" aria-pressed={i === at} onClick={() => { setAt(i); setTime(0); }} className={cn("min-w-0 flex-1 self-stretch text-pretty py-5 pl-5 text-left text-base transition-colors hover:text-foreground focus-visible:-outline-offset-2 sm:pl-7 sm:text-lg lg:text-[1.375rem] lg:leading-snug lg:tracking-[-0.01em]", i !== at && "text-muted-foreground")}>{a.say}</button>
              <CopyButton value={a.say} />
            </li>
          ))}
        </ul>
        <div className="px-5 pb-5 sm:px-7 sm:pb-7">
          <p className="text-sm text-muted-foreground">Run this once in your project</p>
          <div className="mt-2 flex items-start justify-between gap-3">
            <pre className="min-w-0 whitespace-pre-wrap break-words font-mono text-[13px] leading-relaxed"><code>{NAMESPACE_SETUP}</code></pre>
            <CopyButton value={NAMESPACE_SETUP} className="-mr-2 -mt-0.5" />
          </div>
          <ul className="mt-6 flex items-center gap-5 text-muted-foreground">
            {(["claude-code", "cursor", "codex", "v0"] as const).map((a) => <li key={a}>{AGENT_ICONS[a]("size-5")}</li>)}
            <li className="text-sm">and anything that speaks MCP</li>
          </ul>
        </div>
      </div>

      <div aria-hidden className="flex min-h-[30rem] min-w-0 flex-col bg-muted/60 p-4 sm:p-7 lg:border-l">
        <div className="flex min-h-[4.5rem] justify-end sm:min-h-[3.25rem]">
          <p className="h-fit max-w-[30rem] rounded-2xl rounded-br-md bg-foreground px-4 py-3 text-[0.9375rem] leading-snug text-background">
            {ask.say.slice(0, letters)}
            {letters < ask.say.length && <span className="ml-px inline-block h-[1.05em] w-[2px] translate-y-[0.2em] bg-background" />}
          </p>
        </div>
        <ul className="mt-5 grid gap-2 text-[0.9375rem]">
          {steps.map((s, i) => (
            <li key={s} className={cn("flex items-center gap-2.5 transition-[opacity,transform] duration-300", now > typed + STEPS[i] ? "opacity-100" : "translate-y-1 opacity-0")}>
              <Check className="size-4 text-muted-foreground" />{s}
            </li>
          ))}
        </ul>
        <div className={cn("mt-6 origin-bottom overflow-hidden rounded-xl border bg-background transition-[opacity,transform] duration-700 ease-[var(--ease-out)]", shown ? "opacity-100" : "translate-y-8 scale-[0.97] opacity-0")}>
          <Link href={`/components/${ask.name}`} tabIndex={-1} className="block"><ComponentThumb key={ask.name} name={ask.name} stage="fill" theme={ask.theme} /></Link>
        </div>
      </div>
    </div>
  );
}
