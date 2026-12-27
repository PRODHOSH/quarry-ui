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

const SLIVER_V = `#version 300 es
layout(location=0) in vec4 aAt;layout(location=1) in vec2 aSize;uniform vec2 uSize,uDrop;uniform float uGrow;out vec2 q;out float vLift;
void main(){vec2 c=vec2(float(gl_VertexID&1),float(gl_VertexID>>1))*2.-1.;float s=sin(aAt.z),k=cos(aAt.z);vec2 p=c*aSize*(1.+uGrow);
  p=mat2(k,s,-s,k)*p+aAt.xy+uDrop*(1.+aAt.w*7.);q=c;vLift=aAt.w;gl_Position=vec4(p/uSize*2.-1.,0.,1.);}`;
const SLIVER = `in vec2 q;in float vLift;uniform vec3 uInk;uniform float uShade;out vec4 o;
void main(){float e=smoothstep(1.,.55,abs(q.y))*smoothstep(1.,.8,abs(q.x));if(uShade>.5){o=vec4(0.,0.,0.,e*.26*(1.-vLift*.45));return;}
  float glint=smoothstep(.35,.0,abs(q.y-.35))*(.12+.5*vLift);o=vec4(mix(uInk,vec3(1.),glint),e);}`;

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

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

const REACH = 78; // half the length of the magnet, in pixels

