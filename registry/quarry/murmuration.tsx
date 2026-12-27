"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** High sky, low sky, last light, birds. */
const LOOKS = {
  dusk: ["#3d4f74", "#e9a98a", "#ffd9a3", "#17141c"],
  winter: ["#8fa3b0", "#dfe3e0", "#fdf3df", "#20262c"],
  ember: ["#2a1230", "#d9482b", "#ffb347", "#0d0509"],
  dawn: ["#7d8fc0", "#f3c9cf", "#fff0d6", "#2b2538"],
};

type Options = { colors: string[]; speed: number; birds: number };

const BIRD_VERT = `
uniform float uT,uAsp,uH; uniform vec3 uM; out float vD; out float vL;
float h(float n){return fract(sin(n*12.9898)*43758.5453);}
vec3 path(float t){return vec3(.62*sin(t*.23)+.28*sin(t*.51+1.),.16*sin(t*.31+.5)+.08*sin(t*.77),.5*cos(t*.19));}
vec3 bird(float i,float t){
  float a=h(i)*6.2831,z=h(i+.37)*2.-1.,r=pow(h(i+.71),.45);
  vec3 b=vec3(sqrt(1.-z*z)*vec2(cos(a),sin(a)),z)*r;
  float lag=b.x*1.7+b.y*.5;
  float s=t-lag;
  vec3 c=path(s*.9);
  // The flock is a sheet that stretches, folds over itself and thins out.
  float st=1.+.75*sin(s*.27);
  b.x*=.78*st; b.y*=.34/(.55+.45*st); b.z*=.5;
  b.y+=.22*sin(b.x*3.4+s*.9)*(.6+.4*sin(s*.21));
  b.x+=.16*sin(b.y*7.-s*.7);
  float w=.8*sin(s*.33)*b.x; b.yz=mat2(cos(w),-sin(w),sin(w),cos(w))*b.yz;
  float neck=smoothstep(.0,.35,abs(b.x-.2*sin(s*.4)));
  b.y*=.25+.75*neck; b.xy*=1.+.35*pow(h(i+5.1),6.);
  b+=.018*vec3(sin(t*1.3+i),cos(t*1.7+i*1.3),sin(t*1.1+i*.7));
  return c*vec3(.60,.5,.6)+b*vec3(.60,.46,.62)+vec3(uAsp>1.?.16:0.,-.06,0.);
}
void main(){
  float i=float(gl_InstanceID)+1.; int k=gl_VertexID;
  vec3 p=bird(i,uT),q=bird(i,uT+.05);
  vec2 d=p.xy+vec2(.18,.22)-uM.xy; p.xy+=normalize(d+1e-4)*uM.z*.17*exp(-dot(d,d)*14.);
  vec2 v=normalize(q.xy-p.xy+1e-5);
  float dep=1.9+p.z,sz=.0027/dep*(.7+.6*h(i+2.));
  float beat=sin(uT*(17.+6.*h(i+3.))+i)*.9;
  // Two wings of one triangle each, folding at the body.
  vec2 L=k<3?(k==0?vec2(.55,0.):k==1?vec2(-.45,0.):vec2(-.2,1.25*cos(beat))):(k==3?vec2(.55,0.):k==4?vec2(-.45,0.):vec2(-.2,-1.25*cos(beat)));
  vec2 lift=vec2(0.,(k==2||k==5)?sin(beat)*.55:0.);
  vec2 o=(v*L.x+vec2(-v.y,v.x)*L.y+lift)*sz*2.;
  vec2 s=(p.xy+vec2(.18,.22))/dep*1.9+o;
  gl_Position=vec4(s.x*2./uAsp,s.y*2.-.1,0.,1.);
  if(uAsp<1.)gl_Position.x*=.75;
  vD=smoothstep(2.5,1.5,dep); vL=.5+.5*sin(beat);
}`;
const BIRD_FRAG = `in float vD,vL; uniform vec3 uC[4]; out vec4 o; void main(){vec3 c=mix(mix(uC[1],uC[3],.72),uC[3],vD);o=vec4(pow(c,vec3(1./2.2)),mix(.62,1.,vD));}`;
const SKY = `
uniform vec2 uR,uM; uniform float uT; uniform vec3 uC[4]; out vec4 o;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p=p*2.03+7.1;a*=.5;}return v;}
vec3 sky(vec2 p){
  float y=clamp(p.y,0.,1.);
  vec3 c=mix(uC[1],uC[0],smoothstep(.05,.85,y));
  vec2 s=vec2(-.42,.03);float d=length((p-s)*vec2(.62,1.25));
  c=mix(c,uC[2],.75*exp(-d*d*7.));
  float cl=fbm(vec2(p.x*1.3+uT*.006,p.y*7.+2.));cl=smoothstep(.5,.85,cl)*smoothstep(.0,.2,y)*smoothstep(.85,.35,y);
  vec3 under=mix(uC[2],uC[1],smoothstep(.1,.5,y));
  c=mix(c,mix(uC[0]*.75,under*1.12,exp(-d*2.2)),cl*.55);
  return c+uC[2]*1.6*smoothstep(.030,.026,length(p-s))*.6;
}
float trees(float x){return .012+.022*n(vec2(x*5.,1.))+.012*n(vec2(x*23.,2.))+.006*n(vec2(x*90.,3.));}
void main(){
  vec2 p=gl_FragCoord.xy/uR.y; p.x-=.5*uR.x/uR.y; float hz=.17; p.y-=hz;
  vec3 c;
  if(p.y>0.){c=sky(p);float t=trees(p.x);c=mix(c,mix(uC[1]*.35,uC[3],.72),smoothstep(t,t-.003,p.y));}
  else{
    float dy=-p.y,per=1./(dy+.012);
    float rip=(n(vec2(p.x*per*1.2,per*3.+uT*.35))-.5)*(.02+dy*.5);
    vec2 q=vec2(p.x+rip*.4,dy*1.05+rip);
    c=sky(max(q,vec2(-9.,0.)))*.80;
    float t=trees(q.x);c=mix(c,uC[3],.7*smoothstep(t+.004,t-.004,q.y));
    // Reeds and mud banks break the water.
    float mud=smoothstep(.56,.68,fbm(vec2(p.x*per*.22,per*.55)))*smoothstep(.0,.04,dy);
    c=mix(c,uC[3]*1.15,mud*.88);
    c=mix(c,uC[3],.35*smoothstep(.03,.17,dy));
  }
  o=vec4(pow(c,vec3(1./2.2))+(h(gl_FragCoord.xy)-.5)/150.,1.);
}`;

