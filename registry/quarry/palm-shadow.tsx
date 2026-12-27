"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Wall, shade, sunlight. */
const LOOKS = {
  linen: ["#e9dfd0", "#8d8a96", "#ffe9c8"],
  clay: ["#d08a66", "#6e3a3a", "#ffd2a0"],
  sage: ["#b9c2a8", "#5d6f68", "#fff2cf"],
  dusk: ["#8d7fa6", "#2f2a52", "#ffb59a"],
};

type Options = { colors: string[]; speed: number; breeze: number; window: boolean; softness: number };

const FRAG = `
uniform vec2 uR,uM; uniform float uT,uB,uW,uS,uOn; uniform vec3 uC[3]; out vec4 o;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float h1(float n){return fract(sin(n*91.345)*47453.5);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.;a*=.5;}return v;}
// One palm frond: a curved stem with long leaflets on both sides. b is the blur of its shadow.
float frond(vec2 p,vec2 base,float ang,float L,float bend,float seed,float b){
  float sway=uB*(.045*sin(uT*.62+seed*3.)+.022*sin(uT*1.37+seed*7.));
  vec2 m=(uM-.5)*vec2(uR.x/uR.y,1.);float near=uOn*exp(-dot(base+vec2(cos(ang),sin(ang))*L*.6-m,base+vec2(cos(ang),sin(ang))*L*.6-m)*5.);
  ang+=sway+near*.10*sin(uT*2.1+seed);
  vec2 q=p-base;q=vec2(cos(ang)*q.x+sin(ang)*q.y,-sin(ang)*q.x+cos(ang)*q.y)/L;
  q.y+=(bend+sway*1.6)*q.x*q.x;
  if(q.x<-.1||q.x>1.35||abs(q.y)>.62)return 0.;
  float bb=b/L,sh=0.;
  sh=smoothstep(.006*(1.2-q.x)+bb,.006*(1.2-q.x)-bb,abs(q.y))*smoothstep(-.02,.0,q.x)*smoothstep(1.,.97,q.x);
  float sd=q.y<0.?-1.:1.,ay=abs(q.y);
  const float D=.046;
  for(int k=-1;k<=1;k++){
    // Leaflets leave the stem at an angle and droop a little at the tip.
    float u=q.x-ay*(.78+ay*.55),id=floor(u/D)+float(k),c=(id+.5+.22*sd)*D;
    if(c<.07||c>.98)continue;
    float r=h1(id*3.1+seed*17.+sd*5.);
    float len=(.40*pow(sin(3.1416*pow(clamp(c,0.,1.),.62)*.96+.04),.75)+.05)*(.82+.30*r);
    float fl=uB*.010*sin(uT*(1.6+r)+id+seed)*ay*8.;
    float al=ay/len;if(al>1.02)continue;
    float w=.0125*pow(max(0.,sin(3.1416*(.06+.94*min(al,1.)))),.55)*(1.-.35*c);
    float d=abs(u-c+(r-.5)*.025*al+fl)*.76;
    sh=max(sh,smoothstep(w+bb,w-bb,d)*smoothstep(1.02,.94,al));
  }
  return sh*min(1.,.014/(bb+.004)+.25);
}
void main(){
  vec2 p=(gl_FragCoord.xy-.5*uR)/uR.y;float asp=uR.x/uR.y;
  float R=max(.62,asp*.5);
  // Sunlight arrives at a slant, so the window leans across the wall.
  vec2 w=vec2(p.x-(asp>1.?asp*.10:.05)+p.y*.34,p.y+p.x*.10);
  float s=.012*uS,lit=1.;
  if(uW>.5){
    vec2 a=abs(w-vec2(.0,.03))-vec2(.62,.60);float far=.020*uS+.012*max(0.,p.y+.5);
    float pane=smoothstep(far,-far,a.x)*smoothstep(far,-far,a.y);
    vec2 g=vec2(w.x/.415+.5,(w.y-.03)/.415+.5);vec2 bar=abs(fract(g)-.5)*.415;
    // Bars sit at the middle of the frame and at thirds.
    vec2 gx=abs(fract(vec2(w.x/.4133+.5,(w.y-.03)/.60))-.5)*vec2(.4133,.60);
    float k=smoothstep(.013-far*.7,.013+far*.9,gx.x-.0)*smoothstep(.013-far*.7,.013+far*.9,abs(w.y-.03)-.0);
    float edge=smoothstep(.0,.05,abs(abs(w.x)-.62));
    lit=pane*mix(k,1.,1.-edge);
  }
  float f=0.;
  // Far leaves first, wide and soft. Then the near ones, crisp.
  f=max(f,frond(p,vec2(R*.95,.72),3.55,1.05,.16,1.,s*2.4)*.62);
  f=max(f,frond(p,vec2(R*.55,.78),3.95,.92,.20,3.,s*2.6)*.58);
  float g=0.;
  g=max(g,frond(p,vec2(R*1.05,.62),3.36,1.12,.22,4.,s*.62));
  g=max(g,frond(p,vec2(R*1.03,.12),2.72,.86,-.24,5.,s*.55));
  g=max(g,frond(p,vec2(R*.70,.80),4.05,.86,.18,6.,s*.9)*.92);
  g=max(g,frond(p,vec2(R*1.08,-.28),2.52,.80,-.20,7.,s*.60)*.95);
  float sun=lit*(1.-f)*(1.-g*.95);
  // Plaster: broad trowel marks and a fine grain, both lit from the side.
  vec2 e=vec2(.0035,0.);vec2 q=p*3.2;
  float a0=fbm(q+vec2(0.,fbm(q*.8)*.9)),a1=fbm(q-e*3.+vec2(0.,fbm((q-e*3.)*.8)*.9));
  float rel=(a0-a1)*9.+(n(p*230.)-n(p*230.+vec2(-.8,.5)))*.055;
  vec3 wall=uC[0]*(1.+.09*(a0-.5));
  vec3 shade=wall*mix(uC[1],vec3(1.),.10)*1.12;
  // Light bounced off the floor warms the lower wall.
  shade+=wall*uC[2]*.10*smoothstep(.5,-.6,p.y);
  vec3 c=shade*(1.+rel*.22);
  vec3 day=wall*uC[2]*(1.12+rel*1.25);
  c=mix(c,day,sun);
  // The edge of a sunlit patch is a touch warmer.
  c+=uC[2]*wall*vec3(.10,.03,-.03)*sun*(1.-sun)*2.2;
  c*=1.04-.20*length(p*vec2(.62,.9)-vec2(.12,.08));
  c+=(h(gl_FragCoord.xy)-.5)*.010;
  o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.);
}`;

