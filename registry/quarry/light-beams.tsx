"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Five colours, from the dark corner to the brightest part of the beam. */
const LOOKS = {
  ember: ["#160204", "#6e0713", "#d8241a", "#ff8a2b", "#ffe3a6"],
  ice: ["#02061c", "#0a2fae", "#2c7bff", "#86c8ff", "#eefaff"],
  pistachio: ["#5f9fe0", "#86cfe0", "#a9e0c0", "#d3e6bf", "#f6ecd6"],
  orchid: ["#0c0318", "#43106e", "#a637a8", "#ef7fc4", "#ffe2ee"],
};

type Options = { colors: string[]; speed: number; angle: number; streaks: number };

const VIEW = `
uniform vec2 uR,uM,uP; uniform float uT,uW,uN,uOn; uniform vec3 uC[5]; out vec4 o;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
vec3 ramp(float t){t=1.-exp(-1.55*max(t,0.));t=t*4.;vec3 c=vec3(0.);float w=0.;for(int i=0;i<5;i++){float d=t-float(i),k=exp(-d*d*1.55);c+=pow(uC[i],vec3(.4545))*k;w+=k;}return pow(c/w,vec3(2.2));}
void main(){
  vec2 p=(gl_FragCoord.xy-.5*uR)/uR.y;float asp=uR.x/uR.y,an=radians(37.+uW);p+=uM*vec2(.05,.03);
  float s=dot(p,vec2(cos(an),sin(an))),l=dot(p,vec2(sin(an),-cos(an)));
  // The rays start tight at the top and open and bend as they fall.
  float open=1.+.42*l,b=s/open+.10*l*l+.05*sin(uT*.17+l*1.6);
  float k=clamp(uN*.5,0.,1.),e=0.,a=.5,fr=1.7,sum=0.;
  for(int i=0;i<6;i++){float f=float(i);e+=a*n(vec2(b*fr+uT*(.050+.014*f)*(mod(f,2.)*2.-1.)+f*7.3,l*.30+uT*.05+f*3.1));sum+=a;fr*=1.9;a*=mix(.34,.80,k);}
  e/=sum;float ray=smoothstep(.30-.05*k,.74,e);
  float body=smoothstep(.80,-.75,b-.02+.06*sin(uT*.13)),far=smoothstep(-1.15,-.1,b+asp*.28);
  float t=body*body*(.10+1.75*ray*ray)*mix(.45,1.,far)+body*.30;
  t+=.35*uOn*ray*exp(-pow(length(p-(uP-.5*vec2(asp,1.)))/.30,2.));
  t*=1.-.55*smoothstep(.0,.75,p.y+p.x*.35);
  vec3 c=ramp(t);
  o=vec4(pow(max(c,0.),vec3(1./2.2))+(h(gl_FragCoord.xy+fract(uT)*61.)-.5)/70.,1.);
}`;

function scene(gl: WebGL2RenderingContext, get: () => Options): Scene {
  const paint = program(gl, FULL, VIEW);
  return {
    draw({ time, w, h, mx, my, on }) {
      const o = get();
      gl.viewport(0, 0, w, h);
      paint({ uR: [w, h], uT: time, uW: o.angle, uN: o.streaks, uOn: on, uM: [(mx - 0.5) * on, (my - 0.5) * on], uP: [(mx * w) / h, my], uC: o.colors.flatMap(rgb) });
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
 * Wide shafts of coloured light that lean across the frame, bend a little and slide past each other. All code, no pictures.
 */
export function LightBeams({
  look = "ember",
  colors,
  speed = 1,
  angle = 0,
  streaks = 1.3,
  children,
  className,
}: {
  /** A ready made set of colours. */
  look?: keyof typeof LOOKS;
  /** Your own colours as "#rrggbb", in the same order as the looks above. */
  colors?: string[];
  /** 1 is the natural pace. 0 holds still. */
  speed?: number;
  /** Turns the beams, in degrees. */
  angle?: number;
  /** 0 is one smooth glow. 2 is many sharp rays. */
  streaks?: number;
  children?: ReactNode;
  className?: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<ReturnType<typeof runStage> | null>(null);
  const palette = colors?.length === LOOKS[look].length ? colors : LOOKS[look];
  const live = useRef<Options>({ colors: palette, speed, angle, streaks });

  useEffect(() => {
    live.current = { colors: palette, speed, angle, streaks };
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
