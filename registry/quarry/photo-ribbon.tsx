"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export type RibbonPhoto = { src: string; alt: string; title?: string; note?: string };

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

const VERT = `#version 300 es
in vec3 at; in vec2 uv; in vec2 face;
uniform mat4 view; out vec2 vUv; out vec3 vAt; out vec2 vFace;
void main(){ vUv=uv; vAt=at; vFace=face; gl_Position=view*vec4(at,1.); }`;
const FRAG = `#version 300 es
precision highp float;
in vec2 vUv; in vec3 vAt; in vec2 vFace; out vec4 c;
uniform sampler2D photo; uniform vec2 crop; uniform float ratio, ready, corner; uniform vec3 eye, ground, paper;
void main(){
  vec2 p=(vUv-.5)*vec2(ratio,1.), b=vec2(ratio,1.)*.5-corner, q=abs(p)-b;
  float d=length(max(q,0.))+min(max(q.x,q.y),0.)-corner, a=1.-smoothstep(-fwidth(d),fwidth(d)*.25,d);
  if(a<.004) discard;
  vec3 n=normalize(vec3(vFace.x,0.,vFace.y)), look=normalize(eye-vAt);
  float side=dot(n,look); bool back=side<0.; n=back?-n:n;
  vec2 u=(vUv-.5)*crop+.5; vec3 pic=mix(paper*.8,texture(photo,u).rgb,ready);
  vec3 col=back?mix(paper,pic,.12):pic;
  vec3 sun=normalize(vec3(-.45,.55,.9)); float lit=max(dot(n,sun),0.);
  float shine=pow(max(dot(reflect(-sun,n),look),0.),22.);
  col=col*(.36+.78*lit)+shine*(back?.05:.17);
  // Pictures sink into the room as they go further back.
  float far=smoothstep(.2,-4.6,vAt.z); col=mix(col,ground,far*.86);
  c=vec4(col*a,a);
}`;

/** The way the ribbon runs: straight in front of you, then bending more and more, until it curls up behind itself. */
const REACH = 8.4, STEP = 0.02;
const PATH = (() => {
  const half: { x: number; z: number; turn: number }[] = [];
  let x = 0, z = 0, turn = 0;
  for (let s = 0; s <= REACH + 0.6; s += STEP) {
    half.push({ x, z, turn });
    turn += (0.035 + 0.2 * Math.max(0, s - 0.7) ** 1.05) * STEP;
    x += Math.cos(turn) * STEP;
    z -= Math.sin(turn) * STEP;
  }
  return half;
})();
const along = (s: number) => {
  const k = clamp(Math.abs(s) / STEP, 0, PATH.length - 1.001), i = Math.floor(k), f = k - i, a = PATH[i], b = PATH[i + 1], way = s < 0 ? -1 : 1;
  const turn = (a.turn + (b.turn - a.turn) * f) * way;
  return { x: (a.x + (b.x - a.x) * f) * way, y: -s * 0.105, z: a.z + (b.z - a.z) * f, nx: Math.sin(turn), nz: Math.cos(turn) };
};

const CUTS = 26;
const EYE = [0, 0.3, 5.4];

/**
 * A gallery printed on one long ribbon. It lies flat in front of you and curls up at both ends. Drag it, throw it, or
 * pick a picture in the distance and it travels round to you.
 */
