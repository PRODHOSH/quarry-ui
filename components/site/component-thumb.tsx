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
 * When a card should have its film. It starts once the card has rested in view for a moment, so scrolling past loads
 * nothing, and it stays until the card is well out of sight, so nobody sees it go.
 */
function useFilm() {
  const [film, setFilm] = useState(false);
  const ref = useCallback((el: HTMLDivElement | null) => {
    if (!el) return;
    let rest = 0;
    const arrive = new IntersectionObserver(([e]) => {
      clearTimeout(rest);
      if (e.isIntersecting) rest = window.setTimeout(() => setFilm(true), 220);
    }, { threshold: 0.4 });
    const leave = new IntersectionObserver(([e]) => { if (!e.isIntersecting) setFilm(false); }, { rootMargin: "300px 0px" });
    arrive.observe(el);
    leave.observe(el);
    return () => {
      clearTimeout(rest);
      arrive.disconnect();
      leave.disconnect();
    };
  }, []);
  return [ref, film] as const;
}

/** Fades over the still once it really plays. It is a component of its own so that every film starts out see-through. */
function Film({ src }: { src: string }) {
  const film = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  // A browser may refuse to start a video, for example in low power mode. The still stays in that case.
  useEffect(() => void film.current?.play().catch(() => {}), []);
  return <video ref={film} src={src} muted loop playsInline preload="auto" disablePictureInPicture tabIndex={-1} onPlaying={() => setPlaying(true)} className={cn("absolute inset-0 size-full object-cover transition-opacity duration-500 ease-out", playing ? "opacity-100" : "opacity-0")} />;
}

/** Pictures that arrive late fade in. One that is already there is left alone. */
const fadeIn = (el: HTMLImageElement | null) => {
  if (el && !el.complete) el.dataset.wait = "";
};

/**
 * How an item looks in a list. A still is there at once. While the card is on screen a short film of the real thing
 * plays over it, and off screen the film is taken away again, so a long page never decodes more than you can see.
 * Loaders are so small that they simply run. With previews paused, everything is a still.
 */
export function ComponentThumb({ name, stage, theme, className, priority = false, live = false }: { name: string; stage: "center" | "fill"; theme?: ThemeId; className?: string; priority?: boolean; /** Run the component itself instead of a film of it. */ live?: boolean }) {
  const [box, seen] = useSeen("0px");
  const [card, wanted] = useFilm();
  const on = usePreviews();
  const [failed, setFailed] = useState(false);
  const { still, clip } = MEDIA[name] ?? {};

  if (live && on) {
    const Demo = DEMOS[name];
    return (
      <div ref={box} className={cn("bg-dots relative grid aspect-[16/10] place-items-center overflow-hidden bg-background text-foreground [contain:strict]", className)} style={themeStyle(theme)} aria-hidden inert>
        {seen && Demo && <div className="scale-125 sm:scale-150"><Demo /></div>}
      </div>
    );
  }
  return (
    <div ref={card} className={cn("relative aspect-[16/10] overflow-hidden bg-muted/40", stage === "center" && "bg-dots", className)} aria-hidden>
      {still && !failed && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`/thumbs/${name}.webp?v=${still}`} alt={`${name.replace(/-/g, " ")} preview`} width={900} height={563} loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : undefined} decoding="async" draggable={false} ref={priority ? undefined : fadeIn} onLoad={(e) => delete e.currentTarget.dataset.wait} onError={() => setFailed(true)} className="absolute inset-0 size-full object-cover transition-opacity duration-500 ease-out data-wait:opacity-0" />
      )}
      {clip && wanted && on && <Film src={`/clips/${name}.mp4?v=${clip}`} />}
    </div>
  );
}
