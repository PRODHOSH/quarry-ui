"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Behind the glass, deep tint, bright tint, edge light. */
const LOOKS = {
  magenta: ["#08020f", "#5b1fd0", "#ff3d9f", "#ffeaf8"],
  lilac: ["#c9a9ee", "#5b46e6", "#ff86c8", "#ffffff"],
  ocean: ["#010812", "#0b4fe0", "#1fe0ff", "#eafcff"],
  ember: ["#0d0302", "#b3200a", "#ffa234", "#fff3dc"],
};

type Options = { colors: string[]; speed: number; bend: number; prism: number };

const VIEW = `
uniform vec2 uR,uM; uniform float uT,uB,uP; uniform vec3 uC[4]; out vec4 o;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float dark;
// Loop i: a wide ring of glass that swells and thins on its way round. Returns its half width there and a smooth
// dome, 1 along the middle and 0 at the rim.
vec2 loop_(vec2 p,float i){
  float t=uT*.05;vec2 c;float R,w,a;
  if(i<.5){c=vec2(1.10,.22);R=.92;w=.185;a=.5;}
  else if(i<1.5){c=vec2(.98,-1.02);R=1.06;w=.215;a=2.2;}
  else if(i<2.5){c=vec2(.52,1.22);R=1.10;w=.170;a=4.3;}
  else if(i<3.5){c=vec2(1.50,-.42);R=1.02;w=.250;a=1.2;}
  else {c=vec2(1.42,1.00);R=1.30;w=.270;a=3.1;}
  float ph=i*2.1;
  c+=vec2(.060*sin(t*1.7+ph),.070*cos(t*1.3+ph*1.4))+uM*(.045-.012*i);
  vec2 q=p-c;float g=atan(q.y,q.x);
  // Not quite round, and never still.
  float r=R*(1.+.070*sin(g*2.+a+t*1.2)+.030*sin(g*3.-a-t*1.6));
  float ww=w*(1.+.46*sin(g+a+t*.9)+.12*sin(g*2.-t));
  float y=(length(q)-r)/ww;
  return vec2(ww,1.-y*y);
}
// Depth inside the glass, then the outward slope of the dome.
vec3 field(vec2 p,float i){
  float e=.003;vec2 v=loop_(p,i);
  vec2 g=-vec2(loop_(p+vec2(e,0),i).y-loop_(p-vec2(e,0),i).y,loop_(p+vec2(0,e),i).y-loop_(p-vec2(0,e),i).y)/(4.*e)*v.x;
  return vec3(v.x*(1.-sqrt(max(0.,1.-v.y))),g/max(1.,length(g)));
}
// The room behind: colour far out of focus.
vec3 back(vec2 p){
  vec3 c=uC[0]*(1.05-.25*length(p-vec2(.3,.1)));
  float k=mix(.42,.85,dark);
  c=mix(c,uC[1],k*.62*exp(-dot(p-vec2(.95,-.35),p-vec2(.95,-.35))*2.4));
  c=mix(c,uC[2],k*.70*exp(-dot(p-vec2(.45,.42),p-vec2(.45,.42))*5.5));
  c=mix(c,uC[2],k*.55*exp(-dot(p-vec2(.70,-.62),p-vec2(.70,-.62))*9.));
  c+=uC[3]*.42*smoothstep(.055,.0,abs(p.y-.16-.55*(p.x-.6)))*smoothstep(.7,.1,abs(p.x-.7));
  return c;
}
vec3 light(vec3 r,vec2 l){
  vec2 q=r.xy-vec2(-.42,.50)-l;q=mat2(.83,.55,-.55,.83)*q;
  vec3 c=uC[3]*1.5*smoothstep(.60,.05,abs(q.x))*smoothstep(.17,.04,abs(q.y));
  c+=uC[2]*.95*smoothstep(.55,.0,length(r.xy-vec2(.70,-.18)-l*.5));
  c+=uC[1]*1.1*smoothstep(.70,.0,length(r.xy-vec2(-.20,-.80)));
  return c;
}
vec3 look(vec2 p,float ior,vec2 l,float px){
  vec3 L=vec3(0.),T=vec3(1.);
  for(int k=0;k<5;k++){
    float i=float(k);vec3 f=field(p,i);float d=f.x;
    if(d<-.12)continue;
    vec2 n=f.yz;
    if(d<0.)T*=1.-mix(.10,.28,dark)*exp(d*26.)*step(d,-px);
    float a=smoothstep(-px,px,d);if(a<=0.)continue;
    float w=.105,t=clamp(d/w,0.,1.),lip=clamp(d/.016,0.,1.);
    // Steep at the lip, a thick shoulder, and a gently rippled middle.
    float m=dot(n,n);
    float slope=.22+.42*m*m+.34*pow(m,7.);
    vec2 n2=n*slope+.045*vec2(sin(p.y*6.+i*2.+uT*.12),cos(p.x*5.+i+uT*.09))*(1.-m);
    vec3 N=normalize(vec3(n2,sqrt(max(.03,1.-dot(n2,n2)))));
    vec3 r=reflect(vec3(0.,0.,-1.),N);
    float fr=.05+.95*pow(1.-clamp(N.z,0.,1.),2.6);
    vec3 s=light(r,l)*(fr*.95+.045);
    // Light caught inside runs along the far shoulder.
    float side=dot(n/max(length(n),.35),normalize(vec2(.55,-.75)-l));
    s+=mix(uC[2],uC[3],.35)*pow(max(0.,side),2.)*(.70*exp(-pow((d-.030)/.012,2.))+.34*exp(-pow((d-.072)/.030,2.)));
    s+=uC[3]*pow(max(0.,-side),3.)*1.1*exp(-pow((d-.0075)/(.0026+px*.5),2.));
    float thick=sqrt(clamp(d/w,0.,1.6))*.62+.5*(1.-lip);
    vec3 dye=mix(uC[1],uC[2],clamp(.5+.55*sin(p.x*2.3-p.y*3.1+i*1.9),0.,1.));
    s+=dye*mix(.02,.105,dark)*thick;
    L+=T*s*a;
    T*=mix(vec3(1.),exp(-thick*(1.06-dye)*mix(.42,.95,dark)),a);
    p-=n2*(ior*uB)*a;
  }
  return L+T*back(p);
}
void main(){
  vec2 s=(gl_FragCoord.xy-.5*uR)/uR.y;float asp=uR.x/uR.y,px=1.3/uR.y;
  dark=step(dot(uC[0],vec3(.33)),.3);
  if(asp<1.){s=s*1.25+vec2(.42,.06);px*=1.25;}else s.x-=(asp-1.6)*.4-.06;
  vec2 l=vec2(.16*sin(uT*.13),.10*cos(uT*.10))+uM*vec2(.35,.30);
  vec3 c;for(int k=0;k<3;k++){c[k]=look(s,.145+(float(k)-1.)*.0085*uP,l,px)[k];}
  c*=1.04-.14*dot(s*vec2(.5,1.),s);
  c=dark>.5?1.-exp(-c*1.55):c/(1.+max(vec3(0.),c-.8)*.55);
  o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2))+(h(gl_FragCoord.xy)-.5)/110.,1.);
}`;

