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

const SPOT = `#version 300 es
out vec2 q;void main(){q=vec2(float(gl_VertexID&1),float(gl_VertexID>>1))*2.-1.;gl_Position=vec4(q,0.,1.);}`;
// A ground glass loupe. The middle is flat, the rim bends hard and splits the light.
const GLASS = `in vec2 q;uniform sampler2D uSheet;uniform vec2 uAt,uSheetSize;uniform float uR,uZoom,uSeed,uPx;out vec4 o;
float h(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
void main(){float R=.70,d=length(q)/R,a=1.5*uPx;
  float shade=smoothstep(1.42,.80,length(q-vec2(.05,-.13))/R)*.42;vec4 c=vec4(0.,0.,0.,shade);
  if(d<1.13){vec2 dir=normalize(q+1e-5);float rim=smoothstep(.93,.93+a,d);
    float bend=1.+.10*d*d+.85*pow(d,9.);vec3 k;for(int i=0;i<3;i++){float s=float(i)-1.;vec2 p=q/R*uR/uZoom*(bend+s*.030*d*d*d);vec2 u=(uAt+vec2(p.x,-p.y))/uSheetSize;vec3 t=texture(uSheet,u).rgb;k[i]=t[i];}
    k*=k;k*=1.07;k+=(h(floor(q*uR*1.1)+uSeed)-.5)*.075*sqrt(k+.02);
    k*=1.-.50*pow(d,7.);
    // A window in the top of the glass and its echo at the bottom.
    vec2 w=q/R-vec2(-.34,.52);w=vec2(w.x*.88+w.y*.47,-w.x*.47+w.y*.88);k+=.34*smoothstep(.36,.12,length(w*vec2(1.,2.7)))*smoothstep(1.,.8,d);
    k+=.16*smoothstep(.10,.0,abs(d-.86))*smoothstep(.1,.9,dot(dir,normalize(vec2(.5,-.8))));
    // The barrel: black enamel with a turned brass lip.
    float g=(d-.93)/.20;float up=dot(dir,normalize(vec2(-.45,.85)));vec3 brass=mix(vec3(.22,.12,.03),vec3(1.,.80,.42),pow(.5+.5*up,1.6))*(.75+.5*sin(up*9.+1.)*.3);
    vec3 enamel=vec3(.018)+.30*pow(max(0.,up),9.)*smoothstep(.35,.6,g)*smoothstep(.95,.7,g);
    vec3 ring=mix(brass,enamel,smoothstep(.20,.24,g));k=mix(k,ring,rim);
    float cover=smoothstep(1.13,1.13-a*1.4,d);c=mix(c,vec4(sqrt(max(k,0.)),1.),cover);}
  o=vec4(c.rgb*c.a,c.a);}`;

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

export type Frame = { src: string; alt: string };

/** A line drawn round a frame in wax pencil: a loose loop that runs past its own start. */
function loopAt(x: number, y: number, w: number, h: number, seed: number) {
  const out: [number, number][] = [], r = (n: number) => Math.sin(seed * 12.9 + n * 78.2) * 0.5;
  for (let i = 0; i <= 90; i++) {
    const a = -2.35 + (i / 90) * Math.PI * 2.22, c = Math.cos(a), s = Math.sin(a), p = 0.34, grow = 1.02 + (i / 90) * 0.055 + Math.sin(a * 2 + seed) * 0.014;
    out.push([x + w / 2 + Math.sign(c) * Math.abs(c) ** p * w * 0.5 * grow + r(1) * 5 + Math.sin(i * 0.31 + seed) * 1.6, y + h / 2 + Math.sign(s) * Math.abs(s) ** p * h * 0.52 * grow + r(2) * 5 + Math.cos(i * 0.27 + seed) * 1.6]);
  }
  return out;
}

