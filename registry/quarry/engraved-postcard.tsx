"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Paper, dark ink, sky ink, sun ink. */
const LOOKS = {
  marigold: ["#f6ead2", "#1d2a4a", "#f0a03c", "#e4502e"],
  rose: ["#f7e4dc", "#3a1a3f", "#ef8f8b", "#d6336c"],
  monsoon: ["#e6ebe4", "#12353a", "#6fb3ad", "#e8893a"],
  indigo: ["#141a38", "#f3e6c8", "#3d56b8", "#f2a33c"],
};

type Options = { colors: string[]; speed: number; place: "ghats" | "temple" | "palace" | "monastery"; image: string; dots: number };

const PICTURES = "https://quarry-ui.vercel.app/backgrounds/postcard/";
const FRAG = `
uniform sampler2D uS; uniform vec2 uR,uM; uniform float uT,uD,uOn,uHas,uPx; uniform vec3 uC[4]; out vec4 o;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(p);p=p*2.05+3.;a*=.5;}return v;}
// The engraving stands at the right. Past its left edge the land carries on, mirrored.
vec4 plate(vec2 p){
  float asp=uR.x/uR.y,H=asp>1.?min(1.04,.60+asp*.22):.95*asp*1.05,W=H*1.5;
  vec2 u=vec2((p.x-(asp-W*(asp>1.?1.:1.04)))/W,p.y/H);
  if(u.y>1.)return vec4(0.);
  float k=mod(u.x,2.);u.x=u.x<0.?abs(u.x):u.x;
  vec4 c=texture(uS,vec2(u.x,u.y));if(u.x>1.)c=vec4(0.);
  return c*uHas;
}
float dotAt(vec2 p,float ang,float cell,float v,float soft){
  mat2 m=mat2(cos(ang),-sin(ang),sin(ang),cos(ang));vec2 q=m*p/cell;vec2 f=fract(q)-.5;
  float r=sqrt(clamp(v,0.,1.))*.72;return smoothstep(r+soft,r-soft,length(f));
}
float cloud(vec2 p){
  vec2 q=vec2(p.x*1.25-uT*.010,p.y*3.4);float c=fbm(q+fbm(q*1.7)*.7);
  return smoothstep(.50,.72,c)*smoothstep(.30,.55,p.y)*smoothstep(1.05,.80,p.y);
}
float bird(vec2 p,vec2 at,float s,float t){
  vec2 q=(p-at)/s;q.x=abs(q.x);float w=.30*sin(t)*q.x+.55*q.x*(1.-q.x)*1.4;
  return smoothstep(.10,.03,abs(q.y-w)*(1.+q.x*1.2))*step(q.x,1.)*smoothstep(1.05,.8,q.x);
}
void main(){
  vec2 p=gl_FragCoord.xy/uR.y;float asp=uR.x/uR.y;
  float cell=.0108*uD*(asp<1.?.72:1.),soft=clamp(1.1/(cell*uR.y),.04,.35);
  vec4 pl=plate(p);
  float solid=smoothstep(.35,.65,pl.a);
  float ink=1.-dot(pl.rgb,vec3(.3,.59,.11))/1.;
  vec2 m=vec2(uM.x*asp,uM.y);float near=uOn*exp(-dot(p-m,p-m)*16.);
  // Sky ink: deep at the top, gone at the horizon, broken by clouds.
  float sky=pow(smoothstep(.12,1.10,p.y),1.25)*.86+.05;
  float cl=cloud(p);sky*=1.-cl*.92;sky+=near*.16;
  vec2 sun=vec2(asp>1.?asp*.60:asp*.42,.60+.035*sin(uT*.09));float ds=length(p-sun),R=asp>1.?.135:.10;
  float disc=smoothstep(R+.0015,R-.0015,ds);
  sky*=1.-smoothstep(R*2.1,R*1.02,ds)*.85;
  // Rays turn slowly, as thin wedges.
  float a=atan(p.y-sun.y,p.x-sun.x)+uT*.012;
  float ray=smoothstep(.55,.75,abs(fract(a*18./6.2831)-.5)*2.)*smoothstep(R*1.16,R*1.22,ds)*smoothstep(R*2.9,R*1.2,ds);
  float A=dotAt(p+vec2(.0011,-.0007),.30,cell,sky,soft);
  // Sun ink: a solid disc, its rays, and dots that warm the land.
  float glow=.42*smoothstep(R*4.2,R,ds)*(1.-disc);
  float B=max(disc*(1.-.0*cl),dotAt(p-vec2(.0012,.0006),1.05,cell,max(glow*(1.-cl*.6),ray*.62),soft));
  // Lines cut the lower half of the sun, like an old print.
  float cut=smoothstep(.0,-R,p.y-sun.y);B=max(B*(1.-disc),disc*smoothstep(cut*.92-.12,cut*.92+.02,fract((p.y-sun.y)*62.)+.10));
  A*=1.-disc;
  // On the building both inks lie in the shadows only.
  float land=dotAt(p+vec2(.0015,0.),.30,cell*.62,smoothstep(.30,.95,ink)*.55,soft*1.5);
  A=mix(A,land*.75,solid);
  B=mix(B,dotAt(p,1.05,cell*.62,.17+.18*smoothstep(.5,.0,p.y),soft*1.5)*.75,solid);
  // Dark ink: the engraving, a line around it, and the birds.
  float K=solid*smoothstep(.20,.80,ink);
  for(int i=0;i<9;i++){float f=float(i),r=h(vec2(f,3.)),r2=h(vec2(f,8.));
    float g=uT*(.012+.002*r)+.31;vec2 at=vec2(mod(g*asp*1.1+r*.22+(i>5?.45:0.),1.2)*asp-.1*asp,.62+.13*r2+.02*sin(uT*.5+f)+(i>5?.10:0.));
    K=max(K,bird(p,at,.0105+.006*r2,uT*(5.+r*2.)+f*2.)*(1.-solid));}
  // Paper: fibres, a soft fold of light, and ink that never lies quite flat.
  float fib=n(p*vec2(260.,700.))*.5+n(p*vec2(900.,240.))*.5,big=n(p*5.);
  float dark=step(dot(uC[0],vec3(.33)),.2);
  vec3 c=uC[0]*(.965+.05*fib+.03*big);
  float press=.86+.20*n(p*340.)*(.7+.6*n(p*9.));
  if(dark<.5){
    c*=mix(vec3(1.),uC[2]*1.03,A*press*.96);
    c*=mix(vec3(1.),uC[3]*1.03,B*press*.96);
    c*=mix(vec3(1.),uC[1]*1.05,K*min(1.,press+.08));
  } else {
    c=mix(c,uC[2],A*press*.9);c=mix(c,uC[3],B*press*.95);c=mix(c,mix(uC[0]*.7,c,.25),solid);
    c=mix(c,uC[1],solid*(1.-smoothstep(.20,.80,ink))*.92+K*(1.-solid));
  }
  c*=1.02-.10*length(gl_FragCoord.xy/uR-.5);
  o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.);
}`;

