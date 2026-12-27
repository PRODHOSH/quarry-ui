"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** High sky, low sky, sun, grass in light, grass in shade. */
const LOOKS = {
  golden: ["#7fa3b8", "#ffd9a0", "#fff1c4", "#e0a83e", "#2c2a12"],
  spring: ["#6fb1df", "#dff1ea", "#fffbe6", "#a8cf4a", "#14351c"],
  moonlit: ["#060b1c", "#24406b", "#dfeaff", "#6d93b8", "#050a14"],
  crimson: ["#5a2747", "#ff9d6b", "#ffe0a8", "#e2543b", "#2a0a16"],
};

type Options = { colors: string[]; speed: number; wind: number };

const BLADES = 84000, SEG = 6;
const BLADE = `
uniform float uT,uW,uAsp,uOn; uniform vec2 uM; out float vY,vZ,vG,vR; out vec2 vN; flat out float vHead;
float h(float n){return fract(sin(n*12.9898)*43758.5453);}
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
void main(){
  float i=float(gl_InstanceID)+1.;
  // More blades close to the camera, thinning into the distance.
  float k=(i-.5)/${BLADES}.; float z=mix(1.35,19.,pow(k,1.75));
  float x=(h(i)*2.-1.)*(z*.62*uAsp+.8);
  float hill=.32*n(vec2(x*.12,z*.14))+.035*z;
  float tall=(.42+.42*h(i+.3))*(.75+.6*n(vec2(x*.5,z*.45)));
  float head=step(.86,h(i+.6)); tall*=1.+.28*head;
  int q=gl_VertexID; float t=float(q/2)/${SEG}.,s=float(q%2)*2.-1.;
  // Gusts travel over the field, and every blade also shivers.
  float gust=n(vec2(x*.32-uT*.75,z*.26+uT*.22)); gust=smoothstep(.32,.95,gust);
  float lean=(h(i+.1)-.5)*.75+uW*(.16+1.05*gust+.07*sin(uT*(2.2+h(i)*2.)+i)*(.4+gust));
  float px=(uM.x-.5)*2.*z*.62*uAsp, dx=x-px;
  lean+=uOn*sign(dx)*.9*exp(-dx*dx*3./(z*.35))*smoothstep(5.,1.5,z)*smoothstep(.75,.2,uM.y);
  float a=lean*t*1.15;
  vec2 c=vec2(sin(a),cos(a*.95))*t*tall;
  float wd=(.0038+.0034*h(i+.8))*(1.-pow(t,1.6)*.93)*(1.+z*.09);
  if(head>.5){float e=smoothstep(.74,.80,t)*smoothstep(1.02,.93,t);wd=wd*.45+e*.0125;}
  float turn=.55+.45*h(i+.9);
  c.x+=s*wd*turn; c.y+=s*wd*lean*-.35;
  vec3 p=vec3(x+c.x,hill+c.y-1.20,-z);
  vec4 g=vec4(p.x*1.62/uAsp,p.y*1.62-.10*z*0.,.0,z); g.z=(z*1.02-1.)/1.; g.z=(1.-1.2/z)*z*.98;
  gl_Position=g;
  vY=t; vZ=z; vG=gust; vR=h(i+.45); vN=vec2(s,lean); vHead=head;
}`;
const BLADE_FRAG = `
in float vY,vZ,vG,vR; in vec2 vN; flat in float vHead; uniform vec3 uC[5]; uniform vec2 uR; out vec4 o;
void main(){
  vec2 u=gl_FragCoord.xy/uR; float asp=uR.x/uR.y;
  float sun=exp(-pow(length((u-vec2(.68,.60))*vec2(asp,1.)),2.)*2.6);
  vec3 shade=uC[4]*(.4+.7*vR),lit=mix(uC[3],uC[2]*uC[3]*1.2,vR*vR*.7)*(.55+.6*vR);
  float thr=smoothstep(.25,1.,vY)*(.30+.95*sun)+.22*vG*vY;
  vec3 c=mix(shade,lit,clamp(smoothstep(.25,1.,vY)*.30+thr*.62,0.,1.));
  c+=uC[2]*lit*thr*(.55+1.3*sun);
  c+=uC[2]*.20*vG*pow(vY,2.)*smoothstep(-.2,1.,vN.x)*(.3+sun);
  // A pale rib runs up the middle of each blade.
  c*=.90+.22*smoothstep(.45,.0,abs(vN.x));
  if(vHead>.5)c+=uC[2]*uC[3]*.45*smoothstep(.72,.85,vY)*(.4+1.4*sun);
  // Dust and distance.
  float far=1.-exp(-max(0.,vZ-2.2)*.125);
  vec3 air=mix(uC[1],uC[2],sun*.8);
  c=mix(c,air*.92,far*.88);
  // The nearest stems fall into shadow and frame the view.
  c*=mix(.30,1.,smoothstep(1.3,3.4,vZ));
  c=c/(1.+c*.18);
  o=vec4(pow(c,vec3(1./2.2)),1.);
}`;
const SKY = `
uniform vec2 uR; uniform float uT; uniform vec3 uC[5]; out vec4 o;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p=p*2.05+5.;a*=.5;}return v;}
void main(){
  vec2 u=gl_FragCoord.xy/uR;float asp=uR.x/uR.y;vec2 s=(u-vec2(.68,.60))*vec2(asp,1.);float d=length(s);
  vec3 c=mix(uC[1],uC[0],smoothstep(.42,1.05,u.y));
  c=mix(c,uC[2],.95*exp(-d*d*5.));
  float w=fbm(vec2(u.x*asp*1.1+uT*.008,u.y*5.));c=mix(c,mix(uC[1],uC[2],.5)*1.04,.42*smoothstep(.45,.8,w)*smoothstep(.45,.7,u.y));
  c+=uC[2]*smoothstep(.050,.046,d)*1.3+uC[2]*.35*exp(-d*7.);
  // Two rows of hills in the haze.
  float a=.50+.050*fbm(vec2(u.x*asp*1.3,1.)),b=.475+.045*fbm(vec2(u.x*asp*2.2+4.,3.));
  vec3 haze=mix(uC[1],uC[2],exp(-d*d*4.));
  c=mix(c,mix(haze,uC[4],.20),smoothstep(a+.002,a-.002,u.y));
  c=mix(c,mix(haze,uC[4],.36),smoothstep(b+.002,b-.002,u.y));
  c=c/(1.+c*.12);
  o=vec4(pow(c,vec3(1./2.2))+(h(gl_FragCoord.xy)-.5)/150.,1.);
}`;