function scene(gl: WebGL2RenderingContext, get: () => Options): Scene {
  const wall = program(gl, FULL, FRAG);
  return {
    draw({ time, w, h, mx, my, on }) {
      const o = get();
      gl.viewport(0, 0, w, h);
      wall({ uR: [w, h], uT: time, uB: o.breeze, uW: o.window ? 1 : 0, uS: o.softness, uM: [mx, my], uOn: on, uC: o.colors.flatMap(rgb) });
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}

/* The stage: sizes the canvas, follows the pointer, rests off screen, and draws fewer pixels on slow devices. */
type Frame = { time: number; dt: number; w: number; h: number; mx: number; my: number; on: number };
type Scene = { draw: (f: Frame) => void; size?: (w: number, h: number) => void };
type Value = number | number[];

const FULL = "void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.-1.,0.,1.);}";

/** "#rrggbb" to linear light, which is what the shaders mix in. */
const rgb = (hex: string) => [1, 3, 5].map((i) => Math.pow(parseInt(hex.slice(i, i + 2), 16) / 255, 2.2));

function program(gl: WebGL2RenderingContext, vert: string, frag: string) {
  const p = gl.createProgram()!;
  const add = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, `#version 300 es\nprecision highp float;precision highp int;precision highp sampler3D;\n${src}`);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
    gl.attachShader(p, s);
  };
  add(gl.VERTEX_SHADER, vert);
  add(gl.FRAGMENT_SHADER, frag);
  gl.linkProgram(p);
  const at: Record<string, WebGLUniformLocation | null> = {};
  return (values: Record<string, Value>) => {
    gl.useProgram(p);
    for (const [name, v] of Object.entries(values)) {
      const l = (at[name] ??= gl.getUniformLocation(p, name));
      if (typeof v === "number") gl.uniform1f(l, v);
      else if (v.length === 2) gl.uniform2fv(l, v);
      else if (v.length === 4) gl.uniform4fv(l, v);
      else gl.uniform3fv(l, v);
    }
  };
}

