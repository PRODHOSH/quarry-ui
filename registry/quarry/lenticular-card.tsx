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

// A ribbed sheet of plastic over a picture cut into strips. Each rib shows one strip, and which one depends on where you stand.
const RIBS = `uniform sampler2D uA,uB;uniform vec2 uSize;uniform float uRibs,uView,uRock;uniform vec4 uFit;out vec4 o;
vec3 seen(sampler2D s,vec2 u,float k){vec2 v=(u-.5)*(k>.5?uFit.zw:uFit.xy)+.5;return texture(s,vec2(v.x,1.-v.y)).rgb;}
void main(){vec2 u=gl_FragCoord.xy/uSize;float x=u.x*uRibs,i=floor(x),f=fract(x)-.5,w=fwidth(x);
  float flat_=smoothstep(.25,.7,w);vec2 q=vec2(mix((i+.5+f*.72)/uRibs,u.x,flat_),u.y);
  // Each colour bends by its own amount, so the join between the two pictures has a rainbow edge.
  vec3 k;for(int c=0;c<3;c++){float s=uView+(u.x-.5)*.34+(u.y-.5)*.05+f*.20*(1.-flat_)+(float(c)-1.)*.022;k[c]=smoothstep(-.10,.10,s);}
  float d=(uView)*.012;vec3 a=seen(uA,q+vec2(d,0.),0.),b=seen(uB,q-vec2(d,0.),1.);
  vec3 ghost=mix(a,b,mix(vec3(.045),vec3(.955),k)),c=ghost*ghost;
  // Light runs along the ribs in thin upright lines, and gathers where they face the lamp.
  float n=f*1.5*(1.-flat_),lamp=uRock*.9+(u.x-.5)*.9+(u.y-.62)*.35,line=exp(-pow((n-lamp*.8)*3.2,2.))*exp(-lamp*lamp*2.2);
  c*=1.-.13*(1.-flat_)*smoothstep(.30,.5,abs(f));c*=1.12;c+=line*vec3(.20,.21,.23)*(1.-.5*flat_)*(.35+.65*smoothstep(.0,.35,1.-abs(u.y-.62-uRock*.12)*1.3));
  vec2 e=min(u,1.-u)*uSize;float r=min(e.x,e.y);c+=.16*smoothstep(3.5,.0,r);
  o=vec4(sqrt(c),1.);}`;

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

