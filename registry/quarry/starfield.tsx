"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

type Options = { color: string; sky: string; density: number; speed: number; twinkle: number; galaxy: number; interaction: "off" | "parallax"; shooting: boolean };

const TURN = `
uniform float uT,uAsp,uSpin;uniform vec2 uLook;
const vec3 POLE=vec3(.566,.820,-.085);const float ZOOM=1.25;
float h1(float n){return fract(sin(n*91.345)*47453.5);}
mat3 aim(){
  // The sky turns around the pole of the Milky Way, so the band never leaves the page.
  float a=uSpin,c=cos(a),s=sin(a);vec3 k=POLE;
  mat3 q=mat3(0.,k.z,-k.y,-k.z,0.,k.x,k.y,-k.x,0.);mat3 r=mat3(1.)+s*q+(1.-c)*q*q;
  float y=uLook.x*.05,p=uLook.y*.04+.10;
  return mat3(cos(y),0.,-sin(y),0.,1.,0.,sin(y),0.,cos(y))*mat3(1.,0.,0.,0.,cos(p),sin(p),0.,-sin(p),cos(p))*r;
}`;

/** Real skies have a few bright stars and thousands of faint ones, coloured by their heat. */
const STAR = `${TURN}
uniform float uH,uTw,uBand;uniform vec3 uTint;out vec3 vC;out float vB;
void main(){
  float i=float(gl_VertexID)+1.;
  float z=h1(i)*2.-1.,a=h1(i+.37)*6.2831;vec3 d=vec3(sqrt(1.-z*z)*vec2(cos(a),sin(a)),z);
  bool band=h1(i+.11)<uBand*.72;
  if(band){float w=(h1(i+.7)+h1(i+.9)+h1(i+.5)-1.5)*.34;d=normalize(d-POLE*dot(d,POLE)+POLE*w);}
  vec3 v=aim()*d;
  float m=pow(h1(i+.23),band?60.:22.);
  float tw=1.-uTw*.55*(.5+.5*sin(uT*(1.1+3.*h1(i+.6))+i))*(.35+.65*sqrt(m));
  float t=h1(i+.81);
  vec3 k=t<.18?vec3(1.,.70,.46):t<.42?vec3(1.,.90,.74):t<.72?vec3(1.):vec3(.70,.82,1.);
  vC=mix(vec3(1.),k,.35+.6*sqrt(m))*uTint;
  float s=uH*(.00118+.0036*m);vB=m;
  float lum=(.16+.55*pow(h1(i+.42),2.)+2.2*m)*tw;
  // Below a pixel a star gets dimmer, not smaller, so nothing flickers as the sky turns.
  float px=max(s,1.5);lum*=min(1.,s*s/(px*px)*1.7);
  vC*=lum;gl_PointSize=px*(m>.30?9.:2.6);
  gl_Position=v.z>.05?vec4(v.x*2.*ZOOM/uAsp,v.y*2.*ZOOM,0.,v.z):vec4(2.,2.,0.,1.);
}`;
const STAR_FRAG = `in vec3 vC;in float vB;out vec4 o;void main(){
  vec2 p=gl_PointCoord*2.-1.;float r=length(p),a;
  if(vB>.30){float k=r*9.;a=exp(-k*k*.55)+.085*exp(-k*.62)+.20*(exp(-abs(p.x)*62.)*exp(-abs(p.y)*4.6)+exp(-abs(p.y)*62.)*exp(-abs(p.x)*4.6));a*=smoothstep(1.,.6,r);}
  else{float k=r*2.6;a=exp(-k*k*.75)*smoothstep(1.,.7,r);}
  o=vec4(vC*a,1.);}`;