function runStage(host: HTMLElement, canvas: HTMLCanvasElement, speed: () => number, detail: number, make: (gl: WebGL2RenderingContext, poke: () => void) => Scene) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: true, powerPreference: "high-performance" });
  if (!gl) return { stop: () => {}, poke: () => {} };
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  const f: Frame = { time: 20, dt: 0, w: 0, h: 0, mx: 0.5, my: 0.5, on: 0 };
  const aim = { x: 0.5, y: 0.5, on: 0 };
  let scene: Scene | null = null;
  let raf = 0, last = 0, seen = true, scale = detail, slow = 0;

  const poke = () => {
    if (raf) return;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  };
  const start = () => {
    try {
      scene = make(gl, poke);
    } catch (e) {
      console.warn("Background could not start:", e);
      scene = null;
      canvas.style.display = "none";
    }
  };
  const fit = () => {
    const k = Math.min(window.devicePixelRatio || 1, 2) * scale;
    const w = Math.max(2, Math.round(host.clientWidth * k)), h = Math.max(2, Math.round(host.clientHeight * k));
    if (w === f.w && h === f.h) return;
    canvas.width = f.w = w;
    canvas.height = f.h = h;
    scene?.size?.(w, h);
  };
  function tick(now: number) {
    raf = 0;
    const gap = now - last;
    last = now;
    f.dt = still.matches ? 0 : Math.min(0.05, gap / 1000) * speed();
    f.time += f.dt;
    f.mx += (aim.x - f.mx) * 0.07;
    f.my += (aim.y - f.my) * 0.07;
    f.on += (aim.on - f.on) * 0.05;
    // A run of slow frames lowers the resolution one step. One slow frame does not.
    slow = gap > 24 && gap < 200 ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow > 40 && scale > 0.3) {
      scale *= 0.8;
      slow = 0;
    }
    fit();
    scene?.draw(f);
    if (seen && !still.matches && !document.hidden) raf = requestAnimationFrame(tick);
  }
  const move = (e: PointerEvent) => {
    const b = host.getBoundingClientRect();
    aim.x = (e.clientX - b.left) / b.width;
    aim.y = 1 - (e.clientY - b.top) / b.height;
    aim.on = 1;
  };
  const leave = () => {
    aim.on = 0;
  };
  const lost = (e: Event) => {
    e.preventDefault();
    scene = null;
  };
  const back = () => {
    start();
    f.w = 0;
    poke();
  };
  start();
  const ro = new ResizeObserver(poke);
  const io = new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    if (seen) poke();
  });
  ro.observe(host);
  io.observe(host);
  host.addEventListener("pointermove", move);
  host.addEventListener("pointerleave", leave);
  document.addEventListener("visibilitychange", poke);
  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("webglcontextrestored", back);
  poke();
  return {
    poke,
    stop: () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerleave", leave);
      document.removeEventListener("visibilitychange", poke);
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", back);
    },
  };
}

/**
 * Late sun through a window, throwing palm shadows on a plaster wall. Leaves close to the wall are crisp and the
 * ones by the glass are soft, as real shadows are. It is calm and bright, so text sits on it easily. The pointer
 * stirs the leaves.
 */
export function PalmShadow({
  look = "linen",
  colors,
  speed = 1,
  breeze = 1,
  window = true,
  softness = 1,
  children,
  className,
}: {
  /** A ready made set of colours. */
  look?: keyof typeof LOOKS;
  /** Your own colours as "#rrggbb", in the same order as the looks above. */
  colors?: string[];
  /** 1 is the natural pace. 0 holds still. */
  speed?: number;
  /** How much the leaves move. */
  breeze?: number;
  /** Light falls through window panes. Turn off for open sun. */
  window?: boolean;
  /** How blurred the shadows are. */
  softness?: number;
  children?: ReactNode;
  className?: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<ReturnType<typeof runStage> | null>(null);
  const palette = colors?.length === LOOKS[look].length ? colors : LOOKS[look];
  const live = useRef<Options>({ colors: palette, speed, breeze, window, softness });

  useEffect(() => {
    live.current = { colors: palette, speed, breeze, window, softness };
    stage.current?.poke();
  });

  useEffect(() => {
    const s = runStage(host.current!, canvas.current!, () => live.current.speed, 1, (gl) => scene(gl, () => live.current));
    stage.current = s;
    return s.stop;
  }, []);

  return (
    <div ref={host} style={{ backgroundColor: palette[0] }} className={cn("relative isolate h-full min-h-[24rem] w-full overflow-hidden", className)}>
      <canvas ref={canvas} aria-hidden className="absolute inset-0 size-full" />
      {children && <div className="pointer-events-none relative z-10 h-full min-h-[inherit]">{children}</div>}
    </div>
  );
}
