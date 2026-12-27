"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

const FULL = `#version 300 es
void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.-1.,0.,1.);}`;

/** Compiles a shader. set() looks each name up once and picks the right call from how many numbers it gets. */
function program(gl: WebGL2RenderingContext, frag: string, vert = FULL) {
  const p = gl.createProgram()!;
  for (const [type, src] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, `#version 300 es\nprecision highp float;\n${frag}`]] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) console.warn(gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  const at: Record<string, WebGLUniformLocation | null> = {};
  const find = (name: string) => (at[name] ??= gl.getUniformLocation(p, name));
  return {
    use: () => gl.useProgram(p),
    set(name: string, ...v: number[]) {
      const l = find(name);
      if (v.length === 1) gl.uniform1f(l, v[0]);
      else if (v.length === 2) gl.uniform2fv(l, v);
      else if (v.length === 3) gl.uniform3fv(l, v);
      else gl.uniform4fv(l, v);
    },
    image(name: string, unit: number, texture: WebGLTexture | null) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.uniform1i(find(name), unit);
    },
  };
}

const CLOTH_V = `#version 300 es
layout(location=0) in vec3 aAt;layout(location=1) in vec3 aUp;layout(location=2) in vec2 aUv;uniform vec2 uSize,uDrop;uniform float uFar;out vec2 vUv;out vec3 vN;out float vZ;
void main(){float k=1.+aAt.z/uFar;vec2 p=(aAt.xy-uSize*.5)*k+uSize*.5+uDrop*(1.+aAt.z*.02);vUv=aUv;vN=aUp;vZ=aAt.z;gl_Position=vec4(p/uSize*2.-1.,0.,1.);}`;
const CLOTH = `in vec2 vUv;in vec3 vN;in float vZ;uniform sampler2D uPic;uniform vec4 uCrop;uniform vec2 uPaper;uniform float uShade,uSheen;out vec4 o;
void main(){vec2 e=min(vUv,1.-vUv)*uPaper;float m=min(e.x,e.y);if(uShade>.5){o=vec4(.10,.05,.03,smoothstep(-0.,14.,m)*.26);return;}
  float b=max(8.,uPaper.x*.052);vec2 u=(vUv*uPaper-b)/(uPaper-2.*b);vec3 N=normalize(vN);bool back=N.z<0.;if(back)N=-N;
  vec3 paper=vec3(.93,.915,.88);vec3 c=paper;if(!back){vec3 t=texture(uPic,(clamp(u,0.,1.)-.5)*uCrop.xy+.5).rgb;c=mix(paper,t*t*.96+.012,smoothstep(b-.7,b+.7,m));}
  vec3 L=normalize(vec3(-.45,.55,.75)),H=normalize(L+vec3(0.,0.,1.));float d=max(0.,dot(N,L)),s=pow(max(0.,dot(N,H)),38.);
  c*=.34+.92*d;c+=s*.20*uSheen;c*=smoothstep(-1.,2.,m)*.06+.94;o=vec4(sqrt(c),smoothstep(0.,1.2,m));}`;

/** Calls frame() while the element can be seen. Return true to keep going, or nothing to rest until the next poke(). */
function runner(host: HTMLElement, frame: (dt: number) => boolean | void) {
  let raf = 0, last = 0, seen = false;
  const tick = (now: number) => {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (frame(dt) && seen && !document.hidden) raf ||= requestAnimationFrame(tick);
  };
  const poke = () => {
    if (raf || !seen || document.hidden) return;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  };
  const io = new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    poke();
  });
  const ro = new ResizeObserver(poke);
  io.observe(host);
  ro.observe(host);
  document.addEventListener("visibilitychange", poke);
  return {
    poke,
    stop() {
      cancelAnimationFrame(raf);
      raf = -1;
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", poke);
    },
  };
}

/** Starts the scene, and starts it again if the browser takes the graphics context away and later gives it back. */
function keep(canvas: HTMLCanvasElement, start: () => () => void) {
  let stop = start();
  const lost = (e: Event) => {
    e.preventDefault();
    stop();
  };
  const back = () => void (stop = start());
  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("webglcontextrestored", back);
  return () => {
    canvas.removeEventListener("webglcontextlost", lost);
    canvas.removeEventListener("webglcontextrestored", back);
    stop();
  };
}

