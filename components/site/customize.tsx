"use client";

import { Select } from "@/components/site/select";
import { useSetup } from "@/components/site/setup";
import type { Control } from "@/registry/playgrounds";
import { cn } from "@/lib/utils";

/** The settings of an item, right under it. What people change here goes into the example they copy. */
export function Customize({ controls }: { controls: Control[] }) {
  const { values, touched, set, reset } = useSetup();
  return (
    <section aria-labelledby="customize" className="px-4 pb-5 pt-4 sm:px-5">
      <div className="mb-3 flex min-h-8 items-center justify-between gap-4">
        <h2 id="customize" className="font-medium">Make it yours</h2>
        {touched && (
          <p className="flex items-center gap-1 text-sm text-muted-foreground">
            <span className="max-sm:hidden">Your settings are in the <a href="#use" className="text-foreground underline underline-offset-4">example below</a></span>
            <button type="button" onClick={reset} className="ml-2 h-8 rounded-lg bg-accent px-3 text-foreground transition-colors hover:bg-secondary">Reset</button>
          </p>
        )}
      </div>
      <div className="grid gap-x-12 gap-y-2.5 md:grid-cols-2">
        {controls.map((c) => <Field key={c.key} control={c} value={values[c.key]} onChange={(v) => set(c.key, v)} />)}
      </div>
    </section>
  );
}

const LINE = "grid min-h-9 grid-cols-[7.5rem_minmax(0,1fr)] items-center gap-4 text-sm pointer-coarse:min-h-11";

/** The name on the left, then the thing you change, always starting at the same place. */
function Field({ control: c, value, onChange }: { control: Control; value: unknown; onChange: (v: unknown) => void }) {
  const label = <span className="text-muted-foreground">{c.label}</span>;
  if (c.type === "color")
    return (
      <label className={cn(LINE, "cursor-pointer")}>
        {label}
        <span className="flex items-center gap-3">
          <input type="color" value={String(value)} onChange={(e) => onChange(e.target.value)} className="h-7 w-11 cursor-pointer appearance-none overflow-hidden rounded-lg border-0 bg-transparent p-0 [&::-moz-color-swatch]:border-0 [&::-webkit-color-swatch-wrapper]:p-0 [&::-webkit-color-swatch]:rounded-lg [&::-webkit-color-swatch]:border-foreground/15" />
          <code className="font-mono text-[0.8125rem] uppercase">{String(value)}</code>
        </span>
      </label>
    );
  if (c.type === "range")
    return (
      <label className={LINE}>
        {label}
        <span className="flex items-center gap-4">
          <input type="range" min={c.min} max={c.max} step={c.step} value={Number(value)} onChange={(e) => onChange(Number(e.target.value))} className="slide min-w-0 flex-1" style={{ "--part": `${((Number(value) - c.min) / (c.max - c.min)) * 100}%` } as React.CSSProperties} />
          <span className="w-9 text-right tabular-nums">{Number(value)}</span>
        </span>
      </label>
    );
  if (c.type === "text")
    return (
      <label className={LINE}>
        {label}
        <input type="text" value={String(value)} maxLength={c.max ?? 60} spellCheck={false} onChange={(e) => onChange(e.target.value)} className="h-9 w-full min-w-0 rounded-lg bg-background px-3" />
      </label>
    );
  if (c.type === "toggle")
    return (
      <div className={LINE}>
        {label}
        <button type="button" role="switch" aria-checked={Boolean(value)} aria-label={c.label} onClick={() => onChange(!value)} className={cn("relative h-6 w-10 rounded-full transition-colors", value ? "bg-foreground" : "bg-foreground/20")}>
          <span className={cn("absolute left-0.5 top-0.5 size-5 rounded-full bg-background transition-transform duration-150", value ? "translate-x-4" : "")} />
        </button>
      </div>
    );
  // A few short names fit side by side. More than that go in a list.
  if (c.options.length > 4 || c.options.reduce((n, o) => n + o.label.length, 0) > 28)
    return <div className={LINE}>{label}<div><Select label={c.label} value={String(value)} options={c.options} onChange={onChange} className="h-9 rounded-lg bg-background px-3 pointer-coarse:h-11" /></div></div>;
  return (
    <div className={LINE}>
      {label}
      <div role="group" aria-label={c.label} className="flex w-fit max-w-full overflow-x-auto rounded-lg bg-background p-0.5 scrollbar-none">
        {c.options.map((o) => (
          <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)} className={cn("h-8 shrink-0 rounded-md px-2.5 text-[0.8125rem] transition-colors pointer-coarse:h-10", value === o.value ? "bg-accent font-medium" : "text-muted-foreground hover:text-foreground")}>{o.label}</button>
        ))}
      </div>
    </div>
  );
}
