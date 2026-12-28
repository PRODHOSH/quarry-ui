import type { ReactNode } from "react";
import Link from "next/link";
import { AppWindow, ArrowRight, Copy, Plug, Plus, Sparkles, type LucideIcon } from "lucide-react";
import { CodeBlock } from "@/components/site/code-block";
import { AGENT_ICONS } from "@/components/site/agent-icons";
import { Tabs } from "@/components/docs/tabs";
import type { Block } from "@/lib/docs";
import { cn } from "@/lib/utils";

const CARD_ICONS: Record<string, LucideIcon> = { add: Plus, ai: Sparkles, site: AppWindow, copy: Copy, connect: Plug };

export const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

/** `code`, **bold** and [links](url) inside a line of text. */
export function Inline({ text, print = false }: { text: string; print?: boolean }) {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g).filter(Boolean);
  return (
    <>
      {parts.map((p, i): ReactNode => {
        if (p.startsWith("`")) return <code key={i} className={cn("rounded px-1.5 py-0.5 font-mono text-[0.875em]", print ? "bg-neutral-100 text-neutral-900" : "bg-muted text-foreground")}>{p.slice(1, -1)}</code>;
        if (p.startsWith("**")) return <strong key={i} className={cn("font-medium", print ? "text-neutral-950" : "text-foreground")}>{p.slice(2, -2)}</strong>;
        const link = p.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
        if (link) return <Link key={i} href={link[2]} className={cn("underline underline-offset-4", !print && "text-foreground")}>{link[1]}</Link>;
        return <span key={i}>{p}</span>;
      })}
    </>
  );
}

/** Renders the blocks of a doc. `print` swaps in a plain white style for the PDF. */
export function DocBlocks({ blocks, print = false, tight = false }: { blocks: Block[]; print?: boolean; /** Inside a step. */ tight?: boolean }) {
  const ink = print ? "text-neutral-700" : "text-muted-foreground";
  const strong = print ? "text-neutral-950" : "text-foreground";
  const line = print ? "border-neutral-200" : "border-border";
  return (
    <div className={tight ? "space-y-3" : "space-y-5"}>
      {blocks.map((b, i) => {
        switch (b.t) {
          case "p":
            return <p key={i} className={cn("leading-7", ink)}><Inline text={b.text} print={print} /></p>;
          case "h3":
            return <h2 key={i} id={slugify(b.text)} className={cn("scroll-mt-20 pt-8 text-xl font-medium tracking-[-0.01em] first:pt-0", strong, print && "break-after-avoid")}>{b.text}</h2>;
          case "list": {
            const Tag = b.ordered ? "ol" : "ul";
            return (
              <Tag key={i} className={cn("space-y-2 pl-5 leading-7", b.ordered ? "list-decimal" : "list-disc", ink)}>
                {b.items.map((it, k) => <li key={k} className="pl-1"><Inline text={it} print={print} /></li>)}
              </Tag>
            );
          }
          case "code":
            return print ? (
              <pre key={i} className="break-inside-avoid overflow-hidden whitespace-pre-wrap rounded-lg border border-neutral-200 bg-neutral-50 p-4 font-mono text-[12px] leading-relaxed text-neutral-900">{b.code}</pre>
            ) : (
              <CodeBlock key={i} code={b.code} lang={b.lang} title={b.title} />
            );
          case "cards":
            return (
              <ul key={i} className={cn("grid gap-3", b.items.length > 2 ? "md:grid-cols-3" : "sm:grid-cols-2")}>
                {b.items.map((c) => {
                  const Icon = CARD_ICONS[c.icon];
                  return (
                    <li key={c.href} className={cn("group relative flex flex-col rounded-2xl p-5 transition-colors", print ? "border border-neutral-200" : "bg-card hover:bg-accent")}>
                      {Icon && <span className="mb-5 flex items-center justify-between max-md:mb-4"><Icon aria-hidden strokeWidth={1.7} className="size-5" /><ArrowRight aria-hidden className="size-4 text-muted-foreground transition-[color,translate] duration-150 group-hover:translate-x-0.5 group-hover:text-foreground" /></span>}
                      <Link href={c.href} className={cn("font-medium after:absolute after:inset-0 after:rounded-2xl", strong)}>{c.title}</Link>
                      <p className={cn("mt-1.5 text-[0.9375rem] leading-relaxed", ink)}>{c.text}</p>
                    </li>
                  );
                })}
              </ul>
            );
          case "steps":
            return (
              <ol key={i}>
                {b.items.map((st, k) => (
                  <li key={st.title} className="relative pb-8 pl-11 last:pb-1">
                    {k < b.items.length - 1 && <span aria-hidden className={cn("absolute bottom-1 left-[0.8125rem] top-9 w-px", print ? "bg-neutral-200" : "bg-border")} />}
                    <span aria-hidden className={cn("absolute left-0 top-0 grid size-7 place-items-center rounded-full text-[0.8125rem] font-medium tabular-nums", print ? "bg-neutral-100 text-neutral-900" : "bg-accent text-foreground")}>{k + 1}</span>
                    <h3 className={cn("mb-2.5 font-medium leading-7", strong)}><span className="sr-only">Step {k + 1}. </span>{st.title}</h3>
                    <DocBlocks blocks={st.blocks} print={print} tight />
                  </li>
                ))}
              </ol>
            );
          case "tabs":
            return print ? (
              <div key={i} className="space-y-5">{b.tabs.map((t) => <div key={t.label}><p className={cn("mb-2 font-medium", strong)}>{t.label}</p><DocBlocks blocks={t.blocks} print /></div>)}</div>
            ) : (
              <Tabs key={i} label={b.label} tabs={b.tabs.map((t) => ({ label: t.label, icon: t.icon && AGENT_ICONS[t.icon]?.("size-4"), content: <DocBlocks blocks={t.blocks} /> }))} />
            );
          case "table":
            return (
              <div key={i} className={cn("overflow-x-auto rounded-2xl", print ? "break-inside-avoid border border-neutral-200" : "bg-card")}>
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className={cn("border-b", line, print && "bg-neutral-50")}>
                      {b.head.map((h) => <th key={h} className={cn("px-5 py-3 font-medium", strong)}>{h}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {b.rows.map((r, k) => (
                      <tr key={k} className={cn("align-top", k < b.rows.length - 1 && cn("border-b", line))}>
                        {r.map((cell, c) => <td key={c} className={cn("px-5 py-3 leading-6", c === 0 ? strong : ink)}><Inline text={cell} print={print} /></td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          case "note":
            return (
              <aside key={i} className={cn("break-inside-avoid rounded-2xl px-5 py-4 text-[0.9375rem] leading-relaxed", print ? "border border-neutral-200 bg-neutral-50" : "bg-card")}>
                {b.title && <p className={cn("mb-0.5 font-medium", strong)}>{b.title}</p>}
                <p className={ink}><Inline text={b.text} print={print} /></p>
              </aside>
            );
        }
      })}
    </div>
  );
}