function plastic(host: HTMLElement, card: HTMLElement, canvas: HTMLCanvasElement, images: HTMLImageElement[], ribs: () => number) {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false });
  if (!gl) return () => {};
  const still = window.matchMedia("(prefers-reduced-motion: reduce)"), draw = program(gl, RIBS), tex = images.map(() => gl.createTexture());
  let gone = false, ready = false, time = 0, W = 0, H = 0;
  const now = { x: 0, y: 0, vx: 0, vy: 0 }, aim = { x: 0, y: 0, on: false };
  Promise.all(images.map((i) => i.decode())).then(() => {
    if (gone) return;
    images.forEach((img, i) => {
      gl.bindTexture(gl.TEXTURE_2D, tex[i]);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      for (const t of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, t, gl.CLAMP_TO_EDGE);
    });
    ready = true;
    run.poke();
  }, () => {});
  // Fills the card with the picture without stretching it.
  const fit = (i: HTMLImageElement) => {
    const k = (W / H) / (i.naturalWidth / i.naturalHeight);
    return k > 1 ? [1, 1 / k] : [k, 1];
  };
  const run = runner(host, (dt) => {
    if (gone || !ready || gl.isContextLost()) return;
    const w = card.clientWidth, h = card.clientHeight, dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (w !== W || h !== H) {
      [W, H] = [w, h];
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
    }
    time += dt;
    // Left alone, it rocks as if someone were turning it over in their hand.
    const calm = still.matches, sway = Math.sin(time * 0.85), tx = aim.on ? aim.x : calm ? -1 : Math.sign(sway) * Math.abs(sway) ** 0.7 * 0.9, ty = aim.on ? aim.y : calm ? 0 : Math.sin(time * 0.6) * 0.25;
    if (calm) Object.assign(now, { x: tx, y: ty });
    else {
      const drag = Math.exp(-dt * 13);
      now.vx = (now.vx + (tx - now.x) * 95 * dt) * drag;
      now.vy = (now.vy + (ty - now.y) * 95 * dt) * drag;
      now.x += now.vx * dt;
      now.y += now.vy * dt;
    }
    card.style.transform = calm ? "" : `rotateY(${now.x * 21}deg) rotateX(${-now.y * 12}deg)`;
    card.style.setProperty("--x", String(now.x));
    card.style.setProperty("--y", String(now.y));
    draw.use();
    draw.image("uA", 0, tex[0]);
    draw.image("uB", 1, tex[1]);
    draw.set("uSize", canvas.width, canvas.height);
    draw.set("uRibs", Math.round(ribs() * Math.min(1, W / 260)));
    draw.set("uView", now.x * 0.62);
    draw.set("uRock", now.x);
    draw.set("uFit", ...fit(images[0]), ...fit(images[1]));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    canvas.style.opacity = "1";
    return !calm;
  });
  const move = (e: PointerEvent) => {
    const b = host.getBoundingClientRect();
    Object.assign(aim, { x: Math.max(-1, Math.min(1, ((e.clientX - b.left) / b.width - 0.5) * 2.3)), y: Math.max(-1, Math.min(1, (0.5 - (e.clientY - b.top) / b.height) * 2)), on: true });
    run.poke();
  };
  const leave = () => {
    aim.on = false;
    // Carry on rocking from the side it was left on.
    time = Math.asin(Math.max(-1, Math.min(1, now.x))) / 0.85;
    run.poke();
  };
  const key = (e: KeyboardEvent) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    Object.assign(aim, { x: e.key === "ArrowLeft" ? -0.9 : 0.9, y: 0, on: true });
    run.poke();
  };
  host.addEventListener("pointermove", move);
  host.addEventListener("pointerleave", leave);
  host.addEventListener("keydown", key);
  host.addEventListener("blur", leave);
  canvas.addEventListener("redraw", run.poke);
  return () => {
    gone = true;
    run.stop();
    host.removeEventListener("pointermove", move);
    host.removeEventListener("pointerleave", leave);
    host.removeEventListener("keydown", key);
    host.removeEventListener("blur", leave);
    canvas.removeEventListener("redraw", run.poke);
  };
}

/**
 * Two pictures under one sheet of ribbed plastic, like the postcards that change as you tilt them. The switch runs
 * across the card rib by rib with a thin rainbow edge.
 */
export function LenticularCard({
  from,
  to,
  alt,
  ribs = 120,
  className,
}: {
  /** The picture seen from the left. */
  from: string;
  /** The picture seen from the right. Keep the subject in the same place in both. */
  to: string;
  alt: string;
  /** How many ribs run across the card. */
  ribs?: number;
  /** Set the width and shape of the card here. */
  className?: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const count = useRef(ribs);

  useEffect(() => {
    count.current = ribs;
    canvas.current?.dispatchEvent(new Event("redraw"));
  }, [ribs]);
  useEffect(() => {
    const el = host.current, k = card.current, c = canvas.current;
    if (el && k && c) return keep(c, () => plastic(el, k, c, Array.from(k.querySelectorAll("img")), () => count.current));
  }, [from, to]);

  return (
    <div ref={host} role="img" aria-label={alt} tabIndex={0} className={cn("group/lens aspect-[3/4] w-72 touch-pan-y select-none rounded-[14px] outline-offset-8 outline-current [perspective:1100px] focus-visible:outline-2", className)}>
      <div
        ref={card}
        className="relative size-full rounded-[14px] will-change-transform [transform-style:preserve-3d]"
        style={{ boxShadow: "calc(var(--x,0)*-26px) calc(26px + var(--y,0)*14px) 44px -14px rgb(20 12 4/.45), calc(var(--x,0)*-6px) 7px 12px -5px rgb(20 12 4/.35)" }}
      >
        <div className="absolute inset-0 overflow-hidden rounded-[14px] bg-neutral-300">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={from} alt="" crossOrigin="anonymous" draggable={false} className="absolute inset-0 size-full object-cover" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={to} alt="" crossOrigin="anonymous" draggable={false} className="absolute inset-0 size-full object-cover opacity-0 transition-opacity duration-300 group-hover/lens:opacity-100" />
          <canvas ref={canvas} aria-hidden className="absolute inset-0 size-full opacity-0" />
        </div>
      </div>
    </div>
  );
}