type Print = { tex: WebGLTexture; crop: number[]; at: Float32Array; was: Float32Array; up: Float32Array; buf: WebGLBuffer; ups: WebGLBuffer; vao: WebGLVertexArrayObject; peg: HTMLElement; w: number; h: number; spot: number };
const NX = 9, NY = 10;

function line(host: HTMLElement, canvas: HTMLCanvasElement, rope: SVGPathElement, pegs: HTMLElement[], images: HTMLImageElement[], now: () => { wind: number; tilt: number }) {
  const gl = canvas.getContext("webgl2", { antialias: true, premultipliedAlpha: false });
  if (!gl) return () => {};
  const still = window.matchMedia("(prefers-reduced-motion: reduce)"), draw = program(gl, CLOTH, CLOTH_V), N = NX * NY;
  let W = 0, H = 0, gone = false, prints: Print[] = [], time = Math.random() * 9, slide = 0, pull = 0, loop = 1;
  const hand = { x: -999, y: -999, vx: 0, vy: 0, down: false, from: 0, base: 0 };
  const uv = new Float32Array(N * 2), order: number[] = [];
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) uv.set([i / (NX - 1), j / (NY - 1)], (j * NX + i) * 2);
  for (let j = 0; j < NY - 1; j++) for (let i = 0; i < NX - 1; i++) order.push(j * NX + i, j * NX + i + 1, (j + 1) * NX + i, j * NX + i + 1, (j + 1) * NX + i + 1, (j + 1) * NX + i);
  const uvs = gl.createBuffer(), index = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, uvs);
  gl.bufferData(gl.ARRAY_BUFFER, uv, gl.STATIC_DRAW);

  // The rope sags between the walls and gives a little under a tug.
  const sag = (x: number) => H * 0.86 - (1 - (2 * x / W - 1) ** 2) * H * 0.075 - pull * Math.exp(-(((x - hand.x) / 160) ** 2));

  const hang = (p: Print) => {
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) p.at.set([p.spot + (i / (NX - 1) - 0.5) * p.w, sag(p.spot) - (j / (NY - 1)) * p.h, 0], (j * NX + i) * 3);
    p.was.set(p.at);
  };

  const run = runner(host, (dt) => {
    if (gone || !prints.length || gl.isContextLost()) return;
    const w = host.clientWidth, h = host.clientHeight, dpr = Math.min(window.devicePixelRatio || 1, 2), calm = still.matches;
    if (w !== W || h !== H) {
      [W, H] = [w, h];
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      const size = Math.max(150, Math.min(300, W * 0.2, H * 0.5)), gap = size * 1.2;
      loop = Math.max(W + size * 1.6, gap * prints.length);
      prints.forEach((p, i) => {
        const wide = p.crop[2] > 1;
        p.w = size * (wide ? 1.12 : 0.86);
        p.h = p.w / p.crop[2];
        p.spot = ((i + 0.5) * loop) / prints.length - (loop - W) / 2;
        hang(p);
      });
    }
    time += dt;
    const { wind, tilt } = now(), steps = 2, sub = dt / steps;
    pull += ((hand.down ? 16 : 0) - pull) * (1 - Math.exp(-dt * 9));
    hand.vx *= Math.exp(-dt * 8);
    hand.vy *= Math.exp(-dt * 8);
    if (!hand.down) slide *= Math.exp(-dt * 2.6);
    const go = hand.down ? slide : slide * dt;
    if (hand.down) slide = 0;
    for (const p of prints) {
      p.spot += go;
      // Off one end, back on at the other.
      const edge = (loop - W) / 2;
      if (p.spot < -edge || p.spot > W + edge) {
        p.spot += p.spot < 0 ? loop : -loop;
        hang(p);
      }
      const a = p.at, b = p.was, cell = p.w / (NX - 1), drop = p.h / (NY - 1), lean = Math.sin(p.spot * 0.013 + 2) * tilt;
      for (let s = 0; s < steps && !calm; s++) {
        for (let k = 0; k < N; k++) {
          const o = k * 3, x = a[o], y = a[o + 1], z = a[o + 2], row = Math.floor(k / NX) / (NY - 1);
          // Gusts travel along the line, so the prints lift one after another.
          const gust = (Math.sin(x * 0.006 - time * 1.7) + Math.sin(x * 0.0023 - time * 0.83 + 2) + 0.55) * 310 * wind * row, ruffle = Math.sin(x * 0.045 + y * 0.03 - time * 5.2) * 150 * wind * row;
          const dx = x - hand.x, dy = y - hand.y, near = Math.exp(-(dx * dx + dy * dy) / 9000) * (hand.down ? 0 : 1);
          const ax = gust * 0.35 + near * hand.vx * 7, ay = -900 + near * hand.vy * 4, az = gust + ruffle - z * 9 - near * (260 + Math.hypot(hand.vx, hand.vy) * 1.6), drag = 0.982;
          a[o] = x + (x - b[o]) * drag + ax * sub * sub;
          a[o + 1] = y + (y - b[o + 1]) * drag + ay * sub * sub;
          a[o + 2] = z + (z - b[o + 2]) * drag + az * sub * sub;
          b[o] = x;
          b[o + 1] = y;
          b[o + 2] = z;
        }
        const link = (i: number, j: number, rest: number, stiff: number) => {
          const p1 = i * 3, p2 = j * 3, dx = a[p2] - a[p1], dy = a[p2 + 1] - a[p1 + 1], dz = a[p2 + 2] - a[p1 + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1, f = ((d - rest) / d) * 0.5 * stiff;
          a[p1] += dx * f;
          a[p1 + 1] += dy * f;
          a[p1 + 2] += dz * f;
          a[p2] -= dx * f;
          a[p2 + 1] -= dy * f;
          a[p2 + 2] -= dz * f;
        };
        for (let it = 0; it < 7; it++) {
          for (let j = 0; j < NY; j++)
            for (let i = 0; i < NX; i++) {
              const k = j * NX + i;
              if (i < NX - 1) link(k, k + 1, cell, 1);
              if (j < NY - 1) link(k, k + NX, drop, 1);
              if (i < NX - 1 && j < NY - 1) link(k, k + NX + 1, Math.hypot(cell, drop), 0.6);
              if (i && j < NY - 1) link(k, k + NX - 1, Math.hypot(cell, drop), 0.6);
              // Paper, not silk: it resists a fold.
              if (i < NX - 2) link(k, k + 2, cell * 2, 0.55);
              if (j < NY - 2) link(k, k + NX * 2, drop * 2, 0.35);
            }
          // One peg holds the middle of the top edge.
          for (const i of [NX >> 1, (NX >> 1) - 1, (NX >> 1) + 1]) {
            const off = (i - (NX >> 1)) * cell;
            a.set([p.spot + off * Math.cos(lean), sag(p.spot) + off * Math.sin(lean), 0], i * 3);
          }
        }
      }
      for (let j = 0; j < NY; j++)
        for (let i = 0; i < NX; i++) {
          const k = (j * NX + i) * 3, l = (j * NX + Math.max(0, i - 1)) * 3, r = (j * NX + Math.min(NX - 1, i + 1)) * 3, t = (Math.max(0, j - 1) * NX + i) * 3, u = (Math.min(NY - 1, j + 1) * NX + i) * 3;
          const x1 = a[r] - a[l], y1 = a[r + 1] - a[l + 1], z1 = a[r + 2] - a[l + 2], x2 = a[t] - a[u], y2 = a[t + 1] - a[u + 1], z2 = a[t + 2] - a[u + 2];
          p.up.set([y1 * z2 - z1 * y2, z1 * x2 - x1 * z2, x1 * y2 - y1 * x2], k);
        }
      gl.bindBuffer(gl.ARRAY_BUFFER, p.buf);
      gl.bufferData(gl.ARRAY_BUFFER, a, gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, p.ups);
      gl.bufferData(gl.ARRAY_BUFFER, p.up, gl.DYNAMIC_DRAW);
      p.peg.style.transform = `translate(${p.spot}px, ${H - sag(p.spot)}px) rotate(${-lean}rad)`;
    }
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    draw.use();
    draw.set("uSize", W, H);
    draw.set("uFar", 1100);
    draw.set("uSheen", 1);
    for (const shade of [1, 0]) {
      draw.set("uShade", shade);
      draw.set("uDrop", shade ? 22 : 0, shade ? -26 : 0);
      for (const p of prints) {
        draw.image("uPic", 0, p.tex);
        draw.set("uCrop", ...p.crop);
        draw.set("uPaper", p.w, p.h);
        gl.bindVertexArray(p.vao);
        gl.drawElements(gl.TRIANGLES, order.length, gl.UNSIGNED_SHORT, 0);
      }
    }
    gl.bindVertexArray(null);
    let d = "";
    for (let x = -20; x <= W + 20; x += W / 40) d += `${d ? "L" : "M"}${x.toFixed(1)} ${(H - sag(x) - 3).toFixed(1)}`;
    rope.setAttribute("d", d);
    host.toggleAttribute("data-drawn", true);
    return !calm || hand.down || Math.abs(slide) > 1;
  });

  Promise.all(images.map((i) => i.decode())).then(() => {
    if (gone) return;
    prints = images.map((img, i) => {
      const tex = gl.createTexture()!, vao = gl.createVertexArray()!, buf = gl.createBuffer()!, ups = gl.createBuffer()!, shape = Math.max(0.78, Math.min(1.35, img.naturalWidth / img.naturalHeight)), k = shape / (img.naturalWidth / img.naturalHeight);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      for (const t of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, t, gl.CLAMP_TO_EDGE);
      const p: Print = { tex, crop: [Math.min(1, k), Math.min(1, 1 / k), shape, 0], at: new Float32Array(N * 3), was: new Float32Array(N * 3), up: new Float32Array(N * 3), buf, ups, vao, peg: pegs[i], w: 1, h: 1, spot: 0 };
      gl.bindVertexArray(vao);
      for (const [n, b, size] of [[0, buf, 3], [1, ups, 3], [2, uvs, 2]] as const) {
        gl.bindBuffer(gl.ARRAY_BUFFER, b);
        gl.enableVertexAttribArray(n);
        gl.vertexAttribPointer(n, size, gl.FLOAT, false, 0, 0);
      }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index);
      if (!i) gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(order), gl.STATIC_DRAW);
      gl.bindVertexArray(null);
      return p;
    });
    W = 0;
    run.poke();
  }, () => {});

  const spot = (e: PointerEvent) => {
    const b = host.getBoundingClientRect(), k = host.clientWidth / b.width;
    return [(e.clientX - b.left) * k, (b.bottom - e.clientY) * k];
  };
  let then = 0, speed = 0;
  const move = (e: PointerEvent) => {
    const [x, y] = spot(e), dt = Math.max(8, e.timeStamp - then) / 1000;
    if (hand.x > -900) {
      if (hand.down) {
        slide += x - hand.x;
        speed = speed * 0.6 + ((x - hand.x) / dt) * 0.4;
      } else Object.assign(hand, { vx: hand.vx * 0.7 + ((x - hand.x) / dt) * 0.3, vy: hand.vy * 0.7 + ((y - hand.y) / dt) * 0.3 });
    }
    then = e.timeStamp;
    Object.assign(hand, { x, y });
    run.poke();
  };
  const down = (e: PointerEvent) => {
    if (e.button) return;
    host.setPointerCapture(e.pointerId);
    [hand.x, hand.y] = spot(e);
    hand.down = true;
    slide = speed = 0;
    then = e.timeStamp;
    run.poke();
  };
  const up = () => {
    if (!hand.down) return;
    hand.down = false;
    slide = Math.max(-2600, Math.min(2600, speed));
    run.poke();
  };
  const leave = () => Object.assign(hand, { x: -999, y: -999, vx: 0, vy: 0 });
  const key = (e: KeyboardEvent) => {
    const d = e.key === "ArrowLeft" ? 1 : e.key === "ArrowRight" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    slide = d * 620;
    run.poke();
  };
  const on: [string, EventListener][] = [["pointermove", move as EventListener], ["pointerdown", down as EventListener], ["pointerup", up], ["pointercancel", up], ["pointerleave", leave], ["keydown", key as EventListener]];
  for (const [n, f] of on) host.addEventListener(n, f);
  return () => {
    gone = true;
    run.stop();
    for (const [n, f] of on) host.removeEventListener(n, f);
  };
}

