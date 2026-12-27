"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Evening outside, mist on the glass, and three lights. */
const LOOKS = {
  city: ["#0a1222", "#8fa0b8", "#ffb45c", "#ff5b4a", "#6fd0ff"],
  dusk: ["#2a2140", "#c8a7b8", "#ffd08a", "#ff7a6b", "#b79cff"],
  forest: ["#0b1a16", "#9db8a8", "#ffe0a0", "#a8e07a", "#6fc7b0"],
  morning: ["#7f93a5", "#dfe7ec", "#fff0cf", "#ffd3a8", "#bfe0f5"],
};

type Options = { colors: string[]; speed: number; rain: number; mist: number };

const WIPE = `
uniform sampler2D uS; uniform vec2 uR,uA,uB; uniform float uDt,uOn; out vec4 o;
void main(){
  vec2 u=gl_FragCoord.xy/uR; float a=uR.x/uR.y; float c=texture(uS,u).r; vec2 p=vec2(u.x*a,u.y);
  vec2 d=uB-uA;float k=clamp(dot(p-uA,d)/max(dot(d,d),1e-7),0.,1.);float r=length(p-uA-d*k);
  c=max(c-uDt*.075,0.);
  c=max(c,uOn*smoothstep(.052,.030,r));
  o=vec4(c,0.,0.,1.);
}`;
const VIEW = `
uniform sampler2D uS; uniform vec2 uR; uniform float uT,uN,uF; uniform vec3 uC[5]; out vec4 o;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float h1(float n){return fract(sin(n*91.345)*47453.5);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
// The city, out of focus. b is how blurred the edges of the lights are.
vec3 city(vec2 p,float b){
  vec3 c=uC[0]*(.55+.75*smoothstep(.6,-.35,p.y));
  c+=(uC[2]*.09+uC[4]*.03)*exp(-pow((p.y+.12)*3.2,2.));
  // Dark blocks of buildings.
  float bl=n(vec2(floor(p.x*4.5+20.),3.))*.45-.02;c*=1.-.35*smoothstep(.05+b,-.05-b,p.y-bl);
  for(int i=0;i<56;i++){
    float f=float(i),r=h1(f+1.),r2=h1(f*2.3+4.),r3=h1(f*5.1+7.);
    vec2 at=vec2((r-.5)*2.5,-.30+.62*r2*r2+.05*sin(f));
    // A few are cars, moving slowly.
    if(i%7==0){at.y=-.31+.03*r2;at.x=mod(at.x+uT*(.018+.02*r3)*(r2>.5?1.:-1.)+1.3,2.6)-1.3;}
    float R=.022+.036*r3;float d=length(p-at);
    if(d>R+b*2.+.01)continue;
    vec3 k=i%7==0?(r2>.5?uC[3]:uC[2]):r3<.50?uC[2]:r3<.72?uC[3]*.9:uC[4];
    float e=.0025+b;float disc=smoothstep(R+e,R-e,d);float rim=smoothstep(R*.62,R,d)*.45+.62;
    c+=k*disc*mix(rim,.8,min(1.,b*20.))*(.55+.75*r)*(R*R/((R+b*.5)*(R+b*.5)))*(.92+.08*sin(uT*(.6+r)+f));
  }
  return c;
}
// Water on the glass: xy bends the view, z is how much water, w is the clear track it leaves.
vec4 water(vec2 p){
  vec4 w=vec4(0.);
  // Drops that hold on, in three sizes.
  for(int l=0;l<3;l++){
    float s=l==0?17.:l==1?34.:62.;vec2 g=p*s+float(l)*7.3,id=floor(g),f=fract(g)-.5;float r=h(id+float(l)*13.);
    if(r>(l==0?.20:l==1?.34:.42)*(.35+.65*min(1.4,uN)))continue;
    vec2 at=(vec2(h(id+3.),h(id+7.))-.5)*.46;float life=fract(uT*.018*(.5+r*3.)+h(id+11.));
    float R=(.12+.24*h(id+5.))*smoothstep(0.,.25,life)*smoothstep(1.,.93,life);
    vec2 d=f-at;d.y*=.88;d.x*=1.+.35*(h(id+9.)-.5);float q=length(d+.05*vec2(n(g*3.)-.5,n(g*3.+4.)-.5))/max(R,.001);
    if(q<1.){float m=smoothstep(1.,.78,q);w.xy+=d/max(R,.001)*q*m;w.z=max(w.z,m);}
  }
  // Drops that run. Each one sticks, slips, and leaves beads behind it.
  for(int l=0;l<2;l++){
    float s=l==0?8.5:13.;float x=p.x*s+float(l)*3.7,id=floor(x),r=h1(id+float(l)*41.);
    if(r>.50*uN)continue;
    float sp=.055+.06*h1(id+5.),t=uT*sp+r*17.;float lap=floor(t),ph=fract(t);
    float r2=h1(id*3.+lap*7.+float(l));
    float fall=ph+.045*sin(ph*31.+r2*6.)+.02*sin(ph*67.);
    float y=.62-fall*1.32;
    float path=(r2-.5)*.42+.10*sin(p.y*13.+r2*20.)+.05*sin(p.y*31.+r2*9.);
    float dx=(fract(x)-.5-path)/s,dy=p.y-y;
    float R=(.0105+.006*r2);vec2 d=vec2(dx,dy);d.y*=dy>0.?.62:1.;
    float q=length(d)/R;
    if(q<1.){float m=smoothstep(1.,.80,q);w.xy=mix(w.xy,d/R*q,m);w.z=max(w.z,m);}
    if(dy>0.){
      float age=dy/1.2;float tr=smoothstep(R*.80,R*.45,abs(dx))*smoothstep(.75,.05,age);w.w=max(w.w,tr);
      float by=p.y*46.,bi=floor(by);vec2 b=vec2(dx+(h(vec2(bi,id))-.5)*R*.5,(fract(by)-.5)/46.);float br=R*(.22+.26*h(vec2(id,bi)))*smoothstep(.6,.0,age);
      float bq=length(b)/max(br,1e-4);if(bq<1.&&dy>R*1.4){float m=smoothstep(1.,.7,bq);w.xy=mix(w.xy,b/br*bq,m);w.z=max(w.z,m);}
    }
  }
  return w;
}
void main(){
  vec2 u=gl_FragCoord.xy/uR;float asp=uR.x/uR.y;vec2 p=(gl_FragCoord.xy-.5*uR)/uR.y;
  float wipe=texture(uS,u).r;
  vec4 w=water(p);
  // Mist is thicker low down and at the edges, and thin where warm air reaches the glass.
  float m=.80+.30*(n(p*2.3+3.)-.5)+.14*(n(p*7.)-.5)+.20*smoothstep(.15,-.5,p.y);
  float edge=n(p*vec2(60.,60.))*.10;
  m*=1.-smoothstep(.12,.75,wipe+edge*step(.05,wipe));
  m*=1.-w.w*.88;
  m=clamp(m*uF,0.,1.);
  float grain=n(p*uR.y*.32);
  float blur=mix(.004,.050,m);
  vec3 c=city(p+(vec2(grain,n(p*uR.y*.32+9.))-.5)*.006*m,blur);
  vec3 milk=uC[1]*(.085+.10*smoothstep(-.5,.45,p.y))+uC[2]*.022*exp(-pow((p.y+.15)*2.5,2.));
  c=mix(c,c*.84+milk*(.88+.24*grain),m*.82);
  // Water pushed aside gathers along the edge of the wipe.
  float lip=smoothstep(.02,.20,wipe)*smoothstep(.55,.25,wipe);c+=uC[1]*lip*.035*uF;
  if(w.z>.01){
    // Each drop is a small lens and shows the street upside down.
    vec3 k=city(-w.xy*vec2(.62,.42)+p*.35+vec2(0.,-.04),.012)*1.25;
    float r=length(w.xy);
    k*=1.-.62*smoothstep(.55,1.,r);
    k+=uC[1]*.55*smoothstep(.30,.0,length(w.xy-vec2(-.32,.46)))*.55;
    k+=uC[2]*.10*smoothstep(.55,.95,-w.xy.y);
    c=mix(c,k,smoothstep(.0,.55,w.z));
  }
  c*=1.-.32*dot(p*vec2(.62,1.),p);
  c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14)*1.04;
  o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2))+(h(gl_FragCoord.xy)-.5)/140.,1.);
}`;

