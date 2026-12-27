"use client";

import { useEffect, useId, useMemo, useRef } from "react";
import { cn } from "@/lib/utils";

const GROUNDS = ["#9c4328", "#22305e", "#54352a", "#2c5a45", "#5c2748", "#a81f33", "#1f5a66", "#b26c0c", "#3d4a17", "#7a2f6b"];

const seedOf = (text: string) => {
  let h = 2166136261;
  for (const c of text.trim().toLowerCase()) h = Math.imul(h ^ c.codePointAt(0)!, 16777619);
  // Stir it, so names that differ by one letter still end up far apart.
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^ (h >>> 16)) >>> 0 || 7;
};
const random = (s: number) => () => {
  s ^= s << 13;
  s ^= s >>> 17;
  s ^= s << 5;
  return (s >>> 0) / 4294967296;
};
type Point = [number, number];

/**
 * A sikku kolam is a line that weaves round a grid of dots without touching one. It can be worked out with mirrors:
 * the line runs diagonally from edge to edge and turns back wherever a mirror stands. The outside always reflects.
 * Every point is doubled, so dots sit on odd numbers and the edges between them on even ones.
 */
function trace(dots: Point[], has: Set<string>, mirrors: Set<string>) {
  const seen = new Set<string>(), loops: Point[][] = [];
  const turns = (x: number, y: number) => {
    const a = x % 2 ? has.has(`${x},${y - 1}`) : has.has(`${x - 1},${y}`), b = x % 2 ? has.has(`${x},${y + 1}`) : has.has(`${x + 1},${y}`);
    return a !== b || mirrors.has(`${x},${y}`);
  };
  for (const [i, j] of dots)
    for (const [sx, dx, dy] of [[i - 1, 1, 1], [i - 1, 1, -1], [i + 1, -1, 1], [i + 1, -1, -1]]) {
      if (seen.has(`${2 * sx + dx}:${2 * j + dy}`)) continue;
      const loop: Point[] = [];
      let x = sx, y = j, vx = dx, vy = dy;
      do {
        seen.add(`${2 * x + vx}:${2 * y + vy}`);
        loop.push([x, y]);
        x += vx;
        y += vy;
        if (turns(x, y)) {
          if (x % 2) vy = -vy;
          else vx = -vx;
        }
      } while ((x !== sx || y !== j || vx !== dx || vy !== dy) && loop.length < 5000);
      loops.push(loop);
    }
  return loops;
}

/** Works out a symmetrical kolam for a seed, with as few separate lines as it can find. */
function design(seed: number, size: number, shape: "diamond" | "square") {
  const mid = size, dots: Point[] = [];
  for (let j = 1; j < size * 2; j += 2) for (let i = 1; i < size * 2; i += 2) if (shape === "square" || Math.abs(i - mid) + Math.abs(j - mid) <= size - 1) dots.push([i, j]);
  const has = new Set(dots.map(String)), edges = dots.flatMap(([i, j]) => [[i + 1, j, i + 2, j], [i, j + 1, i, j + 2]].filter((e) => has.has(`${e[2]},${e[3]}`)).map((e) => [e[0], e[1]] as Point));
  const roll = random(seed), W = size * 2, kind = Math.floor(roll() * 4), loose = roll() * 0.45, whole = 0.68 + roll() * 0.32;
  // The name picks the symmetry: every way, left and right, both ways, or turning like a windmill. Edges that match
  // each other open and close together, which keeps the drawing balanced.
  const twins = ([x, y]: Point): Point[] => [
    [[x, y], [W - x, y], [x, W - y], [W - x, W - y], [y, x], [W - y, x], [y, W - x], [W - y, W - x]],
    [[x, y], [W - x, y]],
    [[x, y], [W - x, y], [x, W - y], [W - x, W - y]],
    [[x, y], [W - y, x], [W - x, W - y], [y, W - x]],
  ][kind] as Point[];
  const orbits = new Map<string, string[]>();
  for (const e of edges) {
    const all = [...new Set(twins(e).map(String))].sort();
    orbits.set(all[0], all);
  }
  let best: Point[][] = [], few = Infinity;
  for (let go = 0; go < 3 && few > 1; go++) {
    const mirrors = new Set(edges.map(String)), order = [...orbits.values()].map((o) => [roll(), o] as const).sort((a, b) => a[0] - b[0]).map((o) => o[1]);
    let loops = trace(dots, has, mirrors);
    for (const orbit of order) {
      if (roll() > whole) continue;
      orbit.forEach((e) => mirrors.delete(e));
      const next = trace(dots, has, mirrors);
      // Some openings stay even if they add a line, or every name would end up with much the same drawing.
      if (next.length < loops.length || (next.length === loops.length && roll() < loose)) loops = next;
      else orbit.forEach((e) => mirrors.add(e));
    }
    if (loops.length < few) [best, few] = [loops, loops.length];
  }
  return { dots, loops: best };
}

