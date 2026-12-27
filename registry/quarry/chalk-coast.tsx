"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Behind the picture, tint of the shadows, tint of the light, seeds in the wind. */
const LOOKS = {
  noon: ["#2f7fd0", "#ffffff", "#ffffff", "#ffffff"],
  golden: ["#c98a5a", "#c9a6c4", "#ffd9a0", "#fff3d0"],
  rose: ["#b7738f", "#b9a0d8", "#ffc9cf", "#ffe6ee"],
  moonlit: ["#10204a", "#3f5cae", "#7f9fe6", "#dfe9ff"],
};

type Options = { colors: string[]; speed: number; wind: number; seeds: number; from: string };

const PICTURES = "https://quarry-ui.vercel.app/backgrounds/painted/";
const VIEW = `
uniform sampler2D uA,uS,uK; uniform vec2 uR,uM; uniform float uT,uHas,uW,uN; uniform vec3 uC[4]; out vec4 o;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(p);p=mat2(.8,.6,-.6,.8)*p*2.05+3.;a*=.5;}return v;}
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
uniform float uOn; uniform vec2 uP;
void main(){
  vec2 p=gl_FragCoord.xy/uR.y;float asp=uR.x/uR.y;
  // Fill the frame like object-fit: cover, a little closer than needed so nothing runs out when it moves.
  vec2 f=vec2(0.66,0.5),sz=asp>1.5?vec2(1.,1.5/asp):vec2(asp/1.5,1.);sz*=.965;
  vec2 mid=clamp(f,sz*.5+.0175,1.-sz*.5-.0175);
  vec2 uv=mid+(gl_FragCoord.xy/uR-.5)*sz;
  float near=smoothstep(.52,.0,uv.y);uv+=uM*vec2(.0035+.011*near,.002+.005*near);
  vec3 k=texture(uK,uv).rgb;
  // Wind: gusts travel across, and whatever is nearer moves further.
  float g=fbm(vec2(uv.x*3.4-uT*.42,uv.y*3.+uT*.05)),fl_=sin(uT*1.9+uv.x*31.+uv.y*17.)+.6*sin(uT*3.1+uv.x*67.-uv.y*23.);
  float am=k.b*uW*(.0016+.0068*near);vec2 off=vec2((g-.42)*2.6+fl_*.20,-(g-.45)*.7+fl_*.10)*am;
  // Water: rows of ripples, wider near the front.
  float far=smoothstep(.52,.0,uv.y);vec2 rp=vec2(sin(uv.y*mix(520.,150.,far)+uT*1.5+4.*n(vec2(uv.x*9.,uv.y*40.-uT*.3)))*.0022,cos(uv.y*mix(300.,110.,far)-uT*1.1+uv.x*14.)*.0012)*(.35+far);
  off+=rp*k.g*texture(uK,uv+rp).g;
  vec3 c=lin(texture(uA,uv+off).rgb);
  // The sky slides behind the land.
  vec2 su=vec2((uv.x-.5)*.94+.5+.028*sin(uT*.045),1.-(1.-uv.y)*.975);su+=(vec2(n(uv*9.+uT*.05),n(uv*9.+7.-uT*.04))-.5)*.0035;
  float sky=texture(uK,uv+off).r;c=mix(c,lin(texture(uS,su).rgb),sky);k.r=sky;
  c*=1.+k.b*uW*(g-.45)*.55*(1.-k.g);
  // Shadows of clouds slide over the land.
  float land=(1.-k.r)*(1.-k.g*.6);float sh=smoothstep(.50,.64,fbm(vec2(uv.x*2.2-uT*.022,uv.y*4.2+uT*.004)));
  c*=1.-.40*sh*land*smoothstep(.62,.45,uv.y+.0);
  // Sun on the sea.
  float spark=n(vec2(uv.x*70.+uT*.5,uv.y*520.))*n(vec2(uv.x*110.-uT*.9,uv.y*410.+uT*.8));
  c+=k.g*vec3(1.,.97,.88)*smoothstep(.50,.78,spark)*1.1*smoothstep(.10,.50,uv.x);
  // Gulls.
  for(int i=0;i<5;i++){float f=float(i),a=uT*(.10+.014*f)+f*1.7;vec2 at=vec2(.52+.05*f+.10*cos(a),.70+.035*sin(a*1.3+f)+.03*sin(f*4.));
    vec2 q=(uv-at)*vec2(1.5,1.)/(.010+.004*h(vec2(f,2.)));q*=mat2(.96,.28*sin(a),-.28*sin(a),.96);float x=abs(q.x),w=(.55+.45*sin(uT*(3.6+f*.3)+f*2.))*x*.75-.42*x*x;
    c=mix(c,vec3(.93,.95,1.)*.95,smoothstep(.17,.05,abs(q.y-w)+x*.10)*smoothstep(1.05,.9,x)*k.r*.95);}
  // The hour of the day.
  float L=dot(c,vec3(.25,.6,.15));c*=mix(uC[1],uC[2],smoothstep(.02,.50,L));
  // Seeds on the wind, near and far.
  for(int l=0;l<3;l++){float f=float(l),sc=3.2+f*2.6;vec2 w=vec2(p.x*sc-uT*uW*(.42-.08*f),p.y*sc+.35*sin(uT*.35+p.x*2.+f*2.)-uT*.03);vec2 id=floor(w),q=fract(w)-.5;float r=h(id+f*31.);
    if(r>.20*uN)continue;q-=(vec2(h(id+4.),h(id+9.))-.5)*.6;float d=length(q),R=.050-.008*f;float a=atan(q.y,q.x)+uT*.6*(r-.1)*8.;
    float tuft=smoothstep(R,R*.15,d)*(.30+.70*pow(abs(sin(a*7.)),6.))+smoothstep(R*.22,.0,d);
    c=mix(c,uC[3]*1.05,tuft*(.75-.15*f));}
  vec2 v=gl_FragCoord.xy/uR-.5;c*=1.-.30*dot(v,v);
  c=mix(uC[0],c,uHas);
  o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2))+(h(gl_FragCoord.xy)-.5)/200.,1.);
}`;

function scene(gl: WebGL2RenderingContext, get: () => Options, poke: () => void): Scene {
  const paint = program(gl, FULL, VIEW);
  const names = ["coast", "coast-sky", "coast-mask"];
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
        ["uA", "uS", "uK"].forEach((u, i) => gl.uniform1i(gl.getUniformLocation(p, u), i));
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
 * A painted sea cliff on a windy summer morning. The grass and poppies bend as gusts cross the slope, the sea glitters,
 * clouds drift and drag their shadows over the land, and gulls circle far off. Before you ship, copy the three pictures to your
 * own public folder and pass it as `from`.
 */
export function ChalkCoast({
  look = "noon",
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
  /** How many seeds float past. */
  seeds?: number;
  /** Folder that holds the three pictures. Leave empty while you try it out. */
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