/**
 * Photographs pegged on a line to dry. Each one is a real sheet of paper in the wind: it lifts, turns its back and
 * settles. Pull the line along to see the rest.
 */
export function Clothesline({
  photos,
  wind = 1,
  tilt = 0.08,
  peg = "#c98d4b",
  children,
  className,
}: {
  photos: { src: string; alt: string }[];
  wind?: number;
  /** How crooked the prints hang. */
  tilt?: number;
  peg?: string;
  children?: React.ReactNode;
  className?: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const rope = useRef<SVGPathElement>(null);
  const live = useRef({ wind, tilt });
  const key = photos.map((p) => p.src).join(" ");

  useEffect(() => {
    live.current = { wind, tilt };
  });
  useEffect(() => {
    const el = host.current, c = canvas.current, r = rope.current;
    if (el && c && r) return keep(c, () => line(el, c, r, Array.from(el.querySelectorAll<HTMLElement>("[data-peg]")), Array.from(el.querySelectorAll<HTMLImageElement>("[data-print]")), () => live.current));
  }, [key]);

  return (
    <div ref={host} role="region" aria-label="Photographs on a line" tabIndex={0} className={cn("group/line relative isolate w-full cursor-grab touch-pan-y select-none overflow-hidden outline-offset-[-6px] outline-current focus-visible:outline-2 active:cursor-grabbing", className)}>
      {children}
      <ul className="absolute inset-x-0 top-[14%] flex justify-center gap-6 group-data-drawn/line:opacity-0">
        {photos.map((p) => (
          <li key={p.src} className="w-48 shrink-0 bg-white p-2.5 shadow-lg">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img data-print src={p.src} alt={p.alt} crossOrigin="anonymous" draggable={false} className="block w-full" />
          </li>
        ))}
      </ul>
      <svg aria-hidden className="pointer-events-none absolute inset-0 size-full overflow-visible">
        <path ref={rope} fill="none" stroke="#2b211a" strokeOpacity=".16" strokeWidth="3" transform="translate(16 24)" />
      </svg>
      <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 size-full" />
      <Rope from={rope} />
      {photos.map((p) => (
        <span key={p.src} data-peg aria-hidden className="pointer-events-none absolute left-0 top-0 opacity-0 group-data-drawn/line:opacity-100">
          <svg viewBox="0 0 16 58" className="absolute -left-2 -top-5 h-[58px] w-4 drop-shadow-[2px_4px_3px_rgb(0_0_0/30%)]">
            <path d="M2 1h5v56H4.500L1 48V3a2 2 0 0 1 1-2Z" fill={peg} />
            <path d="M9 1h5a2 2 0 0 1 1 2v45l-3.5 9H9Z" fill={`color-mix(in oklab, ${peg} 78%, #3a1d08)`} />
            <path d="M0 19h16v4H0z" fill="#c9ccd0" />
            <path d="M0 21.500h16V23H0z" fill="#7d8287" />
          </svg>
        </span>
      ))}
    </div>
  );
}

/** The rope in front of the prints, copied from the one that throws the shadow. */
function Rope({ from }: { from: React.RefObject<SVGPathElement | null> }) {
  const front = useRef<SVGPathElement>(null);
  useEffect(() => {
    const path = from.current;
    if (!path) return;
    const copy = new MutationObserver(() => front.current?.setAttribute("d", path.getAttribute("d") ?? ""));
    copy.observe(path, { attributes: true, attributeFilter: ["d"] });
    return () => copy.disconnect();
  }, [from]);
  return (
    <svg aria-hidden className="pointer-events-none absolute inset-0 size-full overflow-visible">
      <path ref={front} fill="none" stroke="#f4ead8" strokeWidth="3" />
    </svg>
  );
}
