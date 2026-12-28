"use client";

import { useRef, useState } from "react";
import { ArrowUpRight, Film, Image as ImageIcon, Laptop, Maximize, Moon, MousePointer2, RotateCcw, Smartphone, Sun, Tablet, Type } from "lucide-react";
import type { BookmarkKind } from "@/components/auth/auth-provider";
import { Customize } from "@/components/site/customize";
import { PreviewStage, type View } from "@/components/site/preview-stage";
import { useSetup } from "@/components/site/setup";
import { SitePreview } from "@/components/site/site-preview";
import { Tool, ToolBar } from "@/components/site/tool";
import { useSiteTheme, type Scheme } from "@/components/site/use-site-theme";
import type { ThemeId } from "@/lib/themes";
import { PLAYGROUNDS } from "@/registry/playgrounds";

type Item = { name: string; title: string; stage: "center" | "fill"; theme?: ThemeId; wide?: boolean };
const ICON = "size-4";

/** A component, background or loader, running: one line of controls, the thing itself, then its settings. */
export function Workbench({ item, owner }: { item: Item; owner: BookmarkKind }) {
  const site = useSiteTheme();
  const [override, setOverride] = useState<Scheme | null>(null);
  const scheme = override ?? site;
  const [view, setView] = useState<View>("wide");
  const [run, setRun] = useState(0);
  const { values } = useSetup();
  const screen = useRef<HTMLDivElement>(null);
  const controls = PLAYGROUNDS[item.name] ?? [];

  const full = () => {
    if (screen.current?.requestFullscreen) screen.current.requestFullscreen().catch(() => {});
    else window.open(`/view/${item.name}`, "_blank");
  };
  return (
    <div className="rounded-2xl bg-card">
      <ToolBar
        left={
          owner === "loaders" ? (
            <span className="px-2 text-sm text-muted-foreground">Preview</span>
          ) : (
            <>
              {owner === "components" && <span className="px-2 text-sm text-muted-foreground sm:hidden">Preview</span>}
              <Tool label={owner === "backgrounds" ? "With text" : "Desktop"} active={view === "wide"} onClick={() => setView("wide")} className={owner === "components" ? "max-sm:hidden" : undefined}>{owner === "backgrounds" ? <Type className={ICON} /> : <Laptop className={ICON} />}</Tool>
              {owner === "backgrounds" && <Tool label="No text" active={view === "bare"} onClick={() => setView("bare")}><ImageIcon className={ICON} /></Tool>}
              <Tool label="Phone" active={view === "phone"} onClick={() => setView("phone")} className="max-sm:hidden"><Smartphone className={ICON} /></Tool>
            </>
          )
        }
        right={
          <>
            {!item.theme && <Tool quiet label={scheme === "dark" ? "Show it light" : "Show it dark"} onClick={() => setOverride(scheme === "dark" ? "light" : "dark")}>{scheme === "dark" ? <Sun className={ICON} /> : <Moon className={ICON} />}</Tool>}
            <Tool quiet label="Replay" onClick={() => setRun(run + 1)}><RotateCcw className={ICON} /></Tool>
            <Tool quiet label="Full screen" onClick={full}><Maximize className={ICON} /></Tool>
          </>
        }
      />
      <PreviewStage name={item.name} title={item.title} stage={item.stage} theme={item.theme} wide={item.wide} scheme={scheme} values={values} view={view} run={run} screen={screen} last={!controls.length} />
      {controls.length > 0 && <Customize controls={controls} />}
    </div>
  );
}

/** A template: a short film of it first, the real site on one click. */
export function SiteBench({ name, title, src, scenes }: { name: string; title: string; src: string; /** How many stills its film has. 0 means there is no film. */ scenes: number }) {
  const [size, setSize] = useState(0);
  const [live, setLive] = useState(scenes === 0);
  const [run, setRun] = useState(0);
  const start = (n: number) => { setSize(n); setLive(true); };
  /** On a phone, the phone version is the one worth trying. */
  const fits = () => start(matchMedia("(max-width: 639px)").matches ? 2 : 0);
  const bar = (
    <ToolBar
      left={
        <>
          <Tool label="Laptop" active={live && size === 0} onClick={() => start(0)}><Laptop className={ICON} /></Tool>
          <Tool label="Tablet" active={live && size === 1} onClick={() => start(1)}><Tablet className={ICON} /></Tool>
          <Tool label="Phone" active={live && size === 2} onClick={() => start(2)}><Smartphone className={ICON} /></Tool>
        </>
      }
      right={
        <>
          {live && <Tool quiet label="Start again" onClick={() => setRun(run + 1)}><RotateCcw className={ICON} /></Tool>}
          {live && scenes > 0 && <Tool quiet label="Back to the film" onClick={() => setLive(false)}><Film className={ICON} /></Tool>}
          <a href={src} target="_blank" rel="noreferrer" className="flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-sm transition-colors hover:bg-accent pointer-coarse:h-10">Open <span className="-ml-0.5 max-sm:sr-only">full page</span> <ArrowUpRight aria-hidden className={ICON} /></a>
          {!live && <button type="button" onClick={fits} className="ml-1 flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-85 pointer-coarse:h-10"><MousePointer2 aria-hidden className="size-3.5 fill-current" /> Try it here</button>}
        </>
      }
    />
  );
  return <SitePreview title={title} name={name} src={src} scenes={scenes} size={size} live={live} run={run} bar={bar} onTry={fits} onFilm={() => setLive(false)} />;
}
