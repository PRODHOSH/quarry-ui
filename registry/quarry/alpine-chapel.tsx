"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Behind the picture, tint of the shadows, tint of the light, seeds in the air. */
const LOOKS = {
  golden: ["#c9cfd8", "#ffffff", "#ffffff", "#ffe9bd"],
  morning: ["#cfe0ee", "#a9cdf0", "#f4faff", "#ffffff"],
  rose: ["#d8a8b0", "#c890d8", "#ffc6c0", "#ffe0e0"],
  night: ["#0b1534", "#304a9c", "#6f8cdc", "#ffe9a0"],
};

type Options = { colors: string[]; speed: number; wind: number; seeds: number; from: string };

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
  vec2 f=vec2(0.64,0.42),sz=asp>1.5?vec2(1.,1.5/asp):vec2(asp/1.5,1.);sz*=.95;
  vec2 mid=clamp(f,sz*.5+.025,1.-sz*.5-.025),uv=mid+(gl_FragCoord.xy/uR-.5)*sz;
  // The camera drifts. Whatever is nearer moves further.
  vec2 cam=uM+vec2(.30*sin(uT*.13),.22*cos(uT*.11));float z=texture(uK,uv).b;
  uv-=cam*(z-.35)*.014;z=texture(uK,uv).b;
  float near=smoothstep(.27,.02,uv.y),g=fbm(vec2(uv.x*3.6-uT*.42,uv.y*3.+uT*.05)),fl=sin(uT*1.9+uv.x*31.+uv.y*17.)+.6*sin(uT*3.1+uv.x*67.-uv.y*23.);
  vec2 q=vec2((g-.42)*2.8+fl*.20,-(g-.45)*.6+fl*.08)*uW*(.0006+.0085*near)*step(uv.y,.30);
  // The two trees move by themselves.
  float tr=smoothstep(.115,.06,length((uv-vec2(.625,.355))*vec2(1.,1.35)));q+=vec2((g-.42)*2.+fl*.3,fl*.15)*.0022*uW*tr;
  vec3 c=pic(uv+q);float sky=smoothstep(.10,.03,z)*smoothstep(.40,.46,uv.y-.05*step(.55,uv.x));
  // Thin high clouds.
  float ci=fbm(vec2(uv.x*2.6-uT*.012,uv.y*9.+uv.x*1.6))*.65+.35*fbm(vec2(uv.x*7.-uT*.02,uv.y*22.+uv.x*4.));
  c=mix(c,mix(vec3(1.,.74,.56),vec3(1.,.95,.92),smoothstep(.5,.95,uv.y)),sky*smoothstep(.47,.80,ci)*.55);
  // Their shadows on the ground.
  float sh=smoothstep(.48,.62,fbm(vec2(uv.x*2.2-uT*.026,uv.y*4.4)));c*=1.-.42*sh*(1.-sky)*smoothstep(.55,.40,uv.y);
  c*=1.+near*uW*(g-.45)*.7;c+=vec3(1.,.52,.20)*.16*exp(-pow((uv.x-.0)/.42,2.)-pow((uv.y-.45)/.16,2.))*(.8+.2*sin(uT*.3));
  float L=dot(c,vec3(.25,.6,.15));c*=mix(uC[1],uC[2],smoothstep(.02,.50,L));
  for(int l=0;l<3;l++){float f=float(l),sc=3.+f*2.8;vec2 w=vec2(p.x*sc-uT*uW*(.22-.04*f),p.y*sc+.35*sin(uT*.35+p.x*2.+f*2.)-uT*.03);vec2 id=floor(w),e=fract(w)-.5;float r=h(id+f*31.);
    if(r>.26*uN)continue;e-=(vec2(h(id+4.),h(id+9.))-.5)*.6;float d=length(e),R=.026-.004*f,on=.5+.5*sin(uT*(.8+r*3.)+r*90.);
    c+=uC[3]*(smoothstep(R,R*.2,d)*.8+.18*exp(-d*d/(R*R*5.)))*on*smoothstep(.62,.05,p.y);}
  vec2 vg=gl_FragCoord.xy/uR-.5;c*=1.-.22*dot(vg,vg);
  c=mix(uC[0],c,uHas);
  o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2))+(h(gl_FragCoord.xy+fract(uT)*61.)-.5)/110.,1.);
}`;

function scene(gl: WebGL2RenderingContext, get: () => Options, poke: () => void): Scene {
  const paint = program(gl, FULL, VIEW);
  const names = ["chapel", "chapel-map"];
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
      paint({ uR: [w, h], uT: time, uHas: has, uW: o.wind, uN: o.seeds, uOn: on, uM: [(mx - 0.5) * on, (my - 0.5) * on], uP: [(mx * w) / h, my], uC: o.colors.flatMap(rgb) });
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
 * A stone chapel over a meadow in the last hour of sun. Gusts cross the grass, thin clouds pass, their shadows slide over the hills, and seeds float through the light. Before you ship, copy the two pictures to your
 * own public folder and pass it as `from`.
 */
export function AlpineChapel({
  look = "golden",
  colors,
  speed = 1,
  wind = 1,
  seeds = 1,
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
  /** How hard it blows. */
  wind?: number;
  /** How many seeds float in the light. */
  seeds?: number;
  /** Folder that holds the two pictures. Leave empty while you try it out. */
  from?: string;
  children?: ReactNode;
  className?: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<ReturnType<typeof runStage> | null>(null);
  const palette = colors?.length === LOOKS[look].length ? colors : LOOKS[look];
  const live = useRef<Options>({ colors: palette, speed, wind, seeds, from });

  useEffect(() => {
    live.current = { colors: palette, speed, wind, seeds, from };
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
