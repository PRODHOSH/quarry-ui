"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Dark side, body, light, tint of the film. */
const LOOKS = {
  mercury: ["#08090b", "#7d838d", "#ffffff", "#a9c7ff"],
  violet: ["#07061a", "#4a45c4", "#eef0ff", "#c86bff"],
  copper: ["#120604", "#a84a22", "#fff0dc", "#ff9e5e"],
  lagoon: ["#02100f", "#0f7f79", "#eafff6", "#7dffcf"],
};

type Options = { colors: string[]; speed: number; folds: number; film: number };

const FRAG = `
uniform vec2 uR,uM; uniform float uT,uF,uI,uOn; uniform vec3 uC[4]; out vec4 o;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float cloth(vec2 p){
  p*=uF;
  // Folds fall one way. Slow swells bend them, so they gather, spread and never repeat.
  p=mat2(.86,.51,-.51,.86)*p;
  float sw=n(vec2(p.x*.55+uT*.03,p.y*.30-uT*.015)),sv=n(vec2(p.x*1.1-uT*.02,p.y*.55+5.));
  float a=p.x*3.0+sw*5.2+sv*1.6+p.y*.35+uT*.06;
  float s=.5+.5*sin(a);
  float f=.36*(1.-pow(1.-s,1.6));
  float b=a*2.0+n(vec2(p.x*1.6,p.y*.7+uT*.03))*4.;
  f+=.115*pow(.5+.5*sin(b),1.5);
  f+=.030*sin(a*5.1+sv*9.)*smoothstep(.2,.8,sw);
  vec2 m=(uM-.5)*vec2(uR.x/uR.y,1.)*uF;float d=length(p-m);
  f+=uOn*.20*exp(-d*d*3.)*sin(d*7.-uT*1.4);
  return f/uF;
}
vec3 studio(vec3 r){
  // Dark room, two long softboxes, a bounce card on the floor.
  float up=r.y*.5+.5;
  vec3 c=mix(uC[0]*.5,uC[1]*.32,smoothstep(.0,1.,up));
  float a=atan(r.x,r.z);
  float ky=r.x*.80+r.y*.45;float key=smoothstep(-.12,.50,ky)*smoothstep(.66,.50,ky);key=key*key*key;
  float rim=smoothstep(.10,.0,abs(ky+.52));
  float card=smoothstep(.62,1.,-r.y);
  c+=uC[2]*key*1.9+mix(uC[1],uC[2],.4)*rim*.9+uC[1]*card*.55;
  c+=uC[1]*pow(smoothstep(1.,.0,abs(ky+.12)),2.2)*.85+uC[2]*smoothstep(.80,1.,ky)*.5;
  return c;
}
void main(){
  vec2 p=(gl_FragCoord.xy-.5*uR)/uR.y;
  vec2 e=vec2(.0028,0.);
  float c0=cloth(p),x1=cloth(p+e),x0=cloth(p-e),y1=cloth(p+e.yx),y0=cloth(p-e.yx);
  vec2 g=vec2(x1-x0,y1-y0)/(2.*e.x);
  float curve=(x1+x0+y1+y0-4.*c0)/(e.x*e.x);
  vec3 N=normalize(vec3(-g*.95,1.));
  vec3 V=normalize(vec3(-p*.55,1.6));
  vec3 R=reflect(-V,N);
  vec3 c=studio(R);
  float f=pow(1.-max(0.,dot(N,V)),2.5);
  // Oil film: the path through it gets longer as the surface turns away.
  float path=2.2+4.6*(1.-N.z)+c0*2.2;
  vec3 film=.5+.5*cos(6.2831*(path*vec3(1.,1.16,1.34)*.8));
  vec3 tint=mix(vec3(1.),film*uC[3]*2.1+uC[1]*.35,uI*smoothstep(.05,.75,1.-N.z));
  c*=mix(vec3(1.),tint,.85);
  c+=uC[3]*f*.35;
  // Valleys see less of the room.
  float ao=clamp(1.-curve*.004,.35,1.15);
  c*=ao*(.16+.84*smoothstep(-.02,.40,c0*uF));
  vec2 u=gl_FragCoord.xy/uR;
  c*=1.05-.35*dot(p,p);
  c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);
  o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2))+(h(gl_FragCoord.xy)-.5)/150.,1.);
}`;

function scene(gl: WebGL2RenderingContext, get: () => Options): Scene {
  const silk = program(gl, FULL, FRAG);
  return {
    draw({ time, w, h, mx, my, on }) {
      const o = get();
      gl.viewport(0, 0, w, h);
      silk({ uR: [w, h], uT: time, uF: o.folds * 1.5, uI: o.film, uM: [mx, my], uOn: on, uC: o.colors.flatMap(rgb) });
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
 * Liquid metal falling in folds like heavy silk. Every fold is a real curved surface reflecting a photo
 * studio with two long softboxes, which is why the highlights stretch and snap as it moves. The pointer lifts
 * the cloth.
 */
export function ChromeSilk({
  look = "mercury",
  colors,
  speed = 1,
  folds = 1,
  film = 0.6,
  children,
  className,
}: {
  /** A ready made set of colours. */
  look?: keyof typeof LOOKS;
  /** Your own colours as "#rrggbb", in the same order as the looks above. */
  colors?: string[];
  /** 1 is the natural pace. 0 holds still. */
  speed?: number;
  /** How many folds fit across the page. */
  folds?: number;
  /** Rainbow tint where the metal curves. */
  film?: number;
  children?: ReactNode;
  className?: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<ReturnType<typeof runStage> | null>(null);
  const palette = colors?.length === LOOKS[look].length ? colors : LOOKS[look];
  const live = useRef<Options>({ colors: palette, speed, folds, film });

  useEffect(() => {
    live.current = { colors: palette, speed, folds, film };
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