function table(host: HTMLElement, sheet: HTMLCanvasElement, lens: HTMLCanvasElement, cells: HTMLElement[], images: HTMLImageElement[], now: () => { picked: number[]; zoom: number; wax: string; stock: string }) {
  const gl = lens.getContext("webgl2", { antialias: false, premultipliedAlpha: true }), top = sheet.getContext("2d");
  if (!gl || !top) return () => {};
  const still = window.matchMedia("(prefers-reduced-motion: reduce)"), draw = program(gl, GLASS, SPOT), tex = gl.createTexture(), base = document.createElement("canvas"), wax = document.createElement("canvas");
  let W = 0, H = 0, gone = false, ready = false, dpr = 1, time = 0, R = 120, seen = "";
  const marks = new Map<number, number>(), at = { x: 0, y: 0 }, aim = { x: 0, y: 0, on: false };

  // The whole sheet once: black paper, clear film, sprocket holes, edge print and the pictures.
  const print = () => {
    const g = base.getContext("2d")!, box = host.getBoundingClientRect(), k = W / box.width, seenRow = new Map<number, number[]>();
    base.width = wax.width = sheet.width = Math.round(W * dpr);
    base.height = wax.height = sheet.height = Math.round(H * dpr);
    g.scale(dpr, dpr);
    g.fillStyle = "#0a0a0b";
    g.fillRect(0, 0, W, H);
    const spots = cells.map((c) => {
      const r = c.getBoundingClientRect();
      return [(r.left - box.left) * k, (r.top - box.top) * k, r.width * k, r.height * k];
    });
    spots.forEach(([, y], i) => seenRow.set(Math.round(y), [...(seenRow.get(Math.round(y)) ?? []), i]));
    for (const row of seenRow.values()) {
      const [x, y, w, h] = spots[row[0]], end = spots[row[row.length - 1]], edge = h * 0.2, hole = h * 0.085, x0 = x - w * 0.045, x1 = end[0] + end[2] + w * 0.045;
      g.fillStyle = "#17171a";
      g.fillRect(x0, y - edge, x1 - x0, h + edge * 2);
      for (const yy of [y - edge * 0.62, y + h + edge * 0.62 - hole]) {
        for (let hx = x0 + hole * 0.7; hx < x1 - hole; hx += w / 8) {
          g.fillStyle = "#030304";
          g.beginPath();
          g.roundRect(hx, yy, hole * 1.32, hole, hole * 0.24);
          g.fill();
          g.strokeStyle = "rgb(255 255 255/.10)";
          g.lineWidth = 0.8;
          g.stroke();
        }
      }
      g.fillStyle = "#f4a63c";
      g.font = `600 ${Math.max(6.5, h * 0.05)}px ui-monospace, Menlo, monospace`;
      for (const i of row) {
        const [fx, fy, fw, fh] = spots[i];
        g.fillText(`${i + 1}`, fx + fw * 0.04, fy + fh + edge * 0.93);
        g.fillText(`▸ ${i + 1}A`, fx + fw * 0.56, fy + fh + edge * 0.93);
        if (i === row[0] || row.length < 3 || i === row[2]) g.fillText(now().stock, fx + fw * 0.08, fy - edge * 0.74);
      }
    }
    images.forEach((img, i) => {
      const [x, y, w, h] = spots[i], s = Math.max(w / img.naturalWidth, h / img.naturalHeight), sw = w / s, sh = h / s;
      g.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, x, y, w, h);
      // Light leaks a little round the gate.
      g.strokeStyle = "rgb(0 0 0/.55)";
      g.lineWidth = 1.5;
      g.strokeRect(x + 0.7, y + 0.7, w - 1.4, h - 1.4);
    });
    return spots;
  };
  let spots: number[][] = [];

  const scribble = () => {
    const g = wax.getContext("2d")!;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, wax.width, wax.height);
    g.scale(dpr, dpr);
    g.lineCap = "round";
    for (const [i, t] of marks) {
      const [x, y, w, h] = spots[i], path = loopAt(x, y, w, h, i + 1), n = Math.floor(path.length * Math.min(1, Math.max(0, t))), fat = Math.max(3, w * 0.022);
      g.strokeStyle = now().wax;
      for (let j = 1; j < n; j++) {
        g.globalAlpha = 0.86 + 0.14 * Math.sin(j * 1.7 + i);
        g.lineWidth = fat * (0.84 + 0.22 * Math.sin(j * 0.23 + i * 2));
        g.beginPath();
        g.moveTo(...path[j - 1]);
        g.lineTo(...path[j]);
        g.stroke();
      }
      // Wax skips over the grain of the paper.
      g.globalCompositeOperation = "destination-out";
      g.globalAlpha = 0.75;
      for (let j = 1; j < n; j++)
        for (let s = 0; s < 3; s++) {
          const a = Math.sin(j * 91.7 + s * 37.1 + i) * 0.5, b = Math.sin(j * 47.3 + s * 71.9) * 0.5;
          g.fillRect(path[j][0] + a * fat, path[j][1] + b * fat, 0.9, 0.9);
        }
      g.globalCompositeOperation = "source-over";
      g.globalAlpha = 1;
    }
    top.setTransform(1, 0, 0, 1, 0, 0);
    top.drawImage(base, 0, 0);
    top.drawImage(wax, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    for (const t of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, t, gl.CLAMP_TO_EDGE);
  };

  const run = runner(host, (dt) => {
    if (gone || !ready || gl.isContextLost()) return;
    const w = host.clientWidth, h = host.clientHeight, { picked, zoom } = now();
    let fresh = false;
    if (w !== W || h !== H) {
      if (!W) Object.assign(at, { x: w * 0.3, y: h * 0.42 });
      [W, H] = [w, h];
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      R = Math.max(62, Math.min(136, W * 0.12));
      lens.width = lens.height = Math.round((R / 0.7) * 2 * dpr);
      lens.style.width = lens.style.height = `${(R / 0.7) * 2}px`;
      gl.viewport(0, 0, lens.width, lens.height);
      spots = print();
      fresh = true;
    }
    const key = picked.join();
    if (key !== seen) {
      for (const i of [...marks.keys()]) if (!picked.includes(i)) marks.delete(i);
      for (const i of picked) if (!marks.has(i) && spots[i]) marks.set(i, still.matches || !seen ? 1 : 0);
      seen = key;
      fresh = true;
    }
    for (const [i, t] of marks)
      if (t < 1) {
        marks.set(i, t + dt / 0.55);
        fresh = true;
      }
    if (fresh) scribble();
    time += dt;
    // Left alone, the loupe wanders from frame to frame, stopping to look at each.
    const calm = still.matches, step = time / 2.6, n = Math.floor(step), f = Math.min(1, (step - n) / 0.42), e = f * f * (3 - 2 * f), pick = (j: number) => spots[(j * 5 + 1) % spots.length], a = pick(n), b = pick(n + 1);
    const tx = aim.on || calm ? aim.x || at.x : a[0] + a[2] / 2 + (b[0] + b[2] / 2 - a[0] - a[2] / 2) * e, ty = aim.on || calm ? aim.y || at.y : a[1] + a[3] / 2 + (b[1] + b[3] / 2 - a[1] - a[3] / 2) * e, k = 1 - Math.exp(-dt * (aim.on ? 19 : 5));
    at.x += (tx - at.x) * k;
    at.y += (ty - at.y) * k;
    lens.style.transform = `translate(${at.x - R / 0.7}px, ${at.y - R / 0.7}px)`;
    draw.use();
    draw.image("uSheet", 0, tex);
    draw.set("uAt", at.x, at.y);
    draw.set("uSheetSize", W, H);
    draw.set("uR", R);
    draw.set("uZoom", zoom);
    draw.set("uPx", 0.7 / (R * dpr));
    draw.set("uSeed", Math.floor(at.x * 0.5) + Math.floor(at.y * 0.5) * 3);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    host.toggleAttribute("data-drawn", true);
    return !calm || Math.hypot(tx - at.x, ty - at.y) > 0.3;
  });
  Promise.all([...images.map((i) => i.decode()), document.fonts.ready]).then(() => {
    if (gone) return;
    ready = true;
    run.poke();
  }, () => {});

  const move = (e: PointerEvent) => {
    const b = host.getBoundingClientRect(), k = host.clientWidth / b.width;
    Object.assign(aim, { x: (e.clientX - b.left) * k, y: (e.clientY - b.top) * k, on: true });
    run.poke();
  };
  const leave = () => void (aim.on = false);
  // The loupe also goes where the keyboard goes.
  const focus = (e: FocusEvent) => {
    const i = cells.indexOf(e.target as HTMLElement);
    if (i < 0 || !spots[i] || !(e.target as HTMLElement).matches(":focus-visible")) return;
    Object.assign(aim, { x: spots[i][0] + spots[i][2] / 2, y: spots[i][1] + spots[i][3] / 2, on: true });
    run.poke();
  };
  host.addEventListener("pointermove", move);
  host.addEventListener("pointerleave", leave);
  host.addEventListener("focusin", focus);
  host.addEventListener("focusout", leave);
  sheet.addEventListener("redraw", run.poke);
  return () => {
    gone = true;
    run.stop();
    host.removeEventListener("pointermove", move);
    host.removeEventListener("pointerleave", leave);
    host.removeEventListener("focusin", focus);
    host.removeEventListener("focusout", leave);
    sheet.removeEventListener("redraw", run.poke);
  };
}