function scene(gl: WebGL2RenderingContext, get: () => Options, poke: () => void): Scene {
  const print = program(gl, FULL, FRAG), tex = gl.createTexture();
  const thin = gl.getExtension("EXT_texture_filter_anisotropic");
  let shown = "", has = 0;
  const load = (src: string) => {
    shown = src;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (shown !== src || gl.isContextLost()) return;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (thin) gl.texParameterf(gl.TEXTURE_2D, thin.TEXTURE_MAX_ANISOTROPY_EXT, 8);
      has = 0.001;
      poke();
    };
    img.src = src;
  };
  return {
    draw({ time, dt, w, h, mx, my, on }) {
      const o = get(), src = o.image || `${PICTURES}${o.place}.webp`;
      if (src !== shown) load(src);
      if (has > 0) has = dt ? Math.min(1, has + 0.04) : 1;
      gl.viewport(0, 0, w, h);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      print({ uR: [w, h], uT: time, uD: o.dots, uM: [mx, my], uOn: on, uHas: has, uC: o.colors.flatMap(rgb) });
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
 * An old travel print that moves. A steel engraving stands in a sky made of printed dots, the sun climbs, clouds drift
 * through the screen and birds cross. Three inks, slightly out of line, on real looking paper. The dots swell near
 * the pointer. Before you ship, copy the four pictures to your own public folder and change `PICTURES`.
 */
export function EngravedPostcard({
  look = "marigold",
  colors,
  speed = 1,
  place = "ghats",
  image = "",
  dots = 1,
  children,
  className,
}: {
  /** A ready made set of colours. */
  look?: keyof typeof LOOKS;
  /** Your own colours as "#rrggbb", in the same order as the looks above. */
  colors?: string[];
  /** 1 is the natural pace. 0 holds still. */
  speed?: number;
  /** Which engraving to print. */
  place?: "ghats" | "temple" | "palace" | "monastery";
  /** Your own picture instead: a cut-out with a clear sky, standing at the right. */
  image?: string;
  /** Size of the printed dots. */
  dots?: number;
  children?: ReactNode;
  className?: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<ReturnType<typeof runStage> | null>(null);
  const palette = colors?.length === LOOKS[look].length ? colors : LOOKS[look];
  const live = useRef<Options>({ colors: palette, speed, place, image, dots });

  useEffect(() => {
    live.current = { colors: palette, speed, place, image, dots };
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
