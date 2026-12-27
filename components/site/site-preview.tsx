"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Laptop, MousePointer2, RotateCcw, Smartphone, Tablet } from "lucide-react";
import { usePreviews } from "@/components/site/use-previews";
import { cn } from "@/lib/utils";

const SIZES = [
  { id: "laptop", label: "Laptop", Icon: Laptop, w: 1440, h: 810 },
  { id: "tablet", label: "Tablet", Icon: Tablet, w: 820, h: 1080 },
  { id: "phone", label: "Phone", Icon: Smartphone, w: 390, h: 780 },
] as const;

/**
 * A template on a screen. A short film of it plays first, because that costs far less than starting the site. One click
 * swaps in the real site at the size you pick. Templates without a film start as the real site.
 */
export function SitePreview({ name, title, src, scenes }: { name: string; title: string; src: string; /** How many stills of the film there are. 0 means there is no film. */ scenes: number }) {
  const [size, setSize] = useState(0);
  const [live, setLive] = useState(scenes === 0);
  const [run, setRun] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [box, setBox] = useState({ w: 1100, h: 620 });
  const [now, setNow] = useState(0);
  const on = usePreviews();
  const screen = useRef<HTMLDivElement>(null), film = useRef<HTMLVideoElement>(null);
  const device = SIZES[size], scale = Math.min(box.w / device.w, box.h / device.h), wide = size === 0;

  useEffect(() => {
    const el = screen.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setBox({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (on && !live) film.current?.play().catch(() => {});
  }, [on, live]);

  const start = (n: number) => { if (n !== size || !live) setLoaded(false); setSize(n); setLive(true); };
  /** On a phone, the phone version is the one worth trying. */
  const fits = () => start(box.w < 600 ? 2 : 0);
  const jump = (n: number) => {
    setLive(false);
    setNow(n);
    requestAnimationFrame(() => {
      const v = film.current;
      if (!v) return;
      const go = () => { v.currentTime = (v.duration * (n + 0.5)) / scenes; };
      if (v.duration) go(); else v.addEventListener("loadedmetadata", go, { once: true });
    });
  };
  const button = "grid h-8 min-w-8 place-items-center rounded-lg text-muted-foreground transition-colors hover:text-foreground max-lg:h-10 max-lg:min-w-10";

  return (
    <div className="[container-type:inline-size]">
      <div className="overflow-hidden rounded-2xl border bg-card">
        <div className="flex items-center gap-1 border-b px-2 py-1.5">
          <div role="group" aria-label="Screen size" className="flex">
            {SIZES.map((s, i) => (
              <button key={s.id} type="button" onClick={() => start(i)} aria-pressed={live && i === size} aria-label={`Try it on a ${s.label.toLowerCase()}`} title={s.label} className={cn(button, live && i === size && "bg-accent text-foreground")}>
                <s.Icon className="size-4" />
              </button>
            ))}
          </div>
          <span className="ml-2 hidden truncate text-[0.8125rem] text-muted-foreground sm:block">{live ? "This is the real site. Scroll inside it" : "A short film of the site"}</span>
          <div className="ml-auto flex items-center">
            {live && <button type="button" onClick={() => { setLoaded(false); setRun(run + 1); }} aria-label="Start again" title="Start again" className={button}><RotateCcw className="size-4" /></button>}
            <a href={src} target="_blank" rel="noreferrer" className={cn(button, "flex items-center gap-1.5 px-2.5 text-[0.8125rem] font-medium text-foreground hover:underline")}><span>Open<span className="max-sm:hidden"> full page</span></span> <ArrowUpRight className="size-4" /></a>
            {!live && <button type="button" onClick={fits} className="ml-1 inline-flex whitespace-nowrap h-8 items-center gap-1.5 rounded-lg bg-primary px-3 text-[0.8125rem] font-medium text-primary-foreground transition-opacity hover:opacity-85 max-lg:h-10"><MousePointer2 aria-hidden className="size-3.5 fill-current" /> Try it here</button>}
          </div>
        </div>

        <div ref={screen} className={cn("relative isolate h-[min(56.25cqw,calc(100svh-13rem))] min-h-[15rem] w-full overflow-hidden bg-muted/40 max-lg:h-auto max-lg:min-h-0 max-lg:aspect-video", live && size > 0 && "max-sm:aspect-[1/2]")}>
          {live ? (
            <>
              <div className="absolute left-1/2 top-1/2 overflow-hidden bg-background" style={{ width: wide ? "100%" : device.w * scale, height: wide ? "100%" : device.h * scale, transform: "translate(-50%,-50%)" }}>
                <iframe
                  key={`${size}-${run}`}
                  src={src}
                  title={`${title}, running`}
                  onLoad={() => setLoaded(true)}
                  className="absolute left-0 top-0 origin-top-left border-0"
                  style={wide ? { width: device.w, height: box.h / (box.w / device.w), transform: `scale(${box.w / device.w})` } : { width: device.w, height: device.h, transform: `scale(${scale})` }}
                />
              </div>
              {!loaded && <p role="status" className="absolute inset-0 z-10 grid place-items-center bg-card text-sm text-muted-foreground">Starting {title}</p>}
            </>
          ) : (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/video/templates/${name}.webp`} alt={`${title}, the first screen`} width={1280} height={720} fetchPriority="high" className="absolute inset-0 size-full object-cover" />
              {on && (
                <video ref={film} src={`/video/templates/${name}.mp4`} muted loop playsInline autoPlay preload="auto" disablePictureInPicture tabIndex={-1} aria-hidden onTimeUpdate={(e) => setNow(Math.min(scenes - 1, Math.floor((e.currentTarget.currentTime / (e.currentTarget.duration || 1)) * scenes)))} className="absolute inset-0 size-full object-cover" />
              )}
              <button type="button" onClick={fits} aria-label={`Try ${title} here`} tabIndex={-1} className="absolute inset-0 cursor-pointer" />
            </>
          )}
        </div>
      </div>

      {scenes > 0 && (
        <ul aria-label="Scenes" className="mt-3 grid grid-cols-6 gap-2 sm:gap-3">
          {Array.from({ length: scenes }, (_, i) => (
            <li key={i}>
              <button type="button" onClick={() => jump(i)} aria-label={`Scene ${i + 1}`} aria-pressed={!live && now === i} className={cn("block w-full overflow-hidden rounded-lg border-2 transition-[border-color,opacity] duration-200", !live && now === i ? "border-foreground" : "border-transparent opacity-60 hover:opacity-100")}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/video/templates/${name}-${i + 1}.webp`} alt={`${title}, scene ${i + 1}`} width={256} height={144} decoding="async" className="aspect-video w-full object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