const SKY = `${TURN}
uniform vec2 uR;uniform vec3 uSky,uTint;uniform float uGal;out vec4 o;
float h(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float v=0.,a=.5;for(int i=0;i<6;i++){v+=a*n(p);p=p*2.04+vec3(3.1,1.7,5.3);a*=.5;}return v;}
void main(){
  vec2 u=gl_FragCoord.xy/uR;vec3 v=normalize(vec3((u-.5)*vec2(uAsp,1.)/ZOOM,1.));
  vec3 d=transpose(aim())*v;float b=dot(d,POLE);
  // The band: warm in the core, blue at the edges, torn by lanes of dust.
  vec3 q=d*3.1;float wide=fbm(q*1.1+4.);
  float core=exp(-pow((b+.05*(wide-.5))*7.2,2.)),halo=exp(-pow(b*2.4,2.));
  float bulge=exp(-pow(length(v-normalize(vec3(.26,-.10,1.)))*1.75,2.));
  float dust=fbm(q*3.1+fbm(q*3.3)*1.5);
  float lane=smoothstep(.47,.66,dust+.20*exp(-pow((b+.02)*11.,2.))-.03);
  float cloud=.40+.9*smoothstep(.30,.72,fbm(q*2.6+9.));
  float fine=.50+.55*n(d*150.)*n(d*70.)+.95*pow(fbm(q*13.),1.6)*1.5;
  vec3 c=uSky*(.85+.55*smoothstep(1.,.0,u.y));
  vec3 glow=vec3(.30,.42,.85)*halo*halo*.020+mix(vec3(.46,.58,1.),vec3(1.,.72,.46),bulge)*core*cloud*fine*(.075+.34*bulge);
  glow*=1.-lane*.96*smoothstep(.02,.30,core+halo*.3);
  glow*=.35+glow*7.;
  // Faint red clouds where stars are being born.
  float neb=smoothstep(.66,.84,fbm(q*3.3+21.))*core;glow+=vec3(.95,.26,.40)*neb*.075*(1.-lane);
  c+=glow*uGal*mix(vec3(1.),uTint,.6);
  // Air glow close to the horizon.
  c+=mix(uSky*2.,vec3(.03,.05,.09),.3)*exp(-u.y*4.2)*.45;
  c=c/(1.+c*.35);
  c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)*.0016;
  o=vec4(pow(max(c,0.),vec3(1./2.2)),1.);
}`;

/** A shooting star: a thin line that is brightest at its head. */
const METEOR = `uniform vec4 uM;uniform vec2 uR;uniform float uL;out vec2 vP;void main(){int k=gl_VertexID;float e=(k==1||k==2||k==4)?1.:0.,s=(k==2||k==4||k==5)?1.:-1.;
  vec2 a=uM.xy*uR,d=normalize(uM.zw*uR);vec2 p=a-d*(1.-e)*uL*uR.y*.30+vec2(-d.y,d.x)*s*uR.y*.0035;vP=vec2(e,s);gl_Position=vec4(p/uR*2.-1.,0.,1.);}`;
const METEOR_FRAG = `in vec2 vP;uniform vec3 uTint;uniform float uL;out vec4 o;void main(){float a=pow(vP.x,2.6)*exp(-vP.y*vP.y*mix(26.,7.,pow(vP.x,8.)))*smoothstep(1.,.985,vP.x);o=vec4(mix(vec3(.55,.80,1.),vec3(1.),vP.x)*uTint*a*uL,1.);}`;

