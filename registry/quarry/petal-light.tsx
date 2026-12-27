"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Behind the picture, the shadows, the body of the petals, the bright edges. */
const LOOKS = {
  coral: ["#14030a", "#4a0212", "#ff4a38", "#ffd9b0"],
  orchid: ["#0c0417", "#2f0a63", "#c04bff", "#ffd6f4"],
  glacier: ["#020b16", "#032f66", "#2fa0ff", "#dcf6ff"],
  lime: ["#030d08", "#04401f", "#5ed32a", "#f4ffd0"],
};

type Options = { colors: string[]; speed: number; breath: number; glow: number; from: string };

const PICTURES = "https://quarry-ui.vercel.app/backgrounds/living/";
const VIEW = `
uniform sampler2D uA,uK; uniform vec2 uR,uM,uP; uniform float uT,uHas,uW,uN,uOn; uniform vec3 uC[4]; out vec4 o;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(p);p=mat2(.8,.6,-.6,.8)*p*2.05+3.;a*=.5;}return v;}
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
vec3 pic(vec2 u){return lin(texture(uA,u).rgb);}
void main(){
  vec2 p=gl_FragCoord.xy/uR.y;float asp=uR.x/uR.y;
  // Fill the frame like object-fit: cover, a little closer than needed so nothing runs out when it moves.
  vec2 f=vec2(0.62,0.5),sz=asp>1.5?vec2(1.,1.5/asp):vec2(asp/1.5,1.);sz*=.95;
  vec2 mid=clamp(f,sz*.5+.025,1.-sz*.5-.025),uv=mid+(gl_FragCoord.xy/uR-.5)*sz;
  // The camera drifts. Whatever is nearer moves further.
  vec2 cam=uM+vec2(.30*sin(uT*.13),.22*cos(uT*.11));float z=texture(uK,uv).b;
  uv-=cam*(z-.35)*.020;z=texture(uK,uv).b;
  float am=.0085*uW*smoothstep(.0,.6,z);vec2 q=vec2(sin(uT*.42+uv.y*4.)+.5*sin(uT*.77+uv.x*5.),cos(uT*.36+uv.x*4.5)+.5*sin(uT*.6+uv.y*5.));
  vec3 c=pic(uv+q*am);float L=dot(c,vec3(.36,.52,.12));
  vec2 lamp=mix(vec2(asp*.70+.16*sin(uT*.21),.5+.16*cos(uT*.17)),uP,uOn*.8);
  float lit=.62+uN*(.62*exp(-pow(length(p-lamp)/.42,2.))+.16*sin(uT*.5+uv.x*3.));
  float t=pow(clamp(L*lit*1.30,0.,1.4),.62),pale=smoothstep(.10,.55,c.g/(c.r+1e-3));
  c=mix(uC[0],uC[1],smoothstep(.03,.28,t));c=mix(c,mix(uC[2],mix(uC[2],uC[3],.62),pale),smoothstep(.20,.70,t));c=mix(c,uC[3],smoothstep(.60,1.12,t+pale*.12));
  vec2 vg=gl_FragCoord.xy/uR-.5;c*=1.-.22*dot(vg,vg);
  c=mix(uC[0],c,uHas);
  o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2))+(h(gl_FragCoord.xy+fract(uT)*61.)-.5)/110.,1.);
}`;

function scene(gl: WebGL2RenderingContext, get: () => Options, poke: () => void): Scene {
  const paint = program(gl, FULL, VIEW);
  const names = ["petal", "petal-map"];
  const tex = names.map(() => gl.createTexture());
  let shown: string | null = null, ready = 0, has = 0, wired = false;
  const load = (from: string) => {
    shown = from;
    ready = 0;
    names.forEach((name, i) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        if (shown !== from || gl.isContextLost()) return;
        gl.bindTexture(gl.TEXTURE_2D, tex[i]);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        ready++;
        poke();
      };
      img.src = `${from}${name}.webp`;
    });
  };
  return {
    draw({ time, dt, w, h, mx, my, on }) {
      const o = get(), from = o.from || PICTURES;
      if (from !== shown) load(from);
      if (ready === names.length) has = dt ? Math.min(1, has + 0.03) : 1;
      gl.viewport(0, 0, w, h);
      paint({ uR: [w, h], uT: time, uHas: has, uW: o.breath, uN: o.glow, uOn: on, uM: [(mx - 0.5) * on, (my - 0.5) * on], uP: [(mx * w) / h, my], uC: o.colors.flatMap(rgb) });
      if (!wired) {
        const p = gl.getParameter(gl.CURRENT_PROGRAM) as WebGLProgram;
        ["uA", "uK"].forEach((u, i) => gl.uniform1i(gl.getUniformLocation(p, u), i));
        wired = true;
      }
      tex.forEach((t, i) => {
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, t);
      });
      gl.activeTexture(gl.TEXTURE0);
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
 * Thin petals lit from behind, like an x-ray of a flower. They breathe slowly, and the lamp behind them follows the pointer. Before you ship, copy the two pictures to your
 * own public folder and pass it as `from`.
 */
export function PetalLight({
  look = "coral",
  colors,
  speed = 1,
  breath = 1,
  glow = 1,
  from = "",
  children,
  className,
}: {
  /** A ready made set of colours. */
  look?: keyof typeof LOOKS;
  /** Your own colours as "#rrggbb", in the same order as the looks above. */
  colors?: string[];
  /** 1 is the natural pace. 0 holds still. */
  speed?: number;
  /** How much the petals move. */
  breath?: number;
  /** Strength of the light behind the petals. */
  glow?: number;
  /** Folder that holds the two pictures. Leave empty while you try it out. */
  from?: string;
  children?: ReactNode;
  className?: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<ReturnType<typeof runStage> | null>(null);
  const palette = colors?.length === LOOKS[look].length ? colors : LOOKS[look];
  const live = useRef<Options>({ colors: palette, speed, breath, glow, from });

  useEffect(() => {
    live.current = { colors: palette, speed, breath, glow, from };
    stage.current?.poke();
  });

  useEffect(() => {
    const s = runStage(host.current!, canvas.current!, () => live.current.speed, 1, (gl, poke) => scene(gl, () => live.current, poke));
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
