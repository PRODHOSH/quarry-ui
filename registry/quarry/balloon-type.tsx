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

const PLACE = `#version 300 es
uniform vec2 uSize,uAt,uHalf;uniform float uTurn,uGrow;out vec2 q;void main(){q=vec2(float(gl_VertexID&1),float(gl_VertexID>>1))*2.-1.;vec2 p=q*uHalf*uGrow;float c=cos(uTurn),s=sin(uTurn);p=mat2(c,s,-s,c)*p+uAt;gl_Position=vec4(p/uSize*2.-1.,0.,1.);}`;

// uAir holds how full the balloon is at each point. Its square root is a skin under pressure.
const FOIL = `in vec2 q;uniform sampler2D uAir;uniform vec3 uTint;uniform vec2 uHalf,uTilt,uPress;uniform float uTurn,uKind,uDent,uTime;out vec4 o;
float h(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
vec2 at(vec2 p){return vec2(p.x,-p.y)*.5+.5;}
// Read smoothly in all directions, so the shine has no steps in it.
float air(vec2 p){vec2 s=vec2(textureSize(uAir,0)),u=at(p)*s-.5,i=floor(u),f=u-i,g=1.-f,a=(g*g*g+4.-6.*f*f+3.*f*f*f)/6.,b=1.-a,l=(i-.5+(4.-6.*f*f+3.*f*f*f)/6./a)/s,r=(i+1.5+f*f*f/6./b)/s;
  return a.y*(a.x*texture(uAir,l).r+b.x*texture(uAir,vec2(r.x,l.y)).r)+b.y*(a.x*texture(uAir,vec2(l.x,r.y)).r+b.x*texture(uAir,r).r);}
float skin(vec2 p){float a=air(p),z=sqrt(max(0.,a));vec2 k=(p*uHalf-uPress);
  // Foil gathers into little folds along the seam.
  float fold=(n(p*uHalf*.13)-.5)*.10+(n(p*uHalf*.05+3.)-.5)*.16;z+=fold*exp(-a*7.)*step(.001,a)*(1.-uKind);
  return z-uDent*exp(-dot(k,k)/(uHalf.y*uHalf.y*.07))*z;}
// A photo studio: a big window above, a strip on each side, a warm floor.
vec3 room(vec3 r){float up=r.y*.5+.5;vec3 c=mix(vec3(.10,.085,.10),vec3(.62,.66,.74),smoothstep(.15,.95,up));
  c+=vec3(1.9)*smoothstep(.16,.05,abs(r.y-.62))*smoothstep(.62,.40,abs(r.x+.08));
  c+=vec3(1.25,1.2,1.1)*smoothstep(.09,.02,abs(r.x-.80))*smoothstep(.55,.3,abs(r.y));c+=vec3(.7,.85,1.2)*smoothstep(.10,.02,abs(r.x+.86))*smoothstep(.6,.3,abs(r.y+.1));
  c+=vec3(.9,.45,.25)*smoothstep(-.35,-.95,r.y)*.6;return c;}
void main(){float a=air(q),m=texture(uAir,at(q)).g,edge=max(fwidth(m),.02);float cover=smoothstep(.5-edge,.5+edge,m);if(cover<.003)discard;
  vec2 e=2.6/uHalf;float R=uHalf.y;
  vec2 g=vec2(skin(q+vec2(e.x,0.))-skin(q-vec2(e.x,0.)),skin(q+vec2(0.,e.y))-skin(q-vec2(0.,e.y)))*R*.72/5.2;
  float c=cos(uTurn),s=sin(uTurn);g=mat2(c,s,-s,c)*g;vec3 N=normalize(vec3(-g,1.));
  N=normalize(N+vec3(uTilt,0.)*.9);vec3 V=vec3(0.,0.,1.),r=reflect(-V,N);
  float rim=pow(1.-max(0.,N.z),3.);vec3 lit=room(r);
  vec3 foil=uTint*lit*1.35+lit*rim*.5+uTint*.05;
  vec3 L=normalize(vec3(-.4,.75,.6));float w=max(0.,dot(N,L)*.6+.4);
  vec3 gum=uTint*(.34+.85*w)+uTint*uTint*rim*.9+vec3(1.)*pow(max(0.,dot(r,L)),46.)*.9+lit*.05;
  vec3 k=mix(foil,gum,uKind);k*=mix(.55,1.,smoothstep(0.,.13,a));
  k=k/(1.+k*.18);o=vec4(pow(max(k,0.),vec3(.4545)),1.)*cover;}`;

