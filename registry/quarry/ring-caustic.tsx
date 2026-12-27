"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Paper, metal, light. */
const LOOKS = {
  night: ["#15161c", "#c98f4e", "#ffc98a"],
  gold: ["#d9cbb6", "#d59a45", "#ffd9a0"],
  silver: ["#b9bfc6", "#aeb6c0", "#e6f0ff"],
  rose: ["#d8b7ad", "#c9745a", "#ffd2bd"],
};

type Options = { colors: string[]; speed: number; dispersion: number };

const RAYS = 14400;
const RAY_VERT = `
uniform float uA,uT,uSplit,uPx; out float vI; flat out vec3 vC;
const float N=${RAYS}.;
void main(){
  int id=gl_VertexID/6,k=gl_VertexID%6;
  float band=float(id%6)/5.;
  float s=(floor(float(id)/6.)+.5)/(N/6.)*2.-1.;
  vec2 d=vec2(cos(uA),sin(uA)),n0=vec2(-d.y,d.x);
  // Parallel light reaches the far wall of the ring at offset s and is thrown back across the paper.
  vec2 hit=d*sqrt(max(0.,1.-s*s))+n0*s;
  float a=atan(hit.y,hit.x);
  float bump=.018*sin(a*5.+uT*.21)+.011*sin(a*11.-uT*.17+1.)+.005*sin(a*23.+uT*.3);
  bump+=(band-.5)*.035*uSplit;
  vec2 n=-hit; n=mat2(cos(bump),sin(bump),-sin(bump),cos(bump))*n;
  vec2 r=reflect(d,n);
  float L=-2.*dot(hit,r);
  vec2 e=hit+r*max(L,.0);
  vec2 side=normalize(vec2(-r.y,r.x))*uPx;
  float u=(k==0||k==3||k==5)?0.:1.,v=(k==0||k==1||k==3)?-1.:1.;
  if(k==4){u=1.;v=1.;} if(k==5){u=0.;v=1.;} if(k==2){u=1.;v=1.;} if(k==1){u=1.;v=-1.;}
  vec2 p=mix(hit,e,u)+side*v;
  vI=mix(1.,.45,u)*sqrt(max(0.,1.-s*s));
  vC=clamp(vec3(1.5-abs(band*4.-.4),1.6-abs(band*4.-2.),1.5-abs(band*4.-3.6)),0.,2.);
  gl_Position=vec4(p/1.06,0.,1.);
}`;
const RAY_FRAG = `in float vI; flat in vec3 vC; out vec4 o; void main(){o=vec4(vC*vI*.016,1.);}`;
const VIEW = `
uniform vec2 uR,uM; uniform float uA,uT; uniform vec3 uC[3]; uniform sampler2D uL; out vec4 o;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
const float H=.17,W=.050;
float ring(vec3 p){vec2 q=vec2(length(p.xz)-1.-W,p.y-H);q=abs(q)-vec2(W-.034,H-.034);return length(max(q,0.))+min(max(q.x,q.y),0.)-.034;}
vec3 env(vec3 d,vec2 L){
  float up=d.y;
  vec3 c=mix(uC[0]*.55,uC[0]*.30+vec3(.02),smoothstep(-.05,.5,up));c+=uC[2]*smoothstep(.55,1.,up)*(.42+.35*sin(atan(d.x,d.z)*2.));
  float soft=smoothstep(.55,.95,dot(normalize(d),normalize(vec3(-L.x,.75,-L.y))));
  c+=uC[2]*soft*1.7*(.75+.25*sin(d.x*9.));
  c+=vec3(.5,.55,.62)*smoothstep(.1,.0,abs(up-.42))*.9*smoothstep(-.3,.8,d.x);
  c+=uC[2]*pow(max(0.,dot(normalize(d),normalize(vec3(-L.x,.42,-L.y)))),70.)*5.;
  return c;
}
vec3 paper(vec2 q,vec2 L,out float lit){
  float r=length(q);
  float inside=smoothstep(1.,.985,r);
  // Shadow of the wall: outside away from the lamp, inside along the wall nearest to it.
  float along=dot(q,L),across=abs(dot(q,vec2(-L.y,L.x)));
  float len=H*2.6;
  vec2 back=q-L*len; float shade=0.;
  for(int i=0;i<7;i++){float k=(float(i)+.5)/7.;float rr=length(q-L*len*k);shade=max(shade,smoothstep(.035+.05*k,.0,abs(rr-1.-W*.5)-W*.6)*(1.-k*.25));}
  float ao=1.-.55*exp(-abs(r-1.-W*.5)*9.);
  float g=n(q*90.)*.5+n(q*210.)*.5;
  float fib=n(vec2(q.x*30.+q.y*8.,q.y*260.));
  vec3 c=uC[0]*(.93+.10*g+.05*fib);
  lit=(1.-shade*.86);
  c*=(.14+.50*lit)*ao;
  c*=max(.35,1.12-.13*length(q-vec2(-.6,.4)));
  vec3 ca=texture(uL,q/1.06*.5+.5).rgb*inside;
  c+=ca*uC[2]*(.55+.6*uC[0])*2.6;
  // A little light escapes past the rim.
  c+=uC[2]*.05*exp(-max(0.,r-1.)*3.)*(1.-inside);
  return c;
}
vec3 shot(vec2 fc){
  vec2 uv=(fc-.5*uR)/uR.y;
  float wide=clamp(uR.x/uR.y,.5,2.2);
  vec2 shift=vec2(wide>1.?-.165*wide:.0,wide>1.?.05:.32);
  vec3 ro=vec3(-.55,2.35,2.75),ta=vec3(0.,.0,.0);
  vec3 f=normalize(ta-ro),rt=normalize(cross(f,vec3(0,1,0))),up=cross(rt,f);
  vec2 s=uv+shift;
  vec3 rd=normalize(f*1.65+rt*s.x+up*s.y);
  vec2 L=vec2(cos(uA),sin(uA));
  float t=max(0.,(ro.y-.4)/-rd.y),d; bool hit=false;
  for(int i=0;i<110;i++){vec3 p=ro+rd*t;d=ring(p);if(d<.0006+t*.0003){hit=true;break;}t+=d*.8;if(p.y<-.02)break;}
  vec3 c; float lit;
  float tp=-ro.y/rd.y;
  if(hit){
    vec3 p=ro+rd*t; vec2 e=vec2(.0025,0);
    vec3 N=normalize(vec3(ring(p+e.xyy)-ring(p-e.xyy),ring(p+e.yxy)-ring(p-e.yxy),ring(p+e.yyx)-ring(p-e.yyx)));
    float an=atan(p.z,p.x);
    N=normalize(N+vec3(0.,1.,0.)*(n(vec2(an*3.,p.y*150.))-.5)*.035);
    vec3 rf=reflect(rd,N);
    vec3 ev=env(rf,L);
    if(rf.y<0.){vec2 q=p.xz+rf.xz*min(4.,p.y/-rf.y);float l2;ev=paper(q,L,l2)*1.05;}
    float fr=pow(1.-max(0.,dot(-rd,N)),5.);
    vec3 F=mix(uC[1],vec3(1.),fr);
    c=ev*F;
    bool inner=dot(N.xz,p.xz)<-.3;
    if(inner){float lamp=max(0.,dot(normalize(p.xz),L));c+=uC[1]*uC[2]*(.15+1.1*lamp*lamp)*.8;}
    c*=.55+.45*smoothstep(0.,.12,p.y);
  } else c=paper((ro+rd*tp).xz,L,lit);
  return min(c*(1.-.28*dot(uv,uv)),6.);
}
void main(){
  vec3 c=vec3(0.);
  // Four samples a pixel, each toned first, so the rim stays clean.
  for(int i=0;i<4;i++){vec3 s=shot(gl_FragCoord.xy+vec2(float(i&1)-.5,float(i>>1)-.5)*.5+vec2(float(i>>1)-.5,.5-float(i&1))*.2);c+=s/(1.+dot(s,vec3(.3)));}
  c*=.25;c/=max(.2,1.-dot(c,vec3(.3)));
  c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);
  c=pow(clamp(c,0.,1.),vec3(1./2.2));
  o=vec4(c+(h(gl_FragCoord.xy)-.5)/200.,1.);
}`;

