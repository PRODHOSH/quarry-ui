"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePreviews } from "@/components/site/use-previews";
import media from "@/lib/media.json";
import { themeStyle, type ThemeId } from "@/lib/themes";
import { cn } from "@/lib/utils";
import { DEMOS } from "@/registry/demos";

const MEDIA: Record<string, { still?: string; clip?: string }> = media;

/** True while the element is on screen, or close to it. */
export function useSeen(margin: string) {
  const [seen, setSeen] = useState(false);
  // A callback ref, because the box can be swapped for another one while the card stays.
  const ref = useCallback(
    (el: HTMLDivElement | null) => {
      if (!el) return;
      const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { rootMargin: margin });
      io.observe(el);
      return () => io.disconnect();
    },
    [margin]
  );
  return [ref, seen] as const;
}

/**
 * How an item looks in a list. A still is there at once. While the card is on screen a short film of the real thing
 * plays over it, and off screen the film is taken away again, so a long page never decodes more than you can see.
 * Loaders are so small that they simply run. With previews paused, everything is a still.
 */
export function ComponentThumb({ name, stage, theme, className, priority = false, live = false }: { name: string; stage: "center" | "fill"; theme?: ThemeId; className?: string; priority?: boolean; /** Run the component itself instead of a film of it. */ live?: boolean }) {
  const [box, seen] = useSeen(live ? "0px" : "80px 0px");
  const on = usePreviews();
  const film = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const { still, clip } = MEDIA[name] ?? {};
  const moving = seen && on;

  // A browser may refuse to start a video, for example in low power mode. The still stays in that case.
  useEffect(() => {
    if (moving) film.current?.play().catch(() => {});
  }, [moving]);

  if (live && on) {
    const Demo = DEMOS[name];
    return (
      <div ref={box} className={cn("bg-dots relative grid aspect-[16/10] place-items-center overflow-hidden bg-background text-foreground [contain:strict]", className)} style={themeStyle(theme)} aria-hidden inert>
        {seen && Demo && <div className="scale-125 sm:scale-150"><Demo /></div>}
      </div>
    );
  }
  return (
    <div ref={box} className={cn("relative aspect-[16/10] overflow-hidden bg-muted/40", stage === "center" && "bg-dots", className)} aria-hidden>
      {still && !failed && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`/thumbs/${name}.webp?v=${still}`} alt="" width={900} height={563} loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : undefined} decoding="async" draggable={false} onError={() => setFailed(true)} className="absolute inset-0 size-full object-cover" />
      )}
      {clip && moving && (
        <video ref={film} src={`/clips/${name}.mp4?v=${clip}`} muted loop playsInline autoPlay preload="auto" disablePictureInPicture tabIndex={-1} onPlaying={() => setPlaying(true)} onEmptied={() => setPlaying(false)} className={cn("absolute inset-0 size-full object-cover transition-opacity duration-300", playing ? "opacity-100" : "opacity-0")} />
      )}
    </div>
  );
}