function scene(gl: WebGL2RenderingContext, get: () => Options): Scene {
  const glass = program(gl, FULL, VIEW);
  return {
    draw({ time, w, h, mx, my, on }) {
      const o = get();
      gl.viewport(0, 0, w, h);
      glass({ uR: [w, h], uT: time, uB: o.bend, uP: o.prism, uM: [(mx - 0.5) * 2 * on, (my - 0.5) * 2 * on], uC: o.colors.flatMap(rgb) });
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
 * Wide loops of soft glass sliding over each other, seen from very close. Every loop bends whatever lies behind it,
 * a little differently for each colour, so edges, reflections and tints fold into one another as they move. The
 * pointer moves the light and moves the loops.
 */
export function MoltenGlass({
  look = "magenta",
  colors,
  speed = 1,
  bend = 1,
  prism = 1,
  children,
  className,
}: {
  /** A ready made set of colours. */
  look?: keyof typeof LOOKS;
  /** Your own colours as "#rrggbb", in the same order as the looks above. */
  colors?: string[];
  /** 1 is the natural pace. 0 holds still. */
  speed?: number;
  /** How strongly each loop bends what is behind it. */
  bend?: number;
  /** How far the glass splits light into colour. */
  prism?: number;
  children?: ReactNode;
  className?: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<ReturnType<typeof runStage> | null>(null);
  const palette = colors?.length === LOOKS[look].length ? colors : LOOKS[look];
  const live = useRef<Options>({ colors: palette, speed, bend, prism });

  useEffect(() => {
    live.current = { colors: palette, speed, bend, prism };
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
