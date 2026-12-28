"use client";

import { useEffect, useRef, type RefObject } from "react";
import { DEMOS } from "@/registry/demos";
import { cn } from "@/lib/utils";
import { themeStyle, type ThemeId } from "@/lib/themes";
import type { Scheme } from "@/components/site/use-site-theme";
import type { ViewMessage } from "@/components/site/view-stage";

export type View = "wide" | "bare" | "phone";

/** The item, running. Wide it lives in the page. The phone is a real page in a small window, so its layout is the true one. */
export function PreviewStage({ name, title, stage, theme, wide, scheme, values, view, run, screen, last }: { name: string; title: string; stage: "center" | "fill"; theme?: ThemeId; /** Tall enough to need its own height. */ wide?: boolean; scheme: Scheme; values: Record<string, unknown>; view: View; run: number; screen: RefObject<HTMLDivElement | null>; /** Nothing follows it in its box, so it takes the round corners. */ last?: boolean }) {
  const Demo = DEMOS[name] as React.ComponentType<Record<string, unknown>> | undefined;
  return (
    <div
      ref={screen}
      data-bare={view === "bare" || undefined}
      className={cn("relative overflow-hidden bg-background text-foreground [&:fullscreen]:rounded-none [&:fullscreen]:overflow-y-auto [&:fullscreen]:[&>div]:min-h-full", !theme && scheme, view === "phone" ? "bg-dots" : !wide && "h-[min(34rem,calc(100svh-19rem))] min-h-[24rem] overflow-y-auto scrollbar-none", stage === "center" && "bg-dots", last && "rounded-b-2xl")}
      style={themeStyle(theme)}
    >
      {view === "phone" ? (
        <Phone key={run} name={name} title={title} scheme={scheme} values={values} />
      ) : (
        <div key={run} className={cn("flex items-center", stage === "center" ? "min-h-full w-full justify-center p-6" : "-m-px min-h-[calc(100%+2px)] w-[calc(100%+2px)]")}>{Demo ? <Demo {...values} /> : null}</div>
      )}
    </div>
  );
}

function Phone({ name, title, scheme, values }: { name: string; title: string; scheme: Scheme; values: Record<string, unknown> }) {
  const frame = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    const tell = () => frame.current?.contentWindow?.postMessage({ quarry: true, values, scheme, bare: false } satisfies ViewMessage, location.origin);
    const hear = (e: MessageEvent) => {
      if (e.source === frame.current?.contentWindow && e.data === "quarry-ready") tell();
    };
    tell();
    window.addEventListener("message", hear);
    return () => window.removeEventListener("message", hear);
  }, [values, scheme]);
  return (
    <div className="grid place-items-center px-4 py-8">
      <div className="w-full max-w-[24.375rem] overflow-hidden rounded-[2.25rem] border-[7px] border-neutral-900 bg-background shadow-2xl shadow-black/30 ring-1 ring-white/15">
        <iframe ref={frame} src={`/view/${name}`} title={`${title} on a phone`} className="block h-[42rem] w-full border-0" />
      </div>
    </div>
  );
}