function scene(gl: WebGL2RenderingContext, host: HTMLElement, get: () => Options): Scene {
  const sky = program(gl, FULL, SKY), star = program(gl, STAR, STAR_FRAG), meteor = program(gl, METEOR, METEOR_FRAG);
  gl.blendFunc(gl.ONE, gl.ONE);
  let spin = 0.35, seen = "", tint = [1, 1, 1], night = [0, 0, 0];
  let next = 4, m = { x: 0, y: 0, vx: 0, vy: 0, life: 0 };
  return {
    draw({ time, dt, w, h, mx, my, on }) {
      const o = get();
      if (seen !== o.color + o.sky) {
        seen = o.color + o.sky;
        tint = toLinear(host, o.color);
        night = toLinear(host, o.sky);
      }
      spin += dt * 0.0065;
      const k = o.interaction === "off" ? 0 : on;
      const all = { uR: [w, h], uT: time, uAsp: w / h, uSpin: spin, uLook: [(mx - 0.5) * 2 * k, (my - 0.5) * -2 * k], uH: h, uTw: o.twinkle, uBand: Math.min(1, o.galaxy), uGal: o.galaxy, uSky: night, uTint: tint };
      gl.viewport(0, 0, w, h);
      gl.disable(gl.BLEND);
      sky(all);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.BLEND);
      star(all);
      gl.drawArrays(gl.POINTS, 0, Math.min(140000, Math.round(60000 * o.density)));
      if (!o.shooting || !dt) return;
      next -= dt;
      if (next < 0) {
        const left = Math.random() < 0.5;
        next = 6 + Math.random() * 9;
        m = { x: left ? 0.1 + Math.random() * 0.4 : 0.5 + Math.random() * 0.4, y: 0.65 + Math.random() * 0.3, vx: (left ? 1 : -1) * (0.3 + Math.random() * 0.15), vy: -(0.22 + Math.random() * 0.16), life: 1 };
      }
      if (m.life > 0) {
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        m.life -= dt * 1.1;
        meteor({ uR: [w, h], uM: [m.x, m.y, m.vx, m.vy], uL: Math.max(0, Math.sin(Math.PI * Math.max(0, m.life))), uTint: tint });
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      }
    },
  };
}

/** Any CSS colour, including oklch and var(--token), as linear light. */
function toLinear(host: HTMLElement, css: string) {
  const probe = document.createElement("span");
  probe.style.color = css;
  host.appendChild(probe);
  const c = document.createElement("canvas");
  c.width = c.height = 1;
  const x = c.getContext("2d", { willReadFrequently: true })!;
  x.fillStyle = getComputedStyle(probe).color;
  probe.remove();
  x.fillRect(0, 0, 1, 1);
  return [...x.getImageData(0, 0, 1, 1).data].slice(0, 3).map((v) => Math.pow(v / 255, 2.2));
}

/* The stage: sizes the canvas, follows the pointer, rests off screen, and draws fewer pixels on slow devices. */
type Frame = { time: number; dt: number; w: number; h: number; mx: number; my: number; on: number };
type Scene = { draw: (f: Frame) => void; size?: (w: number, h: number) => void };
type Value = number | number[];

const FULL = "void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.-1.,0.,1.);}";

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
 * The night sky far from any city. Tens of thousands of stars with real colours and brightness, the Milky Way
 * torn by lanes of dust, and now and then a shooting star. It turns as slowly as the sky does, and the
 * pointer lets you look around a little.
 */
export function Starfield({
  color = "#ffffff",
  sky = "#04060e",
  density = 1,
  speed = 1,
  twinkle = 0.5,
  galaxy = 1,
  interaction = "parallax",
  shooting = true,
  children,
  className,
}: {
  /** Tint of the starlight. White keeps the natural star colours. */
  color?: string;
  /** Colour of the empty sky. */
  sky?: string;
  /** How many stars, around 1. */
  density?: number;
  /** How fast the sky turns. 0 freezes it. */
  speed?: number;
  /** How much the stars twinkle, from 0 to 1. */
  twinkle?: number;
  /** Strength of the Milky Way. 0 leaves only stars. */
  galaxy?: number;
  interaction?: "off" | "parallax";
  /** An occasional shooting star. */
  shooting?: boolean;
  children?: ReactNode;
  className?: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<ReturnType<typeof runStage> | null>(null);
  const live = useRef<Options>({ color, sky, density, speed, twinkle, galaxy, interaction, shooting });

  useEffect(() => {
    live.current = { color, sky, density, speed, twinkle, galaxy, interaction, shooting };
    stage.current?.poke();
  });

  useEffect(() => {
    const el = host.current!;
    const s = runStage(el, canvas.current!, () => live.current.speed, 1, (gl) => scene(gl, el, () => live.current));
    stage.current = s;
    return s.stop;
  }, []);

  return (
    <div ref={host} style={{ backgroundColor: sky }} className={cn("relative isolate h-full min-h-[24rem] w-full overflow-hidden text-white", className)}>
      <canvas ref={canvas} className="absolute inset-0 size-full" aria-hidden />
      {children && <div className="pointer-events-none relative z-10 grid h-full min-h-[inherit] place-items-center">{children}</div>}
    </div>
  );
}
