"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Body, soft light, rim light. */
const LOOKS = {
  onyx: ["#040405", "#8d97a6", "#ffffff"],
  sapphire: ["#02050e", "#3f6cf0", "#e2ecff"],
  bordeaux: ["#0a0204", "#c22a48", "#ffdcd8"],
  pearl: ["#d6d8dd", "#ffffff", "#ffffff"],
};

type Options = { colors: string[]; speed: number; light: number; layers: number };

const VIEW = `
uniform vec2 uR,uM; uniform float uT,uL,uN,uOn; uniform vec3 uC[3]; out vec4 o;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
// How far inside shell i this point is, along with the direction out of it.
vec3 shell(vec2 p,float i){
  float s=uT*.06;vec2 c=vec2(.92+.13*i+.05*sin(s+i*.9),-.98-.235*i+.04*cos(s*1.3+i));
  float a=-.42-.13*i+.05*sin(s*.8+i*1.4);mat2 m=mat2(cos(a),sin(a),-sin(a),cos(a));
  vec2 q=m*(p-c);vec2 e=vec2(1.95-.06*i,1.42-.03*i);
  float w=.05*sin(atan(q.y,q.x)*3.+i*1.3+s);
  float k=length(q/e),g=length(q/(e*e));
  float d=k*(1.+w-k)/max(g,1e-3);
  return vec3(d,normalize(q/(e*e))*m);
}
vec3 studio(vec3 r,vec2 l,float dark){
  vec3 c=uC[0]*mix(.92,.25,dark);
  // A big softbox above, a long thin strip, and a faint card from below.
  vec2 q=r.xy-vec2(-.30,.62)-l;q=mat2(.88,.47,-.47,.88)*q;
  float box=smoothstep(.62,.0,abs(q.x))*smoothstep(.30,.03,abs(q.y));
  c+=uC[1]*uL*box*(.25+.75*smoothstep(-.6,.5,q.x));
  float st=exp(-pow((r.y-.20-.35*r.x-l.y*.6)*26.,2.))*smoothstep(-1.,.1,r.x)*smoothstep(1.,.2,r.x);
  c+=uC[2]*uL*st*.55;
  c+=uC[1]*uL*.10*smoothstep(-.25,-.95,r.y);
  return c;
}
void main(){
  vec2 s=(gl_FragCoord.xy-.5*uR)/uR.y;float asp=uR.x/uR.y;
  if(asp<1.)s=s*1.15+vec2(.32,-.12);else s.x-=(asp-1.6)*.35;
  float px=1.6/uR.y*(asp<1.?1.15:1.),dark=step(dot(uC[0],vec3(.33)),.4);
  vec2 l=vec2(.22*sin(uT*.11),.12*cos(uT*.09))+uM*vec2(.55,.45)*uOn;
  vec3 c=uC[0]*mix(1.02,.75,dark)+uC[1]*mix(0.,.05,dark)*uL*exp(-dot(s-vec2(.15,.42)-l*.4,s-vec2(.15,.42)-l*.4)*2.6);
  for(int k=0;k<6;k++){
    float i=float(k);if(i>=uN)break;
    vec3 e=shell(s,i);float d=e.x;
    // The shell throws a soft shadow on whatever lies behind it.
    c*=1.-mix(.42,.80,dark)*exp(min(d,0.)*mix(9.,13.,dark))*step(d,0.);
    if(d<-px)continue;
    float w=.030+.006*i,t=clamp(d/w,0.,1.);
    // A rolled lip, then a long shallow curve that flattens and dips again.
    float roll=.93*pow(1.-t,1.6);
    float body=.50*exp(-max(d-w,0.)*(3.2-.2*i))-.16*smoothstep(.15,.9,d);
    vec2 tan_=vec2(-e.z,e.y);
    vec2 n2=e.yz*clamp(roll+body*(.35+.65*t),-.6,.97)+tan_*.10*sin(d*4.+i*2.+uT*.07);
    vec3 N=normalize(vec3(n2,sqrt(max(.02,1.-dot(n2,n2)))));
    vec3 r=reflect(vec3(s*.22,-1.),N);r=normalize(r);
    float f=mix(.26,1.,pow(1.-clamp(N.z,0.,1.),2.2));
    vec3 b=uC[0]*mix(.80+.28*N.y,.32,dark)+studio(r,l,dark)*f*mix(.30,1.75,dark);
    // The bright hairline that says polished.
    float along=.5+.5*dot(e.yz,normalize(vec2(-.35,.9)+l));
    b+=uC[2]*uL*exp(-pow((d-w*.42)/(.0016+px*.6),2.))*pow(along,5.)*mix(.35,1.3,dark);
    b+=uC[1]*uL*exp(-pow((d-w*1.9)/.012,2.))*pow(along,3.)*mix(.05,.20,dark);
    c=mix(c,b,smoothstep(-px*.5,px*.5,d));
  }
  c=c/(1.+dot(c,vec3(.33))*mix(.05,.35,dark))*mix(1.02,1.2,dark);
  c=pow(clamp(c,0.,1.),vec3(1./2.2));
  o=vec4(c+(h(gl_FragCoord.xy)-.5)/90.,1.);
}`;

function scene(gl: WebGL2RenderingContext, get: () => Options): Scene {
  const form = program(gl, FULL, VIEW);
  return {
    draw({ time, w, h, mx, my, on }) {
      const o = get();
      gl.viewport(0, 0, w, h);
      form({ uR: [w, h], uT: time, uL: o.light, uN: o.layers, uM: [mx - 0.5, my - 0.5], uOn: on, uC: o.colors.flatMap(rgb) });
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
 * Curved shells of polished black, stacked like the body of an expensive object, with a soft light sliding across
 * them and a thin bright line along each edge. Mostly dark on purpose, so a headline stands out on it. The
 * pointer moves the light.
 */
export function BlackGloss({
  look = "onyx",
  colors,
  speed = 1,
  light = 1,
  layers = 4,
  children,
  className,
}: {
  /** A ready made set of colours. */
  look?: keyof typeof LOOKS;
  /** Your own colours as "#rrggbb", in the same order as the looks above. */
  colors?: string[];
  /** 1 is the natural pace. 0 holds still. */
  speed?: number;
  /** Strength of the studio lights. */
  light?: number;
  /** How many curved shells are stacked. */
  layers?: number;
  children?: ReactNode;
  className?: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<ReturnType<typeof runStage> | null>(null);
  const palette = colors?.length === LOOKS[look].length ? colors : LOOKS[look];
  const live = useRef<Options>({ colors: palette, speed, light, layers });

  useEffect(() => {
    live.current = { colors: palette, speed, light, layers };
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