function filings(host: HTMLElement, canvas: HTMLCanvasElement, magnet: SVGSVGElement, words: HTMLElement, now: () => { ink: string; amount: number; strength: number }) {
  const gl = canvas.getContext("webgl2", { antialias: false, premultipliedAlpha: false });
  if (!gl) return () => {};
  const still = window.matchMedia("(prefers-reduced-motion: reduce)"), draw = program(gl, SLIVER, SLIVER_V), rows = gl.createVertexArray(), place = gl.createBuffer(), shape = gl.createBuffer();
  let W = 0, H = 0, count = 0, gone = false, time = 0;
  let home = new Float32Array(0), at = new Float32Array(0), speed = new Float32Array(0), rest = new Float32Array(0);
  const mag = { x: -400, y: -400, a: 0.5, tx: -400, ty: -400, on: 0, idle: 0 };

  // Scatter the filings: thick where the word is, a dusting everywhere else.
  const spill = () => {
    const r = words.getBoundingClientRect(), b = host.getBoundingClientRect(), k = host.clientWidth / b.width, css = getComputedStyle(words), size = parseFloat(css.fontSize);
    const c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true })!;
    c.width = W;
    c.height = H;
    g.font = `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;
    if ("letterSpacing" in g) g.letterSpacing = css.letterSpacing;
    const m = g.measureText("Hg"), up = m.fontBoundingBoxAscent, tall = up + m.fontBoundingBoxDescent, range = document.createRange(), walk = document.createTreeWalker(words, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode())
      for (const part of n.textContent!.matchAll(/\S+/g)) {
        range.setStart(n, part.index);
        range.setEnd(n, part.index + part[0].length);
        const t = range.getBoundingClientRect();
        g.fillText(part[0], (t.left - b.left) * k, (t.top - b.top) * k + (t.height * k - tall) / 2 + up);
      }
    const ink = g.getImageData(0, 0, W, H).data, long = Math.max(3.4, Math.min(8.5, size * 0.036)), step = long * 0.74, spots: number[] = [], amount = now().amount, box = [(r.left - b.left) * k - 4, (r.top - b.top) * k - 4, (r.right - b.left) * k + 4, (r.bottom - b.top) * k + 4];
    for (let y = Math.max(0, box[1]); y < Math.min(H, box[3]); y += step)
      for (let x = Math.max(0, box[0]); x < Math.min(W, box[2]); x += step) {
        const px = x + (Math.random() - 0.5) * step * 1.7, py = y + (Math.random() - 0.5) * step * 1.7;
        if (ink[((py | 0) * W + (px | 0)) * 4 + 3] > 127 && Math.random() < amount) spots.push(px, H - py);
      }
    const dust = Math.min(1500, (W * H) / 700);
    for (let i = 0; i < dust; i++) spots.push(Math.random() * W, Math.random() * H);
    count = spots.length / 2;
    home = new Float32Array(spots);
    at = new Float32Array(count * 4);
    speed = new Float32Array(count * 3);
    rest = new Float32Array(count);
    const sizes = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) {
      // Left alone they lie mostly one way, like hair.
      rest[i] = 0.62 + (Math.random() + Math.random() - 1) * (i * 2 < spots.length - dust * 2 ? 1 : 3);
      at.set([home[i * 2], home[i * 2 + 1], rest[i], 0], i * 4);
      const l = long * (0.6 + Math.random() * 0.75);
      sizes.set([l, 0.8 + Math.random() * 0.55], i * 2);
    }
    gl.bindVertexArray(rows);
    gl.bindBuffer(gl.ARRAY_BUFFER, shape);
    gl.bufferData(gl.ARRAY_BUFFER, sizes, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(1, 1);
    gl.bindBuffer(gl.ARRAY_BUFFER, place);
    gl.bufferData(gl.ARRAY_BUFFER, at, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(0, 1);
    gl.bindVertexArray(null);
  };

  const run = runner(host, (dt) => {
    if (gone || gl.isContextLost()) return;
    const w = host.clientWidth, h = host.clientHeight, dpr = Math.min(window.devicePixelRatio || 1, 2), calm = still.matches;
    if (w !== W || h !== H) {
      [W, H] = [w, h];
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      spill();
      if (mag.x < -300) Object.assign(mag, { x: W + 200, y: H * 0.8, tx: W * 0.84, ty: H * 0.22 });
    }
    time += dt;
    const { ink, strength } = now();
    // With nobody about, the magnet strolls across the word now and then.
    mag.idle += dt;
    if (!mag.on) Object.assign(mag, { tx: W * (0.5 + 0.44 * Math.cos(time * 0.42)), ty: H * (0.5 + 0.33 * Math.sin(time * 0.84)) });
    const was = [mag.x, mag.y], ease = 1 - Math.exp(-dt * (mag.on ? 13 : 2.4));
    mag.x += (mag.tx - mag.x) * ease;
    mag.y += (mag.ty - mag.y) * ease;
    const vx = mag.x - was[0], vy = mag.y - was[1], go = Math.hypot(vx, vy);
    if (go > 0.6) {
      const want = Math.atan2(vy, vx), turn = Math.atan2(Math.sin(want - mag.a), Math.cos(want - mag.a));
      // Either end may lead, so it never spins right round.
      mag.a += (Math.abs(turn) > Math.PI / 2 ? turn - Math.sign(turn) * Math.PI : turn) * Math.min(0.12, go * 0.012);
    }
    const c = Math.cos(mag.a), s = Math.sin(mag.a), nx = mag.x + c * REACH, ny = mag.y + s * REACH, sx = mag.x - c * REACH, sy = mag.y - s * REACH;
    magnet.style.transform = `translate(${mag.x}px, ${H - mag.y}px) rotate(${-mag.a}rad)`;
    const damp = Math.exp(-dt * 11), force = 5200 * strength * (calm ? 0 : 1);
    for (let i = 0; i < count; i++) {
      const j = i * 4, x = at[j], y = at[j + 1], ax = x - nx, ay = y - ny, bx = x - sx, by = y - sy, ra = ax * ax + ay * ay + 90, rb = bx * bx + by * by + 90, ia = 1 / (ra * Math.sqrt(ra)), ib = 1 / (rb * Math.sqrt(rb));
      // The field of two poles: out of one, into the other.
      const fx = ax * ia - bx * ib, fy = ay * ia - by * ib, f = Math.sqrt(fx * fx + fy * fy) * 9000 * strength, pull = f / (f + 0.55);
      let want = Math.atan2(fy, fx) - at[j + 2];
      want -= Math.PI * Math.round(want / Math.PI);
      let back = rest[i] - at[j + 2];
      back -= Math.PI * Math.round(back / Math.PI);
      speed[i * 3 + 2] = (speed[i * 3 + 2] + (want * pull * 420 + back * (1 - pull) * 70) * dt) * damp;
      at[j + 2] += speed[i * 3 + 2] * dt;
      // Close to a pole they jump off the page and crowd round it.
      const near = ra < rb ? ra : rb, tox = ra < rb ? -ax : -bx, toy = ra < rb ? -ay : -by, d = Math.sqrt(near), grip = near < 24000 ? force / (near + 500) : 0, hold = Math.max(0, 1 - 15 / d);
      speed[i * 3] = (speed[i * 3] + ((home[i * 2] - x) * 34 + (tox / d) * grip * 1500 * hold) * dt) * damp;
      speed[i * 3 + 1] = (speed[i * 3 + 1] + ((home[i * 2 + 1] - y) * 34 + (toy / d) * grip * 1500 * hold) * dt) * damp;
      at[j] += speed[i * 3] * dt;
      at[j + 1] += speed[i * 3 + 1] * dt;
      at[j + 3] += (Math.min(1, pull * pull) - at[j + 3]) * 0.2;
    }
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    draw.use();
    gl.bindVertexArray(rows);
    gl.bindBuffer(gl.ARRAY_BUFFER, place);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, at);
    draw.set("uSize", W, H);
    draw.set("uInk", ...rgb(ink));
    for (const shade of [1, 0]) {
      draw.set("uShade", shade);
      draw.set("uGrow", shade ? 0.5 : 0);
      draw.set("uDrop", shade ? 0.7 : 0, shade ? -0.9 : 0);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
    }
    gl.bindVertexArray(null);
    host.toggleAttribute("data-drawn", true);
    return !calm;
  });
  const move = (e: PointerEvent) => {
    const b = host.getBoundingClientRect(), k = host.clientWidth / b.width;
    Object.assign(mag, { tx: (e.clientX - b.left) * k, ty: (b.bottom - e.clientY) * k, on: 1 });
  };
  const leave = () => {
    mag.on = 0;
    // Pick the stroll up near where the pointer left.
    time = Math.acos(Math.max(-1, Math.min(1, (mag.x / W - 0.5) / 0.44))) / 0.42;
  };
  host.addEventListener("pointermove", move);
  host.addEventListener("pointerdown", move);
  host.addEventListener("pointerleave", leave);
  canvas.addEventListener("redraw", run.poke);
  document.fonts.ready.then(() => {
    if (gone || !W) return;
    spill();
    run.poke();
  });
  return () => {
    gone = true;
    run.stop();
    host.removeEventListener("pointermove", move);
    host.removeEventListener("pointerdown", move);
    host.removeEventListener("pointerleave", leave);
    canvas.removeEventListener("redraw", run.poke);
  };
}

/**
 * A heading spelled in iron filings, with a magnet for a cursor. Thousands of slivers turn along the real field of
 * the magnet, crowd round its poles, and lie back down into the word when it has gone.
 */
export function MagnetType({
  children = "Attraction",
  ink = "#17181b",
  amount = 1,
  strength = 1,
  as: Tag = "h2",
  className,
  textClassName,
}: {
  children?: string;
  /** Colour of the filings. */
  ink?: string;
  /** How thickly they are strewn, from 0 to 1. */
  amount?: number;
  strength?: number;
  as?: "h1" | "h2" | "h3" | "p";
  className?: string;
  /** Size, weight and font of the word. */
  textClassName?: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const magnet = useRef<SVGSVGElement>(null);
  const words = useRef<HTMLHeadingElement>(null);
  const live = useRef({ ink, amount, strength });

  useEffect(() => {
    live.current = { ink, amount, strength };
    canvas.current?.dispatchEvent(new Event("redraw"));
  });
  useEffect(() => {
    const el = host.current, c = canvas.current, m = magnet.current, w = words.current;
    if (el && c && m && w) return keep(c, () => filings(el, c, m, w, () => live.current));
  }, [children, textClassName, amount]);

  return (
    <div ref={host} className={cn("group/iron @container relative isolate grid w-full cursor-none select-none place-items-center overflow-hidden bg-[#eeece6] px-[4cqw] py-[12cqw]", className)} style={{ touchAction: "pan-y" }}>
      <Tag ref={words} className={cn("text-center text-[17cqw] font-extrabold leading-none tracking-[-0.03em] group-data-drawn/iron:text-transparent", textClassName)}>{children}</Tag>
      <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 size-full" />
      <svg ref={magnet} aria-hidden viewBox="-90 -24 180 48" className="pointer-events-none absolute -left-[90px] -top-6 h-12 w-[180px] overflow-visible drop-shadow-[0_10px_9px_rgb(0_0_0/28%)] motion-reduce:hidden" style={{ transform: "translate(-400px, 0)" }}>
        <defs>
          <linearGradient id="magnet-red" x2="0" y2="1"><stop stopColor="#ff7a5e" /><stop offset=".22" stopColor="#e2321d" /><stop offset="1" stopColor="#971407" /></linearGradient>
          <linearGradient id="magnet-steel" x2="0" y2="1"><stop stopColor="#fff" /><stop offset=".25" stopColor="#cfd4d9" /><stop offset="1" stopColor="#7d868e" /></linearGradient>
        </defs>
        <rect x="-82" y="-19" width="164" height="38" rx="5" fill="url(#magnet-steel)" />
        <path d="M-82-14a5 5 0 0 1 5-5H0v38h-77a5 5 0 0 1-5-5Z" fill="url(#magnet-red)" />
        <path d="M-78-15.5H78" stroke="#fff" strokeOpacity=".6" strokeWidth="2" strokeLinecap="round" />
        <text x="-60" y="8" fontSize="22" fontWeight="700" fill="#fff" textAnchor="middle">S</text>
        <text x="60" y="8" fontSize="22" fontWeight="700" fill="#3a4147" textAnchor="middle">N</text>
      </svg>
    </div>
  );
}
