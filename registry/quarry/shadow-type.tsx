"use client";

import { useEffect, useRef, useState } from "react";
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

/* Hour, ground, light. The day runs through these. */
const DAY: [number, string, string][] = [
  [0, "#2a3566", "#a9bdf5"],
  [5, "#5d5388", "#dcc2ea"],
  [6.5, "#d79c86", "#ffd9b0"],
  [9, "#ecdfcb", "#fff3dc"],
  [12, "#f1ede4", "#ffffff"],
  [15.5, "#efe0c6", "#fff0cf"],
  [18, "#ee9a63", "#ffd79a"],
  [19.5, "#b9647a", "#ffc09a"],
  [21, "#3a3f73", "#b9c6ff"],
  [24, "#2a3566", "#a9bdf5"],
];

const LIGHT = `uniform sampler2D uWord;uniform vec2 uSize,uDir;uniform vec4 uBox;uniform vec3 uGround,uSun;uniform float uDpr,uRise,uTall,uGrain;out vec4 o;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
// Distance to the letters: below zero inside them.
float D(vec2 p){vec2 q=(p-uBox.xy)/uBox.zw,k=clamp(q,0.,1.);return texture(uWord,vec2(k.x,1.-k.y)).r+length((q-k)*uBox.zw);}
void main(){vec2 p=gl_FragCoord.xy/uDpr;float d=D(p),top=smoothstep(.7,-.7,d);
  float run=uTall/max(.06,uRise),j=h(gl_FragCoord.xy)-.5;
  // From the ground, look back at the sun. The nearest miss decides how soft the edge of the shadow is.
  float open=1.,s=1.2+max(0.,j);for(int i=0;i<72;i++){if(s>run)break;float m=D(p+uDir*s);open=min(open,.5+.5*m/(.45+s*.085));if(open<=0.)break;s+=clamp(m*.85,1.1,26.);}
  open=clamp(open,0.,1.);open=open*open*(3.-2.*open);
  float near=exp(-max(0.,d)/(uTall*.32)),day=clamp(uRise*2.4,0.,1.);
  vec3 shade=uGround*mix(vec3(.26,.27,.42),vec3(.46,.47,.60),day);
  vec3 floor_=mix(shade,uGround*uSun*1.02,open)*(1.-.24*near*(1.-open*.35));
  // The tops are the same paper as the ground. Only a hair of light on the edge that faces the sun.
  vec2 e=vec2(1.2,0.);vec2 g=vec2(D(p+e.xy)-D(p-e.xy),D(p+e.yx)-D(p-e.yx));float rim=dot(normalize(g+1e-5),uDir)*smoothstep(-2.6,-.4,d);
  vec3 lid=uGround*uSun*(1.03+.12*rim);
  vec3 c=mix(floor_,lid,top);
  c*=1.+(h(p*1.7)+h(p*.9+4.)-1.)*uGrain;
  o=vec4(pow(max(c,0.),vec3(.4545)),1.);}`;

const linear = (hex: string) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);

/** The colours at an hour, mixed from the two nearest rows of the table. */
const sky = (hour: number) => {
  const i = Math.max(1, DAY.findIndex(([h]) => h >= hour)), [a, b] = [DAY[i - 1], DAY[i]], k = (hour - a[0]) / (b[0] - a[0]);
  const mix = (n: 1 | 2) => linear(a[n]).map((v, j) => v + (linear(b[n])[j] - v) * k);
  return { ground: mix(1), sun: mix(2) };
};

