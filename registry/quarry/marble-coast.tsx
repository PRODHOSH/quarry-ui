"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Behind the picture, tint of the shadows, tint of the light, falling petals. */
const LOOKS = {
  petrol: ["#02384c", "#ffffff", "#ffffff", "#ff7d78"],
  sunset: ["#7a3440", "#ff9d86", "#ffd9a8", "#ffd0a0"],
  midnight: ["#0a1238", "#6a74e0", "#b8c4ff", "#c9b8ff"],
  olive: ["#2f3a22", "#b8c06a", "#fff0b8", "#ffc98a"],
};

type Options = { colors: string[]; speed: number; wind: number; petals: number; from: string };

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
  vec2 f=vec2(0.6,0.46),sz=asp>1.5?vec2(1.,1.5/asp):vec2(asp/1.5,1.);sz*=.95;
  vec2 mid=clamp(f,sz*.5+.025,1.-sz*.5-.025),uv=mid+(gl_FragCoord.xy/uR-.5)*sz;
  // The camera drifts. Whatever is nearer moves further.
  vec2 cam=uM+vec2(.30*sin(uT*.13),.22*cos(uT*.11));float z=texture(uK,uv).b;
  uv-=cam*(z-.35)*.012;z=texture(uK,uv).b;
  vec3 c0=pic(uv);float hue=c0.r-c0.b,cor=smoothstep(.12,.40,c0.r-c0.g)*smoothstep(.45,.0,abs(c0.g-c0.b))*step(c0.g,.35);
  float leaf=smoothstep(.02,.0,c0.r-c0.b+.0)*smoothstep(.30,.42,uv.x),land=smoothstep(.30,.5,uv.x);
  float gu=fbm(vec2(uv.x*3.-uT*.30,uv.y*3.))-.45;vec2 q=vec2(gu*2.+.5*sin(uT*1.4+uv.x*30.+uv.y*20.),-gu*.6)*.0030*uW*land*max(cor,leaf*.7);
  // Clouds swell slowly, only where the picture is pale and high.
  float cl=smoothstep(.45,.62,uv.y+.35*(uv.x-.45))*smoothstep(.30,.7,min(c0.r,c0.b));q+=(vec2(fbm(uv*5.+uT*.06),fbm(uv*5.+9.-uT*.05))-.47)*.012*cl;
  float sea=smoothstep(.279,.272,uv.y)*smoothstep(.40,.30,uv.x+uv.y*.3)*smoothstep(.12,.02,c0.r);q+=vec2(sin(uv.y*420.+uT*1.3+6.*n(uv*vec2(12.,60.)+uT*.2))*.0022,0.)*sea;
  vec3 c=pic(uv+q);
  c+=sea*vec3(.55,.62,.55)*smoothstep(.50,.72,n(vec2(uv.x*60.+uT*.4,uv.y*430.))*n(vec2(uv.x*95.-uT*.7,uv.y*330.+uT*.6))*1.7)*.8;
  // Smoke keeps rising from the volcano, cut into dots like the rest of the print.
  vec2 e=uv-vec2(.322,.392);float up=max(e.y,0.),wd=.007+up*.32,dx=e.x-up*.55-.012*sin(up*30.-uT*.5);
  float sm=exp(-dx*dx/(wd*wd))*smoothstep(0.,.015,e.y)*smoothstep(.34,.04,up)*fbm(vec2(dx*24.-uT*.05,up*20.-uT*.42))*1.9;
  float dots=smoothstep(.30,.0,length(fract(mat2(.8,.6,-.6,.8)*uv*vec2(1.5,1.)*250.)-.5)-sm*.62+.12);
  c=mix(c,vec3(.80,.74,.60),clamp(dots*smoothstep(.08,.35,sm),0.,1.)*.85);
  float L=dot(c,vec3(.25,.6,.15));c*=mix(uC[1],uC[2],smoothstep(.02,.50,L));
  for(int l=0;l<3;l++){float f=float(l),sc=2.6+f*1.7;vec2 w=vec2(p.x*sc+uT*uW*(.16+.02*f)+.22*sin(uT*.5+p.y*2.6+f*2.),p.y*sc+uT*(.17-.015*f));vec2 id=floor(w),q2=fract(w)-.5;float r=h(id+f*13.);
    if(r>.15*uN)continue;q2-=(vec2(h(id+4.),h(id+9.))-.5)*.55;float a=uT*(.5+r*2.)+r*50.;q2=mat2(cos(a),-sin(a),sin(a),cos(a))*q2;
    float tip=.30+.70*abs(sin(uT*(.8+r)+r*70.));q2.x/=tip;q2/=.062*(.7+.6*h(id+2.));float wd=.36+.40*smoothstep(-1.,.5,q2.y),d=length(vec2(q2.x/wd,q2.y));
    float line=.72+.28*step(.35,fract(q2.y*3.5));c=mix(c,uC[3]*line*.85,smoothstep(1.06,.94,d));}
  vec2 vg=gl_FragCoord.xy/uR-.5;c*=1.-.22*dot(vg,vg);
  c=mix(uC[0],c,uHas);
  o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2))+(h(gl_FragCoord.xy+fract(uT)*61.)-.5)/110.,1.);
}`;

function scene(gl: WebGL2RenderingContext, get: () => Options, poke: () => void): Scene {
  const paint = program(gl, FULL, VIEW);
  const names = ["marble", "marble-map"];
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
      paint({ uR: [w, h], uT: time, uHas: has, uW: o.wind, uN: o.petals, uOn: on, uM: [(mx - 0.5) * on, (my - 0.5) * on], uP: [(mx * w) / h, my], uC: o.colors.flatMap(rgb) });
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
 * An engraved Mediterranean headland with a temple, a marble head and lemon trees. The sea moves, the volcano smokes, clouds swell, blossom nods and petals fall. Before you ship, copy the two pictures to your
 * own public folder and pass it as `from`.
 */
export function MarbleCoast({
  look = "petrol",
  colors,
  speed = 1,
  wind = 1,
  petals = 1,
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
  /** How many petals fall. */
  petals?: number;
  /** Folder that holds the two pictures. Leave empty while you try it out. */
  from?: string;
  children?: ReactNode;
  className?: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<ReturnType<typeof runStage> | null>(null);
  const palette = colors?.length === LOOKS[look].length ? colors : LOOKS[look];
  const live = useRef<Options>({ colors: palette, speed, wind, petals, from });

  useEffect(() => {
    live.current = { colors: palette, speed, wind, petals, from };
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