function scene(gl: WebGL2RenderingContext, get: () => Options): Scene {
  const wipe = program(gl, FULL, WIPE), view = program(gl, FULL, VIEW);
  const fbo = [gl.createFramebuffer(), gl.createFramebuffer()], H = 400;
  let tex: WebGLTexture[] = [], W = 0, at = 0, px = 0, py = 0;
  return {
    size(w, h) {
      W = Math.round((H * w) / h);
      tex.forEach((t) => gl.deleteTexture(t));
      tex = fbo.map((f) => {
        const t = gl.createTexture()!;
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
        gl.bindFramebuffer(gl.FRAMEBUFFER, f);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        return t;
      });
    },
    draw({ time, dt, w, h, mx, my, on }) {
      const o = get(), x = (mx * w) / h;
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo[1 - at]);
      gl.viewport(0, 0, W, H);
      gl.bindTexture(gl.TEXTURE_2D, tex[at]);
      wipe({ uR: [W, H], uA: [px, py], uB: [x, my], uDt: dt, uOn: on > 0.35 && Math.hypot(x - px, my - py) > 0.0004 ? 1 : 0 });
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      at = 1 - at;
      px = x;
      py = my;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, w, h);
      gl.bindTexture(gl.TEXTURE_2D, tex[at]);
      view({ uR: [w, h], uT: time, uN: o.rain, uF: o.mist, uC: o.colors.flatMap(rgb) });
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
 * A steamed up window on a rainy evening, with the lights of a city out of focus behind it. Drops gather, slip and
 * leave clear tracks. Move the pointer to wipe the glass with a finger. The mist slowly comes back.
 */
export function FoggedWindow({
  look = "city",
  colors,
  speed = 1,
  rain = 1,
  mist = 1,
  children,
  className,
}: {
  /** A ready made set of colours. */
  look?: keyof typeof LOOKS;
  /** Your own colours as "#rrggbb", in the same order as the looks above. */
  colors?: string[];
  /** 1 is the natural pace. 0 holds still. */
  speed?: number;
  /** How many drops run down the glass. */
  rain?: number;
  /** How fogged the glass is. */
  mist?: number;
  children?: ReactNode;
  className?: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<ReturnType<typeof runStage> | null>(null);
  const palette = colors?.length === LOOKS[look].length ? colors : LOOKS[look];
  const live = useRef<Options>({ colors: palette, speed, rain, mist });

  useEffect(() => {
    live.current = { colors: palette, speed, rain, mist };
    stage.current?.poke();
  });

  useEffect(() => {
    const s = runStage(host.current!, canvas.current!, () => live.current.speed, 0.85, (gl) => scene(gl, () => live.current));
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
