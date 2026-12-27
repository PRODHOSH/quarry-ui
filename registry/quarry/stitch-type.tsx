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

/* Cloth, filling thread, edge thread. */
const LOOKS = {
  varsity: ["#17244a", "#f3e7cc", "#d8432e"],
  denim: ["#3c5f8d", "#f5b83d", "#fff3dc"],
  linen: ["#dccfb8", "#23553f", "#d9603b"],
  felt: ["#b3262c", "#ffe9d2", "#ffc04a"],
};

const CLOTH = `uniform vec2 uSize,uLamp;uniform float uDpr;uniform vec3 uCloth;out vec4 o;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 p=gl_FragCoord.xy/uDpr,w=p+vec2(n(p*.02),n(p*.02+9.))*5.;
  // A twill: every thread passes over two and under one, a step along on each row.
  vec2 id=floor(w/2.6),u=fract(w/2.6)-.5;float over=step(.5,mod(id.x+id.y,3.)/2.),k=over>.5?u.x:u.y;
  float bump=sqrt(max(0.,1.-4.*k*k))*(.75+.5*h(id*vec2(over,1.-over)+over*7.)),far=length(p-uLamp)/length(uSize);
  vec3 c=uCloth*(.52+.52*bump)*(.86+.28*n(p*.012))*(1.18-.62*far);c+=uCloth*.10*step(.985,h(id));
  o=vec4(pow(c,vec3(.4545)),1.);}`;

// One thread: from a to b, a little thicker than it is far from its neighbour.
const THREAD_V = `#version 300 es
layout(location=0) in vec4 aEnds;layout(location=1) in vec4 aKind;uniform vec2 uSize,uDrop;uniform float uDone,uWide,uSoft;out vec2 q;out vec2 vWay;out float vLong;flat out vec2 vKind;
void main(){float k=clamp(uDone-aKind.x,0.,1.);vec2 a=aEnds.xy,b=mix(a,aEnds.zw,k),d=aEnds.zw-a;float l=max(.01,length(d));d/=l;vec2 c=vec2(float(gl_VertexID&1),float(gl_VertexID>>1)*2.-1.);
  float w=uWide*aKind.z*(1.+uSoft);vec2 p=mix(a-d*w*.5,b+d*w*.5,c.x)+vec2(-d.y,d.x)*c.y*w+uDrop;q=vec2(c.x,c.y);vWay=d;vLong=l;vKind=vec2(aKind.y,fract(aKind.x*.618));
  gl_Position=k<=0.?vec4(2.,2.,0.,1.):vec4(p/uSize*2.-1.,0.,1.);}`;
const THREAD = `in vec2 q;in vec2 vWay;in float vLong;flat in vec2 vKind;uniform vec3 uInk[2];uniform vec2 uLamp,uSize;uniform float uShade,uDpr;out vec4 o;
void main(){float v=q.y,u=q.x;if(uShade>.5){float a=smoothstep(1.,.1,abs(v))*smoothstep(0.,.12,u)*smoothstep(1.,.88,u);o=vec4(0.,0.,0.,a*.34);return;}
  float round_=sqrt(max(0.,1.-v*v));if(abs(v)>.98)discard;
  // Two plies twisted together, bowed up in the middle where the thread leaves the cloth.
  float ply=.5+.5*sin((u*vLong*1.9+v*1.5));vec2 side=vec2(-vWay.y,vWay.x);
  vec3 N=normalize(vec3(side*v*1.05+vWay*(u-.5)*1.25,round_*.8+.32));
  vec2 p=gl_FragCoord.xy/uDpr;vec3 L=normalize(vec3((uLamp-p)/length(uSize)*2.4,.62)),V=vec3(0.,0.,1.),H=normalize(L+V),T=normalize(vec3(vWay,-(u-.5)*1.1));
  float dif=max(0.,dot(N,L)),th=dot(T,H),silk=pow(max(0.,sqrt(1.-th*th)),42.);
  vec3 c=mix(uInk[0],uInk[1],vKind.x);c*=.90+.2*vKind.y;
  c=c*(.30+.80*dif)*(.80+.20*ply)+(c*.75+.25)*silk*.50*round_*(.7+.3*ply);c*=mix(.62,1.,smoothstep(0.,.1,u)*smoothstep(1.,.9,u));
  o=vec4(pow(max(c,0.),vec3(.4545)),1.);}`;

const linear = (hex: string) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);

