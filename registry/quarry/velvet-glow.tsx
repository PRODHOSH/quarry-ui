"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Five colours, from the darkest corner to the centre of the glow. */
const LOOKS = {
  plum: ["#0a0418", "#2c0c4e", "#8a2f9a", "#e08acb", "#ffe3f1"],
  indigo: ["#040518", "#141658", "#3f43c4", "#9aa6ff", "#eef0ff"],
  moss: ["#04100c", "#0f3a2c", "#2f8a63", "#a5dcae", "#f4fbe4"],
  peach: ["#ffd9c2", "#ffc0a6", "#ffb6bf", "#f7d3ea", "#fffaf3"],
};

type Options = { colors: string[]; speed: number; size: number; grain: number };

const VIEW = `
uniform vec2 uR,uM,uP; uniform float uT,uW,uN,uOn; uniform vec3 uC[5]; out vec4 o;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
vec3 ramp(float t){t=1.-exp(-1.55*max(t,0.));t=t*4.;vec3 c=vec3(0.);float w=0.;for(int i=0;i<5;i++){float d=t-float(i),k=exp(-d*d*1.55);c+=pow(uC[i],vec3(.4545))*k;w+=k;}return pow(c/w,vec3(2.2));}
void main(){
  float asp=uR.x/uR.y;vec2 p=(gl_FragCoord.xy-.5*uR)/uR.y;vec2 q=p+.10*vec2(sin(p.y*2.6+uT*.21),cos(p.x*2.2-uT*.17));
  vec2 a=vec2(asp*.27+.12*sin(uT*.15),-.24+.10*cos(uT*.19))+uM*.35,b=vec2(asp*.02+.22*cos(uT*.11),-.62+.08*sin(uT*.13));
  mat2 r=mat2(.82,.57,-.57,.82);vec2 d1=r*(q-a)*vec2(.78,1.5)/uW,d2=(q-b)*vec2(.62,1.25)/uW;
  float t=.95*exp(-dot(d1,d1)*2.9)+.70*exp(-dot(d2,d2)*2.4);
  // One soft fold keeps it from looking like a plain gradient.
  float f=q.x*.7+q.y*1.15+.12*sin(q.x*2.4+uT*.2);t*=.62+.62*smoothstep(-.50,.20,f)*smoothstep(.80,.05,f);t+=.07*smoothstep(.7,-.6,p.y);
  vec3 c=ramp(t);
  float g=h(gl_FragCoord.xy+fract(uT)*61.)-.5;c=pow(max(c,0.),vec3(1./2.2));o=vec4(c+g*(.012+.050*uN*(.35+.65*c)),1.);
}`;

function scene(gl: WebGL2RenderingContext, get: () => Options): Scene {
  const paint = program(gl, FULL, VIEW);
  return {
    draw({ time, w, h, mx, my, on }) {
      const o = get();
      gl.viewport(0, 0, w, h);
      paint({ uR: [w, h], uT: time, uW: o.size, uN: o.grain, uOn: on, uM: [(mx - 0.5) * on, (my - 0.5) * on], uP: [(mx * w) / h, my], uC: o.colors.flatMap(rgb) });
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
 * A deep, soft pool of light with a fine film grain. Two glows turn around each other and swell towards the pointer. Made to sit behind text. All code, no pictures.
 */
export function VelvetGlow({
  look = "plum",
  colors,
  speed = 1,
  size = 1,
  grain = 1,
  children,
  className,
}: {
  /** A ready made set of colours. */
  look?: keyof typeof LOOKS;
  /** Your own colours as "#rrggbb", in the same order as the looks above. */
  colors?: string[];
  /** 1 is the natural pace. 0 holds still. */
  speed?: number;
  /** Size of the glow. */
  size?: number;
  /** Film grain. A little hides banding. */
  grain?: number;
  children?: ReactNode;
  className?: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<ReturnType<typeof runStage> | null>(null);
  const palette = colors?.length === LOOKS[look].length ? colors : LOOKS[look];
  const live = useRef<Options>({ colors: palette, speed, size, grain });

  useEffect(() => {
    live.current = { colors: palette, speed, size, grain };
    stage.current?.poke();
  });

  useEffect(() => {
    const s = runStage(host.current!, canvas.current!, () => live.current.speed, 0.75, (gl) => scene(gl, () => live.current));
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