/**
 * A photographer's contact sheet with a glass loupe over it. The loupe bends and enlarges whatever is under it, and a
 * click circles the keepers in red wax pencil.
 */
export function ContactSheet({
  frames,
  picks = [],
  onPick,
  zoom = 2.1,
  wax = "#ee3524",
  stock = "QUARRY SAFETY FILM 400",
  className,
}: {
  frames: Frame[];
  /** Frames that start out circled, counted from 0. */
  picks?: number[];
  onPick?: (picks: number[]) => void;
  zoom?: number;
  /** Colour of the pencil. */
  wax?: string;
  /** Printed along the edge of the film. */
  stock?: string;
  className?: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLCanvasElement>(null);
  const lens = useRef<HTMLCanvasElement>(null);
  const [picked, setPicked] = useState(picks);
  const live = useRef({ picked, zoom, wax, stock });
  const key = frames.map((f) => f.src).join(" ");

  useEffect(() => {
    live.current = { picked, zoom, wax, stock };
    sheet.current?.dispatchEvent(new Event("redraw"));
  });
  useEffect(() => {
    const el = host.current, s = sheet.current, l = lens.current;
    if (el && s && l) return keep(l, () => table(el, s, l, Array.from(el.querySelectorAll<HTMLElement>("button")), Array.from(el.querySelectorAll("img")), () => live.current));
  }, [key]);

  const toggle = (i: number) => {
    const next = picked.includes(i) ? picked.filter((p) => p !== i) : [...picked, i];
    setPicked(next);
    onPick?.(next);
  };

  return (
    <div className={cn("@container w-full", className)}>
      <div ref={host} className="group/sheet relative isolate cursor-none touch-pan-y overflow-hidden bg-[#0a0a0b]">
        <canvas ref={sheet} aria-hidden className="absolute inset-0 size-full opacity-0 group-data-drawn/sheet:opacity-100" />
        <ul className="relative grid grid-cols-2 gap-x-[1.8%] gap-y-[clamp(2rem,6cqw,5rem)] px-[4%] py-[clamp(2rem,6cqw,5rem)] @lg:grid-cols-3 @3xl:grid-cols-4">
          {frames.map((f, i) => (
            <li key={f.src}>
              <button type="button" aria-pressed={picked.includes(i)} aria-label={f.alt} onClick={() => toggle(i)} className="block aspect-[3/2] w-full cursor-none outline-offset-4 outline-white focus-visible:outline-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={f.src} alt="" crossOrigin="anonymous" draggable={false} className="block size-full object-cover group-data-drawn/sheet:opacity-0" />
              </button>
            </li>
          ))}
        </ul>
        <canvas ref={lens} aria-hidden className="pointer-events-none absolute left-0 top-0 opacity-0 group-data-drawn/sheet:opacity-100" />
      </div>
    </div>
  );
}
