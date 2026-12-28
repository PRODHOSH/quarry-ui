"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePreviews } from "@/components/site/use-previews";
import { cn } from "@/lib/utils";

const SIZES = [{ w: 1440, h: 810 }, { w: 820, h: 1080 }, { w: 390, h: 780 }];

/**
 * A template on a screen. A short film of it plays first, because that costs far less than starting the site. One click
 * swaps in the real site at the size you pick. Templates without a film start as the real site. The buttons that change
 * the size sit in the bar above, which belongs to the page, so the state comes from there.
 */
export function SitePreview({ name, title, src, scenes, size, live, run, bar, onTry, onFilm }: { name: string; title: string; src: string; /** How many stills of the film there are. 0 means there is no film. */ scenes: number; size: number; live: boolean; run: number; /** The line of controls above the screen. */ bar: ReactNode; /** Start the real site. */ onTry: () => void; onFilm: () => void }) {
  const [loaded, setLoaded] = useState("");
  const [box, setBox] = useState({ w: 1100, h: 620 });
  const [now, setNow] = useState(0);
  const on = usePreviews();
  const screen = useRef<HTMLDivElement>(null), film = useRef<HTMLVideoElement>(null);
  const device = SIZES[size], scale = Math.min(box.w / device.w, box.h / device.h), wide = size === 0, key = `${size}-${run}`;

  useEffect(() => {
    const el = screen.current;
    if (!el) return;
    const ro = new ResizeObserver(() => { if (el.clientWidth) setBox({ w: el.clientWidth, h: el.clientHeight }); });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (on && !live) film.current?.play().catch(() => {});
  }, [on, live]);

  const jump = (n: number) => {
    onFilm();
    setNow(n);
    requestAnimationFrame(() => {
      const v = film.current;
      if (!v) return;
      const go = () => { v.currentTime = (v.duration * (n + 0.5)) / scenes; };
      if (v.duration) go(); else v.addEventListener("loadedmetadata", go, { once: true });
    });
  };

  return (
    <div className="[container-type:inline-size]">
      <div className="rounded-2xl bg-card">
        {bar}
        <div ref={screen} className={cn("relative isolate rounded-b-2xl h-[min(56.25cqw,calc(100svh-19rem))] min-h-[24rem] w-full overflow-hidden bg-muted/40 max-lg:h-auto max-lg:min-h-0 max-lg:aspect-video", live && size > 0 && "max-sm:aspect-[1/2]")}>
          {live ? (
            <>
              <div className="absolute left-1/2 top-1/2 overflow-hidden bg-background" style={{ width: wide ? "100%" : device.w * scale, height: wide ? "100%" : device.h * scale, transform: "translate(-50%,-50%)" }}>
                <iframe
                  key={key}
                  src={src}
                  title={`${title}, running`}
                  onLoad={() => setLoaded(key)}
                  className="absolute left-0 top-0 origin-top-left border-0"
                  style={wide ? { width: device.w, height: box.h / (box.w / device.w), transform: `scale(${box.w / device.w})` } : { width: device.w, height: device.h, transform: `scale(${scale})` }}
                />
              </div>
              {loaded !== key && <p role="status" className="absolute inset-0 z-10 grid place-items-center bg-card text-sm text-muted-foreground">Starting {title}</p>}
            </>
          ) : (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/video/templates/${name}.webp`} alt={`${title}, the first screen`} width={1280} height={720} fetchPriority="high" className="absolute inset-0 size-full object-cover object-top" />
              {on && (
                <video ref={film} src={`/video/templates/${name}.mp4`} muted loop playsInline autoPlay preload="auto" disablePictureInPicture tabIndex={-1} aria-hidden onTimeUpdate={(e) => setNow(Math.min(scenes - 1, Math.floor((e.currentTarget.currentTime / (e.currentTarget.duration || 1)) * scenes)))} className="absolute inset-0 size-full object-cover object-top" />
              )}
              <button type="button" onClick={onTry} aria-label={`Try ${title} here`} tabIndex={-1} className="absolute inset-0 cursor-pointer" />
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
