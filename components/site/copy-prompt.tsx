"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowUpRight, Check, ChevronDown, Link2, Loader2, RotateCcw, Sparkles } from "lucide-react";
import OpenAiIcon from "@thesvg/react/openai";
import ClaudeIcon from "@thesvg/react/claude";
import V0Icon from "@thesvg/react/v0-vercel";
import { useAuth } from "@/components/auth/auth-provider";
import { AGENT_ICONS } from "@/components/site/agent-icons";
import { copyText } from "@/lib/copy";
import { AGENTS, buildPrompt, type AgentId } from "@/lib/prompts";
import type { RegistryItem } from "@/lib/registry-types";
import { openInV0, SITE_URL } from "@/lib/site";
import { cn } from "@/lib/utils";

const ROW = "flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-sm transition-colors hover:bg-accent focus-visible:bg-accent focus-visible:outline-none pointer-coarse:h-11 [&_svg]:size-4 [&_svg]:shrink-0";
const HEAD = "px-2.5 pb-1 pt-2 text-xs text-muted-foreground";

class Limit extends Error {}

/**
 * The prompt for one item. The server writes it and counts the free ones. If the server is away, as it is when only
 * `npm run dev` is running, the browser writes the same prompt from the public install file, so nobody is left with nothing.
 */
async function getPrompt(name: string, agent: AgentId): Promise<string> {
  const answer = await fetch("/api/prompt", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, agent }), signal: AbortSignal.timeout(6000) }).catch(() => null);
  const said = (await answer?.json().catch(() => null)) as { prompt?: string; error?: string } | null | undefined;
  if (said?.error === "limit") throw new Limit();
  if (answer?.ok && said?.prompt) return said.prompt;
  const item = (await fetch(`/r/${name}.json`).then((r) => (r.ok ? r.json() : Promise.reject(new Error("offline"))))) as RegistryItem & { files: { content?: string }[] };
  return buildPrompt(agent, { item, source: item.categories.includes("templates") ? "" : (item.files[0]?.content ?? "") });
}

function Out({ href, icon, children }: { href: string; icon: ReactNode; children: ReactNode }) {
  return <a href={href} target="_blank" rel="noreferrer" className={ROW}>{icon} {children} <ArrowUpRight aria-hidden className="ml-auto text-muted-foreground" /></a>;
}