/** Follows every outline of a drawn word and returns the points, in order. */
function outlines(ink: Uint8ClampedArray, w: number, h: number) {
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : ink[y * w + x]), seen = new Uint8Array(w * h), out: [number, number][][] = [];
  const cut = (a: number, b: number) => (127.5 - a) / (b - a || 1);
  for (let sy = 0; sy < h - 1; sy++)
    for (let sx = 0; sx < w - 1; sx++) {
      // Start on a side where the ink begins, then walk with the ink on the right.
      if (seen[sy * w + sx] || !(at(sx, sy) <= 127 && at(sx, sy + 1) > 127)) continue;
      const path: [number, number][] = [];
      let x = sx, y = sy, from = 0; // 0 left, 1 top, 2 right, 3 bottom
      for (let guard = 0; guard < 40000; guard++) {
        const a = at(x, y), b = at(x + 1, y), c = at(x + 1, y + 1), d = at(x, y + 1);
        if (from === 0) {
          if (seen[y * w + x]) break;
          if (a <= 127 && d > 127) seen[y * w + x] = 1;
        }
        const sides = [(a > 127) !== (d > 127), (a > 127) !== (b > 127), (b > 127) !== (c > 127), (d > 127) !== (c > 127)];
        path.push(from === 0 ? [x, y + cut(a, d)] : from === 1 ? [x + cut(a, b), y] : from === 2 ? [x + 1, y + cut(b, c)] : [x + cut(d, c), y + 1]);
        const next = [1, 2, 3].map((i) => (from + (from % 2 ? i : 4 - i)) % 4).find((s) => sides[s]);
        if (next === undefined) break;
        if (next === 0) x--;
        else if (next === 1) y--;
        else if (next === 2) x++;
        else y++;
        from = (next + 2) % 4;
        if (x < -1 || y < -1 || x > w || y > h) break;
      }
      if (path.length > 14) out.push(path);
    }
  return out;
}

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