function scene(gl: WebGL2RenderingContext, get: () => Options): Scene {
  const sky = program(gl, FULL, SKY), grass = program(gl, BLADE, BLADE_FRAG);
  return {
    draw({ time, w, h, mx, my, on }) {
      const o = get(), all = { uR: [w, h], uT: time, uW: o.wind, uAsp: w / h, uM: [mx, my], uOn: on, uC: o.colors.flatMap(rgb) };
      gl.viewport(0, 0, w, h);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.disable(gl.DEPTH_TEST);
      sky(all);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.DEPTH_TEST);
      grass(all);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, SEG * 2 + 2, w < 900 ? BLADES : BLADES);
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
 * A field of tall grass with the sun behind it. Eighty thousand blades bend on their own, and gusts cross the
 * field as moving waves. The light comes through each blade, so it glows where it is thin. The pointer parts the
 * grass.
 */
export function TallGrass({
  look = "golden",
  colors,
  speed = 1,
  wind = 1,
  children,
  className,
}: {
  /** A ready made set of colours. */
  look?: keyof typeof LOOKS;
  /** Your own colours as "#rrggbb", in the same order as the looks above. */
  colors?: string[];
  /** 1 is the natural pace. 0 holds still. */
  speed?: number;
  /** Strength of the gusts. */
  wind?: number;
  children?: ReactNode;
  className?: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<ReturnType<typeof runStage> | null>(null);
  const palette = colors?.length === LOOKS[look].length ? colors : LOOKS[look];
  const live = useRef<Options>({ colors: palette, speed, wind });

  useEffect(() => {
    live.current = { colors: palette, speed, wind };
    stage.current?.poke();
  });

  useEffect(() => {
    const s = runStage(host.current!, canvas.current!, () => live.current.speed, 1, (gl) => scene(gl, () => live.current));
    stage.current = s;
    return s.stop;
  }, []);

  return (
    <div ref={host} style={{ backgroundColor: palette[1] }} className={cn("relative isolate h-full min-h-[24rem] w-full overflow-hidden", className)}>
      <canvas ref={canvas} aria-hidden className="absolute inset-0 size-full" />
      {children && <div className="pointer-events-none relative z-10 h-full min-h-[inherit]">{children}</div>}
    </div>
  );
}