function scene(gl: WebGL2RenderingContext, get: () => Options): Scene {
  gl.getExtension("EXT_color_buffer_float");
  gl.getExtension("EXT_color_buffer_half_float");
  const rays = program(gl, RAY_VERT, RAY_FRAG), view = program(gl, FULL, VIEW);
  const SIZE = 1400;
  const tex = gl.createTexture(), fbo = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, SIZE, SIZE);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  gl.blendFunc(gl.ONE, gl.ONE);
  return {
    draw({ time, w, h, mx, my, on }) {
      const o = get();
      const angle = -2.05 + Math.sin(time * 0.07) * 0.45 + ((mx - 0.5) * 1.5 + (my - 0.5) * 0.6) * on;
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.viewport(0, 0, SIZE, SIZE);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      rays({ uA: angle, uT: time, uSplit: o.dispersion, uPx: 2.4 / SIZE });
      gl.drawArrays(gl.TRIANGLES, 0, RAYS * 6);
      gl.disable(gl.BLEND);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, w, h);
      view({ uR: [w, h], uA: angle, uT: time, uC: o.colors.flatMap(rgb) });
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
 * A polished ring lying on paper, with light folding into bright curves inside it. The curves are not
 * drawn: thousands of rays are bounced off the inside of the ring and added up, the way a real caustic
 * forms in a cup. The pointer moves the lamp.
 */
export function RingCaustic({
  look = "night",
  colors,
  speed = 1,
  dispersion = 1,
  children,
  className,
}: {
  /** A ready made set of colours. */
  look?: keyof typeof LOOKS;
  /** Your own colours as "#rrggbb", in the same order as the looks above. */
  colors?: string[];
  /** 1 is the natural pace. 0 holds still. */
  speed?: number;
  /** How far the light splits into colour. */
  dispersion?: number;
  children?: ReactNode;
  className?: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<ReturnType<typeof runStage> | null>(null);
  const palette = colors?.length === LOOKS[look].length ? colors : LOOKS[look];
  const live = useRef<Options>({ colors: palette, speed, dispersion });

  useEffect(() => {
    live.current = { colors: palette, speed, dispersion };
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
