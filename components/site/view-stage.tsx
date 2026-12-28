"use client";

import { useEffect, useState } from "react";
import { DEMOS } from "@/registry/demos";
import { useSiteTheme, type Scheme } from "@/components/site/use-site-theme";
import { themeStyle, type ThemeId } from "@/lib/themes";
import { cn } from "@/lib/utils";

/** What the item page tells the page inside its phone. */
export type ViewMessage = { quarry: true; values: Record<string, unknown>; scheme: Scheme; bare: boolean };

export function ViewStage({ name, stage, theme, cover }: { name: string; stage: "center" | "fill"; theme?: ThemeId; /** Backgrounds fill the whole screen. */ cover: boolean }) {
  const site = useSiteTheme();
  const [told, setTold] = useState<ViewMessage>();
  const Demo = DEMOS[name] as React.ComponentType<Record<string, unknown>> | undefined;

  useEffect(() => {
    if (window.parent === window) return;
    const hear = (e: MessageEvent) => {
      if (e.origin === location.origin && e.data?.quarry) setTold(e.data);
    };
    window.addEventListener("message", hear);
    window.parent.postMessage("quarry-ready", location.origin);
    return () => window.removeEventListener("message", hear);
  }, []);

  return (
    <main data-bare={told?.bare || undefined} className={cn("flex min-h-svh w-full overflow-x-clip bg-background text-foreground", !theme && (told?.scheme ?? site), stage === "center" ? "bg-dots items-center justify-center p-5" : "items-center", cover && "[&>*]:h-svh!")} style={themeStyle(theme)}>
      {Demo && <Demo {...told?.values} />}
    </main>
  );
}