export function PhotoRibbon({
  photos,
  ground = "#14110f",
  paper = "#efe8da",
  ratio = 0.78,
  gap = 0.09,
  corner = 0.035,
  className,
}: {
  photos: RibbonPhoto[];
  /** Colour of the room. Pictures fade into it as they go back. */
  ground?: string;
  /** The back of the ribbon. */
  paper?: string;
  /** Width of a picture divided by its height. */
  ratio?: number;
  /** Space between two pictures, where 1 is the height of a picture. */
  gap?: number;
  /** Roundness of the corners, where 1 is the height of a picture. */
  corner?: number;
  className?: string;
}) {
  const root = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  const [at, setAt] = useState(0);
  const [live, setLive] = useState(false);
  const s = useRef({ p: -1.4, v: 0, to: 0, held: false, wake: () => {}, hit: (() => null) as (x: number, y: number) => number | null });
  const n = photos.length, tall = 1.62, pitch = (ratio + gap) * tall;

  const go = useCallback((to: number) => {
    s.current.to = to;
    setAt((((Math.round(to) % n) + n) % n));
    s.current.wake();
  }, [n]);

  useEffect(() => {
    const el = root.current, cv = canvas.current, m = s.current;
    const gl = cv?.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true });
    if (!el || !cv || !gl) return;
    const make = (type: number, text: string) => {
      const sh = gl.createShader(type)!;
      gl.shaderSource(sh, text);
      gl.compileShader(sh);
      return sh;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, make(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, make(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    const u = (name: string) => gl.getUniformLocation(prog, name);
    const where = { view: u("view"), crop: u("crop"), ready: u("ready") };
    const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255 || 0);
    gl.uniform1f(u("ratio"), ratio);
    gl.uniform1f(u("corner"), corner);
    gl.uniform3fv(u("eye"), EYE);
    gl.uniform3fv(u("ground"), rgb(ground));
    gl.uniform3fv(u("paper"), rgb(paper));
    const data = new Float32Array((CUTS + 1) * 2 * 7), buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
    [["at", 3, 0], ["uv", 2, 12], ["face", 2, 20]].forEach(([name, size, from]) => {
      const a = gl.getAttribLocation(prog, name as string);
      gl.enableVertexAttribArray(a);
      gl.vertexAttribPointer(a, size as number, gl.FLOAT, false, 28, from as number);
    });
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    let alive = true, seen = false, raf = 0, last = 0, w = 1, h = 1;
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    const soft = gl.getExtension("EXT_texture_filter_anisotropic");
    const prints = photos.map((photo) => {
      const tex = gl.createTexture(), print = { tex, ready: 0, crop: [1, 1] };
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
      const img = new Image();
      if (/^https?:/.test(photo.src)) img.crossOrigin = "anonymous";
      img.onload = () => {
        if (!alive) return;
        // Big originals are made smaller first, so a phone never has to hold them.
        const k = Math.min(1, 900 / Math.max(img.naturalWidth, img.naturalHeight)), small = document.createElement("canvas");
        small.width = Math.max(1, Math.round(img.naturalWidth * k));
        small.height = Math.max(1, Math.round(img.naturalHeight * k));
        small.getContext("2d")!.drawImage(img, 0, 0, small.width, small.height);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, small);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        if (soft) gl.texParameterf(gl.TEXTURE_2D, soft.TEXTURE_MAX_ANISOTROPY_EXT, 8);
        const own = img.naturalWidth / img.naturalHeight;
        print.crop = own > ratio ? [ratio / own, 1] : [1, own / ratio];
        print.ready = 1;
        poke();
      };
      img.src = photo.src;
      return print;
    });

    const f = 3.35;
    let wide = 1;
    /** Where a point in the room lands on the canvas, from -1 to 1. */
    const project = (x: number, y: number, z: number) => {
      const d = EYE[2] - z;
      return [((x * f) / d) * wide, ((y - EYE[1] * 0.45) * f) / d];
    };
    const draw = () => {
      // On a tall screen the room is seen from closer, so the front picture still fills it.
      const zoom = clamp(w / h / 1.35, 0.6, 1);
      wide = (h / w) * 1;
      const near = 0.1, away = 30, fz = f * zoom;
      gl.viewport(0, 0, cv.width, cv.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniformMatrix4fv(where.view, false, [fz * wide, 0, 0, 0, 0, fz, 0, 0, 0, 0, -(away + near) / (away - near), -1, 0, -EYE[1] * 0.45 * fz, (EYE[2] * (away + near) - 2 * away * near) / (away - near), EYE[2]]);
      const many = Math.ceil(REACH / pitch), middle = Math.round(m.p);
      const list = Array.from({ length: many * 2 + 1 }, (_, i) => middle - many + i).map((i) => ({ i, s: (i - m.p) * pitch })).filter((c) => Math.abs(c.s) < REACH);
      list.sort((a, b) => along(a.s).z - along(b.s).z);
      for (const { i, s: mid } of list) {
        const print = prints[((i % n) + n) % n], width = ratio * tall;
        for (let k = 0; k <= CUTS; k++) {
          const t = k / CUTS, p = along(mid + (t - 0.5) * width);
          for (let j = 0; j < 2; j++) data.set([p.x, p.y + (j - 0.5) * tall, p.z, t, 1 - j, p.nx, p.nz], (k * 2 + j) * 7);
        }
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, data);
        gl.bindTexture(gl.TEXTURE_2D, print.tex);
        gl.uniform2fv(where.crop, print.crop);
        gl.uniform1f(where.ready, print.ready);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, (CUTS + 1) * 2);
      }
      m.hit = (px, py) => {
        for (const { i, s: mid } of [...list].reverse()) {
          const xs: number[] = [], ys: number[] = [];
          for (const t of [-0.5, 0, 0.5]) for (const j of [-0.5, 0.5]) {
            const p = along(mid + t * ratio * tall), [x, y] = project(p.x, p.y + j * tall, p.z);
            xs.push(x * zoom);
            ys.push(y * zoom);
          }
          if (px > Math.min(...xs) && px < Math.max(...xs) && py > Math.min(...ys) && py < Math.max(...ys)) return i;
        }
        return null;
      };
    };
    const tick = (now: number) => {
      const dt = Math.min(0.032, (now - last) / 1000);
      last = now;
      if (calm.matches && !m.held) Object.assign(m, { p: m.to, v: 0 });
      else {
        const pull = m.held ? 420 : 46, drag = m.held ? 34 : 10.5;
        m.v = (m.v + (m.to - m.p) * pull * dt) * Math.exp(-dt * drag);
        m.p += m.v * dt;
      }
      draw();
      raf = seen && (m.held || Math.abs(m.to - m.p) + Math.abs(m.v) * 0.1 > 0.0008) ? requestAnimationFrame(tick) : 0;
    };
    const poke = () => {
      if (raf || !seen) return;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };
    m.wake = poke;
    const ro = new ResizeObserver(() => {
      const sharp = Math.min(devicePixelRatio || 1, 2);
      w = cv.clientWidth || 1;
      h = cv.clientHeight || 1;
      cv.width = Math.round(w * sharp);
      cv.height = Math.round(h * sharp);
      draw();
    });
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      poke();
    }, { threshold: 0.1 });
    ro.observe(cv);
    io.observe(el);
    const start = requestAnimationFrame(() => setLive(true));
    const lost = (e: Event) => {
      e.preventDefault();
      setLive(false);
    };
    cv.addEventListener("webglcontextlost", lost);
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      cancelAnimationFrame(start);
      ro.disconnect();
      io.disconnect();
      cv.removeEventListener("webglcontextlost", lost);
      m.wake = () => {};
      prints.forEach((p) => gl.deleteTexture(p.tex));
      gl.deleteBuffer(buffer);
      gl.deleteProgram(prog);
    };
  }, [photos, n, ratio, corner, ground, paper, pitch]);

  const grip = useRef<{ x: number; from: number; t: number; lx: number; speed: number; far: number } | null>(null);
  const down = (e: React.PointerEvent) => {
    if (e.button) return;
    grip.current = { x: e.clientX, from: s.current.p, t: e.timeStamp, lx: e.clientX, speed: 0, far: 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: React.PointerEvent) => {
    const g = grip.current;
    if (!g) return;
    const unit = e.currentTarget.clientHeight * 0.72;
    g.far = Math.max(g.far, Math.abs(e.clientX - g.x));
    if (g.far < 6) return;
    s.current.held = true;
    g.speed = g.speed * 0.7 + ((g.lx - e.clientX) / unit / Math.max(0.008, (e.timeStamp - g.t) / 1000)) * 0.3;
    g.t = e.timeStamp;
    g.lx = e.clientX;
    s.current.to = g.from + (g.x - e.clientX) / unit;
    s.current.wake();
  };
  const up = (e: React.PointerEvent) => {
    const g = grip.current, m = s.current;
    grip.current = null;
    if (!g) return;
    m.held = false;
    if (g.far >= 6) return go(Math.round(m.to + clamp(e.timeStamp - g.t > 90 ? 0 : g.speed * 0.32, -4, 4)));
    const b = e.currentTarget.getBoundingClientRect(), i = m.hit(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2);
    if (i !== null) go(i);
  };
  const step = (by: number) => go(Math.round(s.current.to) + by);
  const now = photos[at];

  return (
    <div ref={root} className={cn("relative w-full overflow-hidden", className)} style={{ background: ground }}>
      <div
        role="group"
        aria-roledescription="gallery"
        aria-label="Pictures. Use the left and right arrow keys."
        tabIndex={0}
        onKeyDown={(e) => {
          const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
          if (!by) return;
          e.preventDefault();
          step(by);
        }}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={() => { grip.current = null; s.current.held = false; go(Math.round(s.current.to)); }}
        className="relative h-[clamp(24rem,46vw,38rem)] w-full cursor-grab touch-pan-y select-none focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white active:cursor-grabbing"
      >
        <canvas ref={canvas} aria-hidden className={cn("absolute inset-0 size-full transition-opacity duration-700", live ? "opacity-100" : "opacity-0")} />
        {/* The same pictures as a plain row: for screen readers, and for anyone whose browser cannot draw the ribbon. */}
        <ul className={live ? "sr-only" : "absolute inset-0 flex snap-x snap-mandatory items-center gap-4 overflow-x-auto px-[10%]"}>
          {photos.map((p) => (
            <li key={p.src} className="h-[70%] shrink-0 snap-center" style={{ aspectRatio: ratio }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.src} alt={p.alt} draggable={false} className="size-full rounded-lg object-cover" />
            </li>
          ))}
        </ul>
      </div>
      <div className="relative flex items-end justify-between gap-6 px-[5%] pb-7 text-white">
        <div aria-live="polite" className="min-h-14 min-w-0">
          {now?.title && <p key={at} className="text-balance text-[clamp(1.375rem,2.6vw,2.125rem)] leading-tight motion-safe:animate-in motion-safe:fade-in motion-safe:duration-500">{now.title}{now.note && <span className="mt-1 block text-[0.9375rem] leading-normal text-white/65">{now.note}</span>}</p>}
        </div>
        <div className="flex shrink-0 gap-2">
          {[-1, 1].map((by) => (
            <button key={by} type="button" aria-label={by < 0 ? "Previous picture" : "Next picture"} onClick={() => step(by)} className="grid size-11 place-items-center rounded-full border border-white/25 transition-[background-color,scale] duration-150 hover:bg-white/10 active:scale-95">
              <svg aria-hidden viewBox="0 0 24 24" className={cn("size-5", by < 0 && "-scale-x-100")} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14m-6-6 6 6-6 6" /></svg>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