/** How far each pixel inside the shape is from its edge, in pixels. `ink` is 0 to 255, one byte a pixel. */
function depthOf(ink: Uint8ClampedArray, w: number, h: number) {
  const far = 1e9, d = new Float32Array(w * h), n = Math.max(w, h), f = new Float32Array(n), v = new Int32Array(n), z = new Float32Array(n + 1);
  for (let i = 0; i < d.length; i++) d[i] = ink[i] > 127 ? far : 0;
  const line = (start: number, step: number, len: number) => {
    for (let i = 0; i < len; i++) f[i] = d[start + i * step];
    let k = 0;
    v[0] = 0;
    z[0] = -far;
    z[1] = far;
    for (let q = 1; q < len; q++) {
      let s = 0;
      do s = (f[q] + q * q - f[v[k]] - v[k] * v[k]) / (2 * q - 2 * v[k]);
      while (s <= z[k] && --k > -1);
      v[++k] = q;
      z[k] = s;
      z[k + 1] = far;
    }
    for (let q = 0, j = 0; q < len; q++) {
      while (z[j + 1] < q) j++;
      d[start + q * step] = (q - v[j]) ** 2 + f[v[j]];
    }
  };
  for (let x = 0; x < w; x++) line(x, w, h);
  for (let y = 0; y < h; y++) line(y * w, 1, w);
  // The soft edge of the drawn letters gives the part of a pixel that is left, so slopes come out smooth.
  for (let i = 0; i < d.length; i++) d[i] = Math.max(0, Math.sqrt(Math.min(d[i], 1e6)) - 1 + ink[i] / 255);
  return d;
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

function sundial(host: HTMLElement, canvas: HTMLCanvasElement, words: HTMLElement, now: () => { hour: number; tall: number; grain: number }) {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false });
  if (!gl) return () => {};
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  const light = program(gl, LIGHT), tex = gl.createTexture();
  let W = 0, H = 0, box = [0, 0, 1, 1], hour = -1, gone = false;

  // The heading that is really on the page is drawn into a picture, line by line, exactly where it stands.
  const read = () => {
    const pad = 60, r = words.getBoundingClientRect(), b = host.getBoundingClientRect(), k = host.clientWidth / b.width, css = getComputedStyle(words);
    const w = Math.ceil(r.width * k + pad * 2), h = Math.ceil(r.height * k + pad * 2), c = document.createElement("canvas"), s = Math.min(1, 1500 / w);
    c.width = Math.ceil(w * s);
    c.height = Math.ceil(h * s);
    const g = c.getContext("2d", { willReadFrequently: true })!;
    g.scale(s, s);
    g.font = `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;
    if ("letterSpacing" in g) g.letterSpacing = css.letterSpacing;
    g.textBaseline = "alphabetic";
    const m = g.measureText("Hg"), up = m.fontBoundingBoxAscent, tall = up + m.fontBoundingBoxDescent, range = document.createRange();
    const walk = document.createTreeWalker(words, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      for (const part of n.textContent!.matchAll(/\S+/g)) {
        range.setStart(n, part.index);
        range.setEnd(n, part.index + part[0].length);
        const t = range.getBoundingClientRect();
        g.fillText(part[0], (t.left - r.left) * k + pad, (t.top - r.top) * k + pad + ((t.height * k) - tall) / 2 + up);
      }
    }
    const raw = g.getImageData(0, 0, c.width, c.height).data, ink = new Uint8ClampedArray(c.width * c.height), not = new Uint8ClampedArray(ink.length);
    for (let i = 0; i < ink.length; i++) not[i] = 255 - (ink[i] = raw[i * 4 + 3]);
    const inside = depthOf(ink, c.width, c.height), out = depthOf(not, c.width, c.height);
    for (let i = 0; i < out.length; i++) out[i] = (out[i] - inside[i]) / s;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, c.width, c.height, 0, gl.RED, gl.FLOAT, out);
    for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, f, gl.LINEAR);
    for (const f of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, f, gl.CLAMP_TO_EDGE);
    box = [(r.left - b.left) * k - pad, (b.bottom - r.bottom) * k - pad, w, h];
  };

  const run = runner(host, (dt) => {
    if (gone || gl.isContextLost()) return;
    const w = host.clientWidth, h = host.clientHeight, dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (w !== W || h !== H) {
      [W, H] = [w, h];
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      read();
    }
    const want = now();
    if (hour < 0) hour = want.hour;
    // Go round the clock the short way.
    const gap = ((want.hour - hour + 36) % 24) - 12;
    hour = still.matches || Math.abs(gap) < 0.004 ? want.hour : (hour + gap * (1 - Math.exp(-dt * 5)) + 24) % 24;
    // By day the sun goes from east to west. By night the moon does the same.
    const night = hour < 6 || hour >= 20, t = night ? ((hour + 4) % 24) / 10 : (hour - 6) / 14, a = Math.PI * (0.06 + 0.88 * t);
    const { ground, sun } = sky(hour), size = parseFloat(getComputedStyle(words).fontSize);
    light.use();
    light.image("uWord", 0, tex);
    light.set("uSize", W, H);
    light.set("uDpr", dpr);
    light.set("uBox", box[0], box[1], box[2], box[3]);
    // The sun stands above the page, so shadows fall towards the reader.
    light.set("uDir", Math.cos(a), Math.max(0.24, Math.sin(a)));
    light.set("uRise", 0.10 + 0.62 * Math.sin(Math.PI * Math.max(0.03, Math.min(0.97, t))) ** 1.25);
    light.set("uTall", size * 0.15 * want.tall);
    light.set("uGrain", 0.045 * want.grain);
    light.set("uGround", ...ground);
    light.set("uSun", ...sun);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    canvas.style.opacity = "1";
    host.toggleAttribute("data-drawn", true);
    host.toggleAttribute("data-night", hour < 6 || hour > 18.9);
    return hour !== want.hour;
  });
  canvas.addEventListener("redraw", run.poke);
  document.fonts.ready.then(() => {
    if (gone || !W) return;
    read();
    run.poke();
  });
  return () => {
    gone = true;
    run.stop();
    canvas.removeEventListener("redraw", run.poke);
  };
}

/**
 * A heading the same colour as the page. Only its shadow can be seen, thrown by a sun that stands where it does at
 * the hour you choose. Move across it to turn the day, or leave it alone and it tells the visitor's own time.
 */
export function ShadowType({
  children = "Slow down, look up",
  hour,
  follow = true,
  height = 1,
  grain = 1,
  onHour,
  className,
}: {
  /** The heading. Several lines are fine. */
  children?: string;
  /** From 0 to 24. Leave it out to use the visitor's clock. */
  hour?: number;
  /** Turn the day with the pointer. */
  follow?: boolean;
  /** How far the letters stand off the page. */
  height?: number;
  /** How much paper grain shows. */
  grain?: number;
  onHour?: (hour: number) => void;
  className?: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const words = useRef<HTMLHeadingElement>(null);
  const [clock, setClock] = useState<number>();
  const [swept, setSwept] = useState<number>();
  const at = swept ?? hour ?? clock ?? 9;
  const live = useRef({ hour: at, tall: height, grain });

  useEffect(() => {
    live.current = { hour: at, tall: height, grain };
    canvas.current?.dispatchEvent(new Event("redraw"));
  });
  useEffect(() => {
    const read = () => setClock(new Date().getHours() + new Date().getMinutes() / 60);
    const first = setTimeout(read), later = setInterval(read, 60000);
    return () => {
      clearTimeout(first);
      clearInterval(later);
    };
  }, []);
  useEffect(() => {
    const el = host.current, c = canvas.current, w = words.current;
    if (el && c && w) return keep(c, () => sundial(el, c, w, () => live.current));
  }, [children]);

  const sweep = (e: React.PointerEvent) => {
    if (!follow || (e.pointerType === "touch" && e.type === "pointerleave")) return;
    const b = e.currentTarget.getBoundingClientRect(), next = 5 + 16 * Math.max(0, Math.min(1, (e.clientX - b.left) / b.width));
    setSwept(next);
    onHour?.(next);
  };

  return (
    <div
      ref={host}
      onPointerMove={sweep}
      onPointerLeave={() => follow && setSwept(undefined)}
      className={cn("group/sun @container relative isolate grid w-full place-items-center overflow-hidden bg-[#ecdfcb] px-[6cqw] py-20 text-[#2b2118] data-night:text-[#dfe6ff]", className)}
      style={{ touchAction: "pan-y" }}
    >
      <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 -z-10 size-full opacity-0 transition-opacity duration-500" />
      <h2 ref={words} className="text-balance text-center text-[13cqw] font-extrabold leading-[1.02] tracking-[-0.02em] group-data-drawn/sun:text-transparent">{children}</h2>
      <p aria-hidden className="absolute bottom-6 left-1/2 -translate-x-1/2 text-sm tabular-nums transition-colors duration-500">
        {String(Math.floor(at)).padStart(2, "0")}:{String(Math.floor((at % 1) * 60)).padStart(2, "0")}
      </p>
    </div>
  );
}