function scene(gl: WebGL2RenderingContext, get: () => Options): Scene {
  const sky = program(gl, FULL, SKY), birds = program(gl, BIRD_VERT, BIRD_FRAG);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  return {
    draw({ time, w, h, mx, my, on }) {
      const o = get(), uC = o.colors.flatMap(rgb);
      gl.viewport(0, 0, w, h);
      gl.disable(gl.BLEND);
      sky({ uR: [w, h], uT: time, uC });
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.BLEND);
      birds({ uT: time, uAsp: w / h, uH: h, uM: [(mx - 0.5) * (w / h), my - 0.45, on], uC });
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, w < 900 ? Math.min(o.birds, 9000) : o.birds);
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
 * Thousands of starlings turning as one over a marsh at dusk. Every bird beats its own wings, and a turn
 * travels through the flock a moment later the further back a bird flies. The flock leans away from the pointer.
 */
export function Murmuration({
  look = "dusk",
  colors,
  speed = 1,
  birds = 20000,
  children,
  className,
}: {
  /** A ready made set of colours. */
  look?: keyof typeof LOOKS;
  /** Your own colours as "#rrggbb", in the same order as the looks above. */
  colors?: string[];
  /** 1 is the natural pace. 0 holds still. */
  speed?: number;
  /** How many starlings are in the flock. */
  birds?: number;
  children?: ReactNode;
  className?: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<ReturnType<typeof runStage> | null>(null);
  const palette = colors?.length === LOOKS[look].length ? colors : LOOKS[look];
  const live = useRef<Options>({ colors: palette, speed, birds });

  useEffect(() => {
    live.current = { colors: palette, speed, birds };
    stage.current?.poke();
  });

  useEffect(() => {
    const s = runStage(host.current!, canvas.current!, () => live.current.speed, 1, (gl) => scene(gl, () => live.current));
    stage.current = s;
    return s.stop;
  }, []);

  return (
    <div ref={host} style={{ backgroundColor: palette[1] }} className={cn("relative isolate h-full min-h-[24rem] w-full overflow-hidden", className)}>
      <canvas ref={canvas} aria-hidden className="absolute inset-0 size-full" />
      {children && <div className="pointer-events-none relative z-10 h-full min-h-[inherit]">{children}</div>}
    </div>
  );
}