const linear = (hex: string) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);

/** Blows up a flat shape: every point rises until the skin pulls as hard as the air pushes. */
function inflate(ink: Uint8ClampedArray, w: number, h: number) {
  const u = new Float32Array(w * h), k = 1.92;
  let top = 1e-6;
  for (let pass = 0; pass < 130; pass++)
    for (let y = 1; y < h - 1; y++)
      for (let x = 1, i = y * w + 1; x < w - 1; x++, i++) {
        if (ink[i] < 20) continue;
        const next = (u[i - 1] + u[i + 1] + u[i - w] + u[i + w] + 1) * 0.25;
        u[i] += (next - u[i]) * k;
      }
  for (const v of u) top = Math.max(top, v);
  // Air in the first number, the outline in the second.
  const out = new Float32Array(u.length * 2);
  for (let i = 0; i < u.length; i++) {
    out[i * 2] = Math.max(0, u[i] / top);
    out[i * 2 + 1] = ink[i] / 255;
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

type Letter = { tex: WebGLTexture | null; hw: number; hh: number; hx: number; hy: number; x: number; y: number; vx: number; vy: number; a: number; va: number; tx: number; ty: number; full: number; popped: number; tint: number; px: number; py: number; dent: number; seed: number };

function party(host: HTMLElement, canvas: HTMLCanvasElement, words: HTMLElement, look: () => { colors: string[]; kind: number }) {
  const gl = canvas.getContext("webgl2", { antialias: false, premultipliedAlpha: true });
  if (!gl) return () => {};
  const still = window.matchMedia("(prefers-reduced-motion: reduce)"), foil = program(gl, FOIL, PLACE);
  let W = 0, H = 0, all: Letter[] = [], time = 0, gone = false, held: Letter | null = null;
  const aim = { x: -999, y: -999, vx: 0, vy: 0 };

  // Each letter of the real heading becomes a balloon of its own, in its own place.
  const blow = () => {
    for (const l of all) gl.deleteTexture(l.tex);
    const old = all, b = host.getBoundingClientRect(), k = host.clientWidth / b.width, css = getComputedStyle(words), size = parseFloat(css.fontSize), range = document.createRange();
    all = [];
    const walk = document.createTreeWalker(words, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      let i = 0;
      for (const ch of Array.from(n.textContent!)) {
        range.setStart(n, i);
        range.setEnd(n, (i += ch.length));
        if (!ch.trim()) continue;
        const r = range.getBoundingClientRect(), s = Math.min(1, 190 / size), pad = 4, c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true })!;
        const font = `${css.fontWeight} ${size * s}px ${css.fontFamily}`;
        g.font = font;
        const m = g.measureText(ch), f = g.measureText("Hg"), w = (c.width = Math.ceil(m.actualBoundingBoxLeft + m.actualBoundingBoxRight) + pad * 2), h = (c.height = Math.ceil(m.actualBoundingBoxAscent + m.actualBoundingBoxDescent) + pad * 2);
        g.font = font;
        g.lineJoin = "round";
        g.lineWidth = size * s * 0.02;
        g.fillText(ch, pad + m.actualBoundingBoxLeft, pad + m.actualBoundingBoxAscent);
        g.strokeText(ch, pad + m.actualBoundingBoxLeft, pad + m.actualBoundingBoxAscent);
        const raw = g.getImageData(0, 0, w, h).data, ink = new Uint8ClampedArray(w * h);
        for (let j = 0; j < ink.length; j++) ink[j] = raw[j * 4 + 3];
        const tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, w, h, 0, gl.RG, gl.FLOAT, inflate(ink, w, h));
        for (const t of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, t, gl.LINEAR);
        for (const t of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, t, gl.CLAMP_TO_EDGE);
        // The line box and the letter share a baseline.
        const base = r.top + (r.height - (f.fontBoundingBoxAscent + f.fontBoundingBoxDescent) / s / k) / 2 + f.fontBoundingBoxAscent / s / k;
        const cx = (r.left - b.left) * k + (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2 / s, cy = (b.bottom - base) * k + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2 / s;
        const was = old[all.length], id = all.length;
        all.push({ tex, hw: w / 2 / s, hh: h / 2 / s, hx: cx, hy: cy, x: was ? was.x : cx, y: was ? was.y : cy, vx: 0, vy: 0, a: 0, va: 0, tx: 0, ty: 0, full: was || still.matches ? 1 : -id * 0.09, popped: 0, tint: id, px: 0, py: 0, dent: 0, seed: id * 1.7 });
      }
    }
  };

  const run = runner(host, (dt) => {
    if (gone || gl.isContextLost()) return;
    const w = host.clientWidth, h = host.clientHeight, dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (w !== W || h !== H) {
      [W, H] = [w, h];
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      blow();
      for (const l of all) Object.assign(l, { x: l.hx, y: l.hy });
    }
    time += dt;
    const { colors, kind } = look(), calm = still.matches;
    for (const l of all) {
      if (calm) continue;
      // A gentle pull home, a little lift, a knock from the pointer.
      const dx = l.x - aim.x, dy = l.y - aim.y, far = Math.hypot(dx, dy), reach = l.hh * 1.15, hit = Math.max(0, 1 - far / reach);
      l.vx += ((l.hx - l.x) * 26 + (dx / (far || 1)) * hit * 900 + aim.vx * hit * 9) * dt;
      l.vy += ((l.hy + Math.sin(time * 1.1 + l.seed) * l.hh * 0.05 - l.y) * 26 + (dy / (far || 1)) * hit * 900 + aim.vy * hit * 9) * dt;
      l.va += (-l.a * 22 + Math.sin(time * 0.8 + l.seed * 2) * 0.5 - (l.vx * 0.012) + hit * (dy * aim.vx - dx * aim.vy) * 0.00006) * dt;
      l.dent += ((held === l ? 0.62 : 0) - l.dent) * (1 - Math.exp(-dt * (held === l ? 16 : 7)));
      if (l.popped) {
        l.popped += dt;
        if (l.popped > 1.1) Object.assign(l, { popped: 0, full: 0 });
      } else l.full = Math.min(1, l.full + dt / 0.9);
    }
    // Balloons do not pass through each other.
    if (!calm)
      for (let i = 0; i < all.length; i++)
        for (let j = i + 1; j < all.length; j++) {
          const a = all[i], b = all[j], rest = Math.hypot(a.hx - b.hx, a.hy - b.hy), dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, near = Math.min(rest, (a.hw + b.hw) * 0.96);
          if (d >= near || a.popped || b.popped) continue;
          const f = (near - d) * 34 * dt;
          a.vx -= (dx / d) * f;
          a.vy -= (dy / d) * f;
          b.vx += (dx / d) * f;
          b.vy += (dy / d) * f;
        }
    aim.vx *= Math.exp(-dt * 12);
    aim.vy *= Math.exp(-dt * 12);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    foil.use();
    foil.set("uSize", W, H);
    foil.set("uTime", time);
    foil.set("uKind", kind);
    for (const l of all) {
      const drag = Math.exp(-dt * 3.4);
      l.x += l.vx * dt;
      l.y += l.vy * dt;
      l.a += l.va * dt;
      l.vx *= drag;
      l.vy *= drag;
      l.va *= drag;
      l.tx += (Math.max(-0.5, Math.min(0.5, l.vx * 0.0022)) + Math.sin(time * 0.7 + l.seed) * 0.06 - l.tx) * 0.12;
      l.ty += (Math.max(-0.5, Math.min(0.5, l.vy * 0.0022)) + Math.cos(time * 0.9 + l.seed) * 0.06 - l.ty) * 0.12;
      if (l.popped || l.full <= 0) continue;
      // Air rushes in, overshoots a touch and settles.
      const t = l.full, grow = t >= 1 ? 1 : 1 - Math.exp(-6 * t) * Math.cos(9 * t);
      foil.image("uAir", 0, l.tex);
      foil.set("uAt", l.x, l.y);
      foil.set("uHalf", l.hw, l.hh);
      foil.set("uTurn", l.a);
      foil.set("uGrow", Math.max(0.01, grow));
      foil.set("uTilt", l.tx, l.ty);
      foil.set("uPress", l.px, l.py);
      foil.set("uDent", l.dent);
      foil.set("uTint", ...linear(colors[l.tint % colors.length]));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    host.toggleAttribute("data-drawn", true);
    return !calm;
  });

  const spot = (e: PointerEvent) => {
    const b = host.getBoundingClientRect(), k = host.clientWidth / b.width;
    return [(e.clientX - b.left) * k, (b.bottom - e.clientY) * k];
  };
  const under = (x: number, y: number) => all.filter((l) => !l.popped && Math.abs(x - l.x) < l.hw && Math.abs(y - l.y) < l.hh).pop() ?? null;
  const move = (e: PointerEvent) => {
    const [x, y] = spot(e);
    if (aim.x > -900) Object.assign(aim, { vx: aim.vx + (x - aim.x) * 6, vy: aim.vy + (y - aim.y) * 6 });
    Object.assign(aim, { x, y });
  };
  const press = (e: PointerEvent) => {
    const [x, y] = spot(e);
    held = under(x, y);
    if (held) Object.assign(held, { px: x - held.x, py: y - held.y });
  };
  const lift = () => void (held = null);
  const leave = () => Object.assign(aim, { x: -999, y: -999, vx: 0, vy: 0 });
  const pop = (e: MouseEvent) => {
    const [x, y] = spot(e as PointerEvent), l = under(x, y);
    if (!l || still.matches) return;
    l.popped = 0.001;
    // The rest feel the bang.
    for (const o of all) {
      const d = Math.hypot(o.x - l.x, o.y - l.y) || 1;
      if (o !== l) Object.assign(o, { vx: o.vx + ((o.x - l.x) / d) * 40000 / (d + 60), vy: o.vy + ((o.y - l.y) / d) * 26000 / (d + 60) });
    }
  };
  host.addEventListener("pointermove", move);
  host.addEventListener("pointerdown", press);
  host.addEventListener("pointerleave", leave);
  host.addEventListener("dblclick", pop);
  window.addEventListener("pointerup", lift);
  canvas.addEventListener("redraw", run.poke);
  document.fonts.ready.then(() => {
    if (gone || !W) return;
    W = 0;
    run.poke();
  });
  return () => {
    gone = true;
    run.stop();
    host.removeEventListener("pointermove", move);
    host.removeEventListener("pointerdown", press);
    host.removeEventListener("pointerleave", leave);
    host.removeEventListener("dblclick", pop);
    window.removeEventListener("pointerup", lift);
    canvas.removeEventListener("redraw", run.poke);
  };
}

/**
 * A heading blown up into balloons. They fill one after another, bob, bump into each other and swing away from the
 * pointer. Press one and it dents. Double click and it pops, then fills again. Any words, in your own font.
 */
export function BalloonType({
  children = "Party",
  colors = ["#ff3d2e", "#ffb400", "#1f6bff", "#ff7ab8", "#12a150"],
  material = "foil",
  as: Tag = "h2",
  className,
  textClassName,
}: {
  children?: string;
  /** One for each letter, starting again when they run out. */
  colors?: string[];
  material?: "foil" | "latex";
  as?: "h1" | "h2" | "h3" | "p";
  className?: string;
  /** Size, weight and font of the words. */
  textClassName?: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const words = useRef<HTMLHeadingElement>(null);
  const live = useRef({ colors, kind: 0 });

  useEffect(() => {
    live.current = { colors, kind: material === "latex" ? 1 : 0 };
    canvas.current?.dispatchEvent(new Event("redraw"));
  });
  useEffect(() => {
    const el = host.current, c = canvas.current, w = words.current;
    if (el && c && w) return keep(c, () => party(el, c, w, () => live.current));
  }, [children, textClassName]);

  return (
    <div ref={host} className={cn("group/party @container relative isolate grid w-full select-none place-items-center px-[4cqw] py-[8cqw]", className)} style={{ touchAction: "pan-y" }}>
      <Tag ref={words} className={cn("text-center text-[24cqw] font-extrabold leading-[1.05] tracking-[-0.01em] group-data-drawn/party:text-transparent", textClassName)}>{children}</Tag>
      <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 size-full" />
    </div>
  );
}