function sew(host: HTMLElement, canvas: HTMLCanvasElement, needle: SVGSVGElement, words: HTMLElement, now: () => { colors: string[]; seconds: number; edge: number }) {
  const gl = canvas.getContext("webgl2", { antialias: true, alpha: false });
  if (!gl) return () => {};
  const still = window.matchMedia("(prefers-reduced-motion: reduce)"), cloth = program(gl, CLOTH), thread = program(gl, THREAD, THREAD_V), buffer = gl.createBuffer(), rows = gl.createVertexArray();
  let W = 0, H = 0, wide = 1.5, count = 0, ends = new Float32Array(0), done = 0, gone = false;
  const lamp = { x: 0, y: 0 }, aim = { x: 0, y: 0, on: 0 };

  // Reads the heading where it stands and works out every stitch: first the filling, then the edge.
  const plan = () => {
    const r = words.getBoundingClientRect(), b = host.getBoundingClientRect(), k = host.clientWidth / b.width, css = getComputedStyle(words), size = parseFloat(css.fontSize), pad = 12;
    const w = Math.ceil(r.width * k + pad * 2), h = Math.ceil(r.height * k + pad * 2), c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true })!;
    c.width = w;
    c.height = h;
    g.font = `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;
    if ("letterSpacing" in g) g.letterSpacing = css.letterSpacing;
    const m = g.measureText("Hg"), up = m.fontBoundingBoxAscent, tall = up + m.fontBoundingBoxDescent, range = document.createRange(), walk = document.createTreeWalker(words, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode())
      for (const part of n.textContent!.matchAll(/\S+/g)) {
        range.setStart(n, part.index);
        range.setEnd(n, part.index + part[0].length);
        const t = range.getBoundingClientRect();
        g.fillText(part[0], (t.left - r.left) * k + pad, (t.top - r.top) * k + pad + (t.height * k - tall) / 2 + up);
      }
    const raw = g.getImageData(0, 0, w, h).data, ink = new Uint8ClampedArray(w * h);
    for (let i = 0; i < ink.length; i++) ink[i] = raw[i * 4 + 3];
    const X = (r.left - b.left) * k - pad, Y = (b.bottom - r.top) * k + pad, list: number[][] = [];
    wide = Math.max(1.05, Math.min(1.9, size / 95));
    const gap = wide * 1.32, slope = -0.55, long = Math.max(16, size * 0.17), inside = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && ink[(y | 0) * w + (x | 0)] > 127;
    const cos = Math.cos(slope), sin = Math.sin(slope), hop = () => (Math.random() - 0.5) * wide * 0.9;
    // Filling: slanted rows from left to right, each long run broken in a different place so no seam shows.
    for (let s = 0, row = 0; s < w + h; s += gap, row++) {
      let start = -1;
      for (let t = -h; t < h * 1.5; t += 0.7) {
        const x = s + t * sin * -1 - h * 0.3, y = t * cos, on = inside(x, y);
        if (on && start < 0) start = t;
        if (start >= 0 && (!on || (t - start > long * 0.5 && Math.abs((t + (row % 4) * long * 0.27) % long) < 0.7))) {
          if (t - start > 1.5) {
            const p = [s - start * sin - h * 0.3, start * cos, s - t * sin - h * 0.3, t * cos], flip = row % 2;
            list.push([p[flip ? 2 : 0], p[flip ? 3 : 1], p[flip ? 0 : 2], p[flip ? 1 : 3], 0, 1]);
          }
          start = on ? t : -1;
        }
      }
    }
    // The rows were found by slant. Sew them letter by letter, from the left.
    const fill = list.sort((a, b) => Math.floor(a[1] / tall) - Math.floor(b[1] / tall) || a[0] + a[1] * 0.6 - (b[0] + b[1] * 0.6)), edge: number[][] = [];
    const reach = size * 0.034 * now().edge;
    if (reach > 0.4)
      for (const path of outlines(ink, w, h)) {
        let left = 0;
        const N = path.length;
        for (let i = 0; i < N; i++) {
          const a = path[i], z = path[(i + 1) % N], l = Math.hypot(z[0] - a[0], z[1] - a[1]);
          if (l > 6) continue;
          for (left -= l; left <= 0; left += gap * 0.94) {
            const p = path[(i + N - 5) % N], q = path[(i + 5) % N], d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = -(q[1] - p[1]) / d, ny = (q[0] - p[0]) / d, o = reach * 0.55, e = reach * 1.05;
            edge.push([a[0] + nx * o + hop() * 0.4, a[1] + ny * o + hop() * 0.4, a[0] - nx * e, a[1] - ny * e, 1, 1.05]);
          }
        }
      }
    const all = [...fill, ...edge], data = new Float32Array(all.length * 8);
    count = all.length;
    ends = new Float32Array(count * 2);
    all.forEach(([x1, y1, x2, y2, kind, fat], i) => {
      data.set([X + x1 + hop() * 0.3, Y - y1 + hop() * 0.3, X + x2 + hop() * 0.3, Y - y2 + hop() * 0.3, i, kind, fat, 0], i * 8);
      ends.set([X + x2, Y - y2], i * 2);
    });
    gl.bindVertexArray(rows);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    for (const i of [0, 1]) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16);
      gl.vertexAttribDivisor(i, 1);
    }
    gl.bindVertexArray(null);
  };

  const run = runner(host, (dt) => {
    if (gone || gl.isContextLost()) return;
    const w = host.clientWidth, h = host.clientHeight, dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (w !== W || h !== H) {
      const first = !W;
      [W, H] = [w, h];
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      Object.assign(lamp, { x: W * 0.3, y: H * 0.95 });
      plan();
      if (!first || still.matches) done = count;
    }
    const { colors, seconds } = now(), sewing = done < count;
    if (sewing) done = still.matches ? count : Math.min(count, done + (dt * count) / seconds);
    const tx = aim.on ? aim.x : W * 0.3, ty = aim.on ? aim.y : H * 0.95, k = still.matches ? 1 : 1 - Math.exp(-dt * 7);
    lamp.x += (tx - lamp.x) * k;
    lamp.y += (ty - lamp.y) * k;
    gl.disable(gl.BLEND);
    cloth.use();
    cloth.set("uSize", W, H);
    cloth.set("uDpr", dpr);
    cloth.set("uLamp", lamp.x, lamp.y);
    cloth.set("uCloth", ...linear(colors[0]));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    thread.use();
    gl.bindVertexArray(rows);
    thread.set("uSize", W, H);
    thread.set("uDpr", dpr);
    thread.set("uDone", done);
    thread.set("uWide", wide);
    thread.set("uLamp", lamp.x, lamp.y);
    thread.set("uInk[0]", ...linear(colors[1]));
    thread.set("uInk[1]", ...linear(colors[2]));
    // The shadow leans away from the lamp.
    const d = Math.hypot(W / 2 - lamp.x, H / 2 - lamp.y) || 1;
    for (const shade of [1, 0]) {
      thread.set("uShade", shade);
      thread.set("uSoft", shade ? 2.2 : 0);
      thread.set("uDrop", shade ? ((W / 2 - lamp.x) / d) * wide * 1.8 : 0, shade ? ((H / 2 - lamp.y) / d) * wide * 1.8 : 0);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
    }
    gl.bindVertexArray(null);
    // The needle leads the thread, dipping with each stitch.
    const i = Math.min(count - 1, Math.floor(done)), dip = Math.abs(Math.sin(performance.now() / 45)) * 7;
    needle.style.opacity = sewing && !still.matches ? "1" : "0";
    if (sewing && i >= 0) needle.style.transform = `translate(${ends[i * 2]}px, ${H - ends[i * 2 + 1] - dip}px)`;
    canvas.style.opacity = "1";
    host.toggleAttribute("data-drawn", true);
    return done < count || (!still.matches && Math.hypot(tx - lamp.x, ty - lamp.y) > 0.5);
  });
  const move = (e: PointerEvent) => {
    const b = host.getBoundingClientRect(), k = host.clientWidth / b.width;
    Object.assign(aim, { x: (e.clientX - b.left) * k, y: (b.bottom - e.clientY) * k, on: 1 });
    run.poke();
  };
  const leave = () => {
    aim.on = 0;
    run.poke();
  };
  const again = () => {
    if (still.matches) return;
    done = 0;
    run.poke();
  };
  host.addEventListener("pointermove", move);
  host.addEventListener("pointerleave", leave);
  host.addEventListener("dblclick", again);
  canvas.addEventListener("redraw", run.poke);
  document.fonts.ready.then(() => {
    if (gone || !W) return;
    plan();
    run.poke();
  });
  return () => {
    gone = true;
    run.stop();
    host.removeEventListener("pointermove", move);
    host.removeEventListener("pointerleave", leave);
    host.removeEventListener("dblclick", again);
    canvas.removeEventListener("redraw", run.poke);
  };
}

/**
 * A heading sewn into cloth, thread by thread, in your own font. Thousands of real stitches fill the letters and a
 * second colour binds the edge. The silk catches the light as the pointer moves. Double click to sew it again.
 */
export function StitchType({
  children = "Made by hand",
  look = "varsity",
  colors,
  seconds = 5,
  edge = 1,
  as: Tag = "h2",
  className,
  textClassName,
}: {
  children?: string;
  look?: keyof typeof LOOKS;
  /** Cloth, filling thread and edge thread. */
  colors?: string[];
  /** How long the sewing takes. */
  seconds?: number;
  /** Thickness of the edge. 0 leaves it out. */
  edge?: number;
  as?: "h1" | "h2" | "h3" | "p";
  className?: string;
  /** Size, weight and font of the words. */
  textClassName?: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const needle = useRef<SVGSVGElement>(null);
  const words = useRef<HTMLHeadingElement>(null);
  const ink = colors?.length === 3 ? colors : LOOKS[look] ?? LOOKS.varsity;
  const live = useRef({ colors: ink, seconds, edge });

  useEffect(() => {
    live.current = { colors: ink, seconds, edge };
    canvas.current?.dispatchEvent(new Event("redraw"));
  });
  useEffect(() => {
    const el = host.current, c = canvas.current, n = needle.current, w = words.current;
    if (el && c && n && w) return keep(c, () => sew(el, c, n, w, () => live.current));
  }, [children, textClassName, edge]);

  return (
    <div ref={host} className={cn("group/sewn @container relative isolate grid w-full select-none place-items-center overflow-hidden px-[6cqw] py-[9cqw]", className)} style={{ background: ink[0], color: ink[1], touchAction: "pan-y" }}>
      <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 -z-10 size-full opacity-0 transition-opacity duration-300" />
      <Tag ref={words} className={cn("text-balance text-center text-[15cqw] font-extrabold leading-[1.02] group-data-drawn/sewn:text-transparent", textClassName)}>{children}</Tag>
      <svg ref={needle} aria-hidden viewBox="0 0 80 80" className="pointer-events-none absolute left-0 top-0 -mt-20 size-20 overflow-visible opacity-0">
        <path d="M0 80 58 14q6-7 11-2.5t-1 11Z" fill="#dfe5ea" stroke="#5b656e" strokeWidth=".8" />
        <path d="m58 21 7-7" stroke="#39424a" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M61 18c14-22 26 4 40-16" fill="none" stroke={ink[1]} strokeWidth="2" strokeLinecap="round" />
      </svg>
    </div>
  );
}
