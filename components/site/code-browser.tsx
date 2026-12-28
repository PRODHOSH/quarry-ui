"use client";

import { useEffect, useRef, useState } from "react";
import { FileCode2 } from "lucide-react";
import { CopyButton } from "@/components/site/copy-button";
import { useSeen } from "@/components/site/component-thumb";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const cache = new Map<string, string>();

/** Every file of an item, one at a time. A file is fetched when it is about to be read. */
export function CodeBrowser({ name, files }: { name: string; files: { target: string; lines: number }[] }) {
  // A template starts at its page, because that is where the words are.
  const [at, setAt] = useState(() => Math.max(0, files.findIndex((f) => /^components\/.*\/page\.tsx$/.test(f.target))));
  const [code, setCode] = useState<{ key: string; html: string }>();
  const [failed, setFailed] = useState(false);
  const [box, seen] = useSeen("400px 0px");
  const pane = useRef<HTMLDivElement>(null);
  const [text, setText] = useState("");
  const key = `${name}/${at}`, ready = code?.key === key;

  useEffect(() => {
    if (!seen || ready) return;
    let current = true;
    const show = (html: string) => {
      if (!current) return;
      cache.set(key, html);
      setFailed(false);
      setCode({ key, html });
    };
    const held = cache.get(key);
    (held ? Promise.resolve(held) : fetch(`/code/${key}`).then((r) => (r.ok ? r.text() : Promise.reject()))).then(show, () => current && setFailed(true));
    return () => {
      current = false;
    };
  }, [seen, ready, key]);

  useEffect(() => {
    if (!ready) return;
    pane.current?.scrollTo(0, 0);
    setText(pane.current?.textContent ?? "");
  }, [ready, key]);

  const many = files.length > 1;
  return (
    <div ref={box} className={cn("overflow-hidden rounded-2xl bg-card", many && "lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]")}>
      {many && (
        <ul aria-label="Files" className="flex gap-1 overflow-x-auto border-b p-2 scrollbar-none lg:block lg:max-h-[36rem] lg:space-y-px lg:overflow-y-auto lg:border-b-0 lg:border-r">
          {files.map((f, i) => (
            <li key={f.target} className="shrink-0">
              <button type="button" aria-pressed={i === at} onClick={() => setAt(i)} title={f.target} className={cn("flex h-8 w-full items-center gap-2 rounded-lg px-2.5 text-left text-sm transition-colors", i === at ? "bg-accent font-medium" : "text-muted-foreground hover:text-foreground")}>
                <FileCode2 aria-hidden strokeWidth={1.6} className="size-3.5 shrink-0" />
                <span className="truncate">{f.target.split("/").at(-1)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="min-w-0">
        <div className="flex h-10 items-center justify-between gap-4 border-b pl-4 pr-2">
          <span className="truncate font-mono text-xs text-muted-foreground">{files[at].target}</span>
          <span className="flex shrink-0 items-center gap-2 text-xs tabular-nums text-muted-foreground">{files[at].lines} lines <CopyButton value={text} label={many ? "Copy this file" : "Copy component"} /></span>
        </div>
        {ready ? (
          <div ref={pane} tabIndex={0} role="region" aria-label={files[at].target} className={cn("code-block overflow-auto text-sm leading-relaxed", many ? "h-[33.5rem]" : "max-h-[36rem]")} dangerouslySetInnerHTML={{ __html: code.html }} />
        ) : (
          <div className="h-[33.5rem] space-y-3 p-4">
            {failed ? <p className="text-sm text-muted-foreground">The code did not load. Check your connection and pick the file again.</p> : [62, 48, 70, 35, 56, 44, 66, 30].map((w, i) => <div key={i} style={{ width: `${w}%` }}><Skeleton className="h-3.5 w-full rounded" /></div>)}
          </div>
        )}
      </div>
    </div>
  );
}