/** One press copies a prompt that works in any AI tool. The arrow beside it has versions for one tool, and links that start a chat. */
export function CopyPrompt({ name, title, owner }: { name: string; title: string; owner: string }) {
  const { openSignIn, user } = useAuth();
  const [busy, setBusy] = useState<AgentId>();
  const [done, setDone] = useState<AgentId>();
  const [failed, setFailed] = useState<{ id: AgentId; text: string }>();
  const root = useRef<HTMLDivElement>(null), menu = useRef<HTMLDivElement>(null);
  const template = owner === "templates";

  useEffect(() => {
    if (!done) return;
    const wait = setTimeout(() => { setDone(undefined); menu.current?.hidePopover(); }, 1300);
    return () => clearTimeout(wait);
  }, [done]);

  const copy = async (id: AgentId) => {
    if (busy) return;
    setBusy(id);
    setFailed(undefined);
    // The clipboard hides why a promise failed, so the reason is kept here.
    let why: unknown;
    const text = getPrompt(name, id).catch((e) => { why = e; throw e; });
    try {
      await copyText(text);
      setDone(id);
    } catch {
      if (why instanceof Limit) {
        menu.current?.hidePopover();
        openSignIn("You have used your 2 free prompt copies. Sign in to keep copying, it only takes a moment.");
      } else setFailed({ id, text: why ? "The prompt did not load. Press again in a moment." : "Your browser did not allow copying. Click the page once, then press again." });
    } finally {
      setBusy(undefined);
    }
  };

  const place = () => {
    const b = root.current?.getBoundingClientRect(), m = menu.current;
    if (!b || !m) return;
    const wide = document.documentElement.clientWidth;
    m.style.top = `${b.bottom + 8}px`;
    m.style.left = `${Math.max(12, Math.min(b.right, wide - 12) - Math.min(320, wide - 24))}px`;
    m.style.maxHeight = `${Math.max(240, innerHeight - b.bottom - 20)}px`;
  };
  const walk = (e: React.KeyboardEvent) => {
    const all = [...(menu.current?.querySelectorAll<HTMLElement>("button,a") ?? [])], at = all.indexOf(document.activeElement as HTMLElement);
    const to = { ArrowDown: at + 1, ArrowRight: at + 1, ArrowUp: at - 1, ArrowLeft: at - 1, Home: 0, End: all.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    all.at(to % all.length)?.focus();
  };
  const mark = (id: AgentId, icon: ReactNode) => (busy === id ? <Loader2 className="size-4 animate-spin" /> : done === id ? <Check className="size-4" /> : failed?.id === id ? <RotateCcw className="size-4" /> : icon);
  const main = "inline-flex h-10 items-center bg-primary text-sm font-medium text-primary-foreground transition-opacity hover:opacity-85 max-sm:h-11";
  const question = encodeURIComponent(`Read ${SITE_URL}/${owner}/${name}.md and help me add ${title} from Quarry UI to my ${template ? "Next.js" : "React"} project. Ask me where it should go first.`);

  return (
    <div ref={root} className="relative flex max-sm:flex-1">
      <button type="button" onClick={() => copy("default")} className={cn(main, "gap-2 rounded-l-xl pl-4 pr-3 max-sm:flex-1 max-sm:justify-center")}>
        {mark("default", <Sparkles className="size-4" />)} <span aria-live="polite">{done === "default" ? "Copied" : "Copy prompt"}</span>
      </button>
      <button type="button" popoverTarget="copy-prompt" aria-label="More ways to use it with AI" className={cn(main, "rounded-r-xl border-l border-primary-foreground/20 pl-2 pr-2.5 max-sm:px-3")}><ChevronDown aria-hidden className="size-4" /></button>
      {failed?.id === "default" && <p role="alert" className="absolute right-0 top-full z-30 mt-2 w-64 rounded-xl border bg-popover px-3.5 py-2.5 text-sm leading-snug shadow-xl shadow-black/40">{failed.text}</p>}

      <div ref={menu} id="copy-prompt" popover="auto" aria-label="Use it with AI" onBeforeToggle={(e) => { if (e.newState === "open") { setFailed(undefined); place(); } }} onToggle={(e) => { if (e.newState === "open") menu.current?.querySelector<HTMLElement>("button")?.focus({ preventScroll: true }); }} onKeyDown={walk} className="menu-pop fixed inset-auto m-0 w-[min(20rem,calc(100vw-1.5rem))] origin-top-right overflow-y-auto rounded-2xl border bg-popover p-1.5 text-popover-foreground shadow-2xl shadow-black/40">
        <p className={HEAD}>Copy a prompt written for{!user && <span className="float-right">2 free, then sign in</span>}</p>
        <div className="grid grid-cols-2">
          {AGENTS.map((a) => (
            <div key={a.id} className={cn(failed?.id === a.id && "col-span-2")}>
              <button type="button" className={ROW} onClick={() => copy(a.id)}>{mark(a.id, AGENT_ICONS[a.id]("size-4"))} {done === a.id ? "Copied" : a.label}</button>
              {failed?.id === a.id && <p role="alert" className="px-2.5 pb-2 text-[0.8125rem] leading-snug text-muted-foreground">{failed.text}</p>}
            </div>
          ))}
        </div>
        <hr aria-hidden className="mx-2.5 my-1.5" />
        <p className={HEAD}>Or start a chat about it</p>
        <Out href={`https://chatgpt.com/?q=${question}`} icon={<OpenAiIcon className="brightness-0 dark:invert" />}>Open in ChatGPT</Out>
        <Out href={`https://claude.ai/new?q=${question}`} icon={<ClaudeIcon />}>Open in Claude</Out>
        {!template && <Out href={openInV0(name)} icon={<V0Icon />}>Open in v0</Out>}
      </div>
    </div>
  );
}

/** Copies the address of the page. A phone has a share sheet of its own, so that opens there. */
export function ShareButton({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const url = `${location.origin}${location.pathname}`;
    if (navigator.share && matchMedia("(pointer: coarse)").matches) return void navigator.share({ title, url }).catch(() => {});
    await copyText(url).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1600); }, () => {});
  };
  return (
    <button type="button" onClick={share} aria-label="Share this page" className="inline-flex h-10 items-center gap-2 rounded-xl bg-card px-4 text-sm font-medium transition-colors hover:bg-accent max-sm:h-11 max-sm:px-3.5">
      {copied ? <Check aria-hidden className="size-4" /> : <Link2 aria-hidden className="size-4" />} <span aria-live="polite" className="max-sm:sr-only">{copied ? "Link copied" : "Share"}</span>
    </button>
  );
}
