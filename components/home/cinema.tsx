"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useSeen } from "@/components/site/component-thumb";
import { usePreviews } from "@/components/site/use-previews";
import media from "@/lib/media.json";
import { cn } from "@/lib/utils";

export type Reel = { name: string; title: string; trade: string };

const STILLS: Record<string, { still?: string }> = media;

/** One big screen that plays the templates one after another. Only the film on screen is ever loaded. */
export function Cinema({ reels }: { reels: Reel[] }) {
  const [at, setAt] = useState(0);
  const [before, setBefore] = useState<number | null>(null);
  const [playing, setPlaying] = useState("");
  const [box, seen] = useSeen("0px");
  const on = usePreviews();
  const film = useRef<HTMLVideoElement>(null), bar = useRef<HTMLSpanElement>(null), strip = useRef<HTMLUListElement>(null);
  const reel = reels[at], moving = seen && on;

  // A browser may refuse to start a video, for example in low power mode. The still stays in that case.
  useEffect(() => {
    if (moving) film.current?.play().catch(() => {});
    else film.current?.pause();
  }, [moving, at]);

  const go = (to: number) => {
    if (to === at) return;
    setBefore(at);
    setAt(to);
  };
  // The next picture is ready before its turn, so the screen never goes blank in between.
  useEffect(() => {
    if (seen) new Image().src = `/video/templates/${reels[(at + 1) % reels.length].name}.webp`;
  }, [seen, at, reels]);

  // Keep the chosen film in view in the strip, without moving the page itself.
  useEffect(() => {
    const list = strip.current, item = list?.children[at] as HTMLElement | undefined;
    if (list && item) list.scrollTo({ left: item.offsetLeft - (list.clientWidth - item.clientWidth) / 2, top: item.offsetTop - (list.clientHeight - item.clientHeight) / 2, behavior: on ? "smooth" : "instant" });
  }, [at, on]);

  return (
    <div ref={box} className="grid min-w-0 gap-3 xl:grid-cols-[minmax(0,1fr)_19rem] xl:gap-5">
      <Link href={`/templates/${reel.name}`} aria-label={`Open ${reel.title}`} className="relative isolate block aspect-[4/3] overflow-hidden rounded-2xl border bg-[#101216] transition-colors hover:border-foreground/35 sm:aspect-video">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {before !== null && <img key={`${reels[before].name}-still`} src={`/video/templates/${reels[before].name}.webp`} alt="" width={1280} height={720} className="absolute inset-0 -z-30 size-full object-cover" />}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img key={`${reel.name}-${at}`} src={`/video/templates/${reel.name}.webp`} alt="" width={1280} height={720} loading="lazy" decoding="async" className={cn("absolute inset-0 -z-20 size-full object-cover", before !== null && "still-in")} />
        {on && (
          <video key={reel.name} ref={film} src={seen || playing ? `/video/templates/${reel.name}.mp4` : undefined} muted playsInline preload="auto" disablePictureInPicture tabIndex={-1} aria-hidden
            onPlaying={() => setPlaying(reel.name)}
            onTimeUpdate={(e) => { if (bar.current) bar.current.style.transform = `scaleX(${e.currentTarget.currentTime / (e.currentTarget.duration || 1)})`; }}
            onEnded={() => go((at + 1) % reels.length)}
            className={cn("absolute inset-0 -z-10 size-full object-cover transition-opacity duration-500 ease-out", playing === reel.name ? "opacity-100" : "opacity-0")} />
        )}
      </Link>

      <div className="relative min-w-0">
      <ul ref={strip} aria-label="Choose a template to watch" className="relative -mx-4 flex min-w-0 gap-3 overflow-x-auto px-4 pb-1 scrollbar-none sm:-mx-8 sm:px-8 lg:-mx-7 lg:px-7 xl:absolute xl:inset-0 xl:mx-0 xl:flex-col xl:gap-2 xl:overflow-y-auto xl:overscroll-contain xl:p-0 xl:[mask-image:linear-gradient(to_bottom,transparent,#000_1rem,#000_calc(100%-3rem),transparent)]">
        {reels.map((r, i) => (
          <li key={r.name} className="w-36 shrink-0 xl:w-auto xl:shrink">
            <button type="button" onClick={() => go(i)} aria-pressed={i === at} className={cn("group/reel w-full text-left transition-colors xl:flex xl:items-center xl:gap-4", i !== at && "text-muted-foreground hover:text-foreground")}>
              <span className={cn("relative block aspect-[16/10] shrink-0 overflow-hidden rounded-lg border transition-[border-color,opacity] duration-200 xl:w-24", i === at ? "border-foreground" : "opacity-70 group-hover/reel:opacity-100")}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/thumbs/${r.name}.webp?v=${STILLS[r.name]?.still ?? ""}`} alt="" width={900} height={563} loading="lazy" decoding="async" className="size-full object-cover" />
                {i === at && on && <span ref={bar} aria-hidden className="absolute inset-x-0 bottom-0 h-1 origin-left scale-x-0 bg-white" />}
              </span>
              <span className="mt-2 block min-w-0 xl:mt-0">
                <span className="block truncate text-sm font-medium xl:text-base">{r.title}</span>
                <span className="block truncate text-[0.8125rem] text-muted-foreground xl:text-sm">{r.trade}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      </div>
    </div>
  );
}
