/**
 * The reel turns scrolling into time. Everything on a page (camera, text, light) reads the same eased
 * value `p` between 0 and 1, which is why scrolling back up plays the whole film backwards for free.
 */
export type Reel = {
  /** Eased position in the film, 0 to 1. */
  p: number;
  /** Speed of `p` per second, signed. Handy for motion blur. */
  v: number;
  /** Seconds since the reel started. Drives ambient motion that does not depend on scrolling. */
  time: number;
  /** Pointer position from -1 to 1, eased. Stays at 0 on touch screens. */
  pointer: { x: number; y: number };
  /** True when the visitor asked their system for less motion. */
  still: boolean;
  scrollTo: (p: number) => void;
  destroy: () => void;
};

type Options = {
  /** The tall element whose scroll length is the length of the film. */
  track: HTMLElement;
  /** Called once per painted frame. `dt` is in seconds and never larger than 0.05. */
  onFrame: (reel: Reel, dt: number) => void;
  /** Time constant of the easing in milliseconds. Higher feels heavier. */
  ease?: number;
};

export function createReel({ track, onFrame, ease = 140 }: Options): Reel {
  const media = window.matchMedia("(prefers-reduced-motion: reduce)");
  const target = { x: 0, y: 0 };
  let raf = 0;
  let last = 0;
  let visible = true;

  const goal = () => {
    const box = track.getBoundingClientRect();
    const length = box.height - window.innerHeight;
    return length > 0 ? Math.min(1, Math.max(0, -box.top / length)) : 0;
  };

  const reel: Reel = {
    p: goal(),
    v: 0,
    time: 0,
    pointer: { x: 0, y: 0 },
    still: media.matches,
    scrollTo(p) {
      const box = track.getBoundingClientRect();
      const top = window.scrollY + box.top + p * (box.height - window.innerHeight);
      window.scrollTo({ top, behavior: reel.still ? "auto" : "smooth" });
    },
    destroy() {
      cancelAnimationFrame(raf);
      io.disconnect();
      media.removeEventListener("change", onMedia);
      window.removeEventListener("pointermove", onPointer);
      document.removeEventListener("visibilitychange", wake);
    },
  };

  const tick = (now: number) => {
    raf = 0;
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now;
    const before = reel.p;
    const to = goal();
    reel.p = reel.still ? to : before + (to - before) * (1 - Math.exp((-dt * 1000) / ease));
    if (Math.abs(to - reel.p) < 0.00002) reel.p = to;
    reel.v = (reel.p - before) / Math.max(dt, 0.001);
    if (!reel.still) {
      reel.time += dt;
      const k = 1 - Math.exp(-dt * 3.5);
      reel.pointer.x += (target.x - reel.pointer.x) * k;
      reel.pointer.y += (target.y - reel.pointer.y) * k;
    }
    onFrame(reel, dt);
    wake();
  };

  /** Runs only while the film is on screen and the tab is in front. */
  function wake() {
    if (raf || !visible || document.hidden) {
      if (!visible || document.hidden) last = 0;
      return;
    }
    raf = requestAnimationFrame(tick);
  }

  const onMedia = () => { reel.still = media.matches; };
  const onPointer = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    target.x = (e.clientX / window.innerWidth) * 2 - 1;
    target.y = (e.clientY / window.innerHeight) * 2 - 1;
  };
  const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; wake(); }, { rootMargin: "10%" });

  io.observe(track);
  media.addEventListener("change", onMedia);
  window.addEventListener("pointermove", onPointer, { passive: true });
  document.addEventListener("visibilitychange", wake);
  wake();
  return reel;
}

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Progress of `v` between a and b, clamped, with a soft start and landing. */
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** Fades in between a and b, holds, then fades out between c and d. */
export const windowed = (v: number, a: number, b: number, c: number, d: number) => smooth(a, b, v) * (1 - smooth(c, d, v));

/** Reads a value from a table of [position, value] stops. Repeat a value to hold the shot still while people read. */
export function keys(stops: readonly (readonly [number, number])[], p: number) {
  if (p <= stops[0][0]) return stops[0][1];
  for (let i = 1; i < stops.length; i++) {
    const [b, y] = stops[i];
    const [a, x] = stops[i - 1];
    if (p <= b) return lerp(x, y, smooth(a, b, p));
  }
  return stops[stops.length - 1][1];
}