/** Straight where the line crosses, round where it turns. */
const curve = (loop: Point[]) => {
  const half = (a: Point, b: Point) => `${(a[0] + b[0]) / 2} ${(a[1] + b[1]) / 2}`;
  return `M${half(loop[loop.length - 1], loop[0])}${loop.map((p, i) => `Q${p[0]} ${p[1]} ${half(p, loop[(i + 1) % loop.length])}`).join("")}Z`;
};

/**
 * An avatar for people without a photo. Every name becomes its own kolam, the line drawings made with rice flour on
 * doorsteps in South India, and the same name always gives the same one. It is plain SVG, so it works on the server.
 */
export function KolamMark({
  name,
  size,
  shape,
  draw = "hover",
  line = "#fdf6e6",
  ground,
  weight = 1,
  className,
}: {
  /** Whose mark it is. A name, an email or an id. */
  name: string;
  /** Dots across, from 3 to 9. Left out, it is between 4 and 7. Bigger grids have far more drawings, so pick 7 or more for a very long list of people. */
  size?: number;
  /** Outline of the dots. Left out, the name decides. */
  shape?: "diamond" | "square";
  /** When the line draws itself: as it appears, when you point at it, or never. */
  draw?: "appear" | "hover" | "never";
  line?: string;
  /** Colour behind the line. Picked from the name if you leave it out. */
  ground?: string;
  /** Thickness of the line. */
  weight?: number;
  className?: string;
}) {
  const box = useRef<SVGSVGElement>(null);
  const flour = useId();
  const { seed, n, form, dots, paths } = useMemo(() => {
    const seed = seedOf(name), form = shape ?? (seed % 5 < 2 ? "diamond" : "square"), n = Math.max(3, Math.min(9, Math.round(size ?? (form === "diamond" ? 5 + ((seed >>> 4) % 2) * 2 : 4 + ((seed >>> 4) % 2)))));
    const { dots, loops } = design(seed, n, form);
    return { seed, n, form, dots, paths: loops.map((l) => ({ d: curve(l), long: l.length })) };
  }, [name, size, shape]);

  useEffect(() => {
    const el = box.current;
    if (!el || draw === "never" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let running: Animation[] = [];
    const play = () => {
      if (running.some((a) => a.playState === "running")) return;
      const all = paths.reduce((s, p) => s + p.long, 0), total = 700 + Math.min(2600, all * 14);
      let from = 0;
      running = Array.from(el.querySelectorAll("path"), (p, i) => {
        const time = (paths[i].long / all) * total, a = p.animate([{ strokeDasharray: "0 1", opacity: 1 }, { strokeDasharray: "1 0", opacity: 1 }], { duration: time, delay: from, easing: paths.length > 1 ? "linear" : "cubic-bezier(0.45,0,0.2,1)", fill: "backwards" });
        from += time;
        return a;
      });
    };
    const target = el.closest("a,button") ?? el;
    if (draw === "hover") target.addEventListener("pointerenter", play);
    const io = draw === "appear" ? new IntersectionObserver(([e]) => e.isIntersecting && (io?.disconnect(), play()), { threshold: 0.4 }) : null;
    io?.observe(el);
    return () => {
      target.removeEventListener("pointerenter", play);
      io?.disconnect();
      running.forEach((a) => a.cancel());
    };
  }, [draw, paths]);

  const pad = form === "diamond" ? 0.9 : n * 0.32;
  return (
    <svg ref={box} role="img" aria-label={name} viewBox={`${-pad} ${-pad} ${n * 2 + pad * 2} ${n * 2 + pad * 2}`} className={cn("aspect-square w-12 shrink-0 rounded-full", className)} style={{ background: ground ?? GROUNDS[(seed >>> 8) % GROUNDS.length] }}>
      <filter id={flour} x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence type="fractalNoise" baseFrequency="5" numOctaves="2" seed={seed % 99} />
        <feDisplacementMap in="SourceGraphic" scale="0.13" />
      </filter>
      <g filter={`url(#${flour})`}>
        {dots.map(([x, y]) => <circle key={`${x},${y}`} cx={x} cy={y} r={0.17 * Math.sqrt(weight)} fill={line} />)}
        {paths.map((p, i) => <path key={i} d={p.d} pathLength={1} fill="none" stroke={line} strokeWidth={0.27 * weight} strokeLinecap="round" strokeLinejoin="round" />)}
      </g>
    </svg>
  );
}
