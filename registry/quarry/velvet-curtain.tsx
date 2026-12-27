"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Shadow, velvet, sheen, spotlight. */
const LOOKS = {
  oxblood: ["#0b0203", "#7a0f1a", "#ff6a5e", "#ffd9b0"],
  emerald: ["#010806", "#0b5a41", "#5fe0ac", "#e9ffd9"],
  midnight: ["#02030c", "#1c2a86", "#7f9bff", "#d9e4ff"],
  champagne: ["#1a120a", "#a87f4c", "#ffe3b3", "#fff3dc"],
};

type Options = { colors: string[]; speed: number; open: number; spot: number };

const FRAG = `
uniform vec2 uR,uM; uniform float uT,uO,uS,uOn; uniform vec3 uC[4]; out vec4 o;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
// How far the cloth stands out from the wall. Pleats are gathered at the top and fall loose lower down.
float cloth(vec2 p){
  float y=p.y,side=p.x<0.?-1.:1.;
  float gap=uO*1.35;
  float x=(abs(p.x)-gap)/(1.-.62*uO);
  x+=side*3.7;
  x+=.10*(n(vec2(x*.7,y*.8+uT*.05))-.5)*(1.4-y)+.022*sin(y*2.2+uT*.35+x*2.)*(1.1-y);
  float w=x*27.+3.2*n(vec2(x*3.1,3.));
  float a=sin(w),b=sin(w*2.03+1.7+1.6*n(vec2(x*2.,y*.7)));
  float d=(1.-pow(abs(sin(w*.5)),.75)*2.)*.52+a*.22+b*.20*(1.-.5*y);
  d+=.16*(n(vec2(x*5.,y*1.1+uT*.04))-.5)*(1.2-y);
  return d*.034;
}
vec3 lit(vec2 p,out float dep){
  vec2 e=vec2(.0022,0.);
  float d=cloth(p); dep=d;
  vec3 N=normalize(vec3((cloth(p-e)-cloth(p+e))/(2.*e.x),(cloth(p-e.yx*3.)-cloth(p+e.yx*3.))/(6.*e.x),1.));
  vec3 V=normalize(vec3(-p.x*.35,-(p.y-.4)*.35,1.));
  vec2 sp=mix(vec2(.26+.05*sin(uT*.21),.52+.03*sin(uT*.17)),uM,uOn);
  vec3 L=normalize(vec3(sp.x*.2-p.x+.75,1.15-p.y*.4,1.25));
  float nl=max(0.,dot(N,L)),nv=max(0.,dot(N,V));
  float occ=smoothstep(-.030,.022,d);
  // Self shadow: walk a little towards the lamp across the pleats.
  float sh=1.;for(int i=1;i<6;i++){float k=float(i)*.007;sh=min(sh,1.-smoothstep(.0,.012,cloth(p+L.xy*k)-d-L.z*k*.62));}
  float r=length((p-sp)*vec2(1.,.86));
  float spot=smoothstep(.72,.26,r)+.16*exp(-r*1.3);
  float sheen=pow(1.-nv,2.2);
  float nap=.90+.16*n(p*vec2(240.,120.))+.10*(n(p*vec2(9.,5.))-.5);
  vec3 c=uC[1]*(.03+.05*occ);
  vec3 key=uC[3]*uS*spot*(.25+.75*sh);
  c+=key*(uC[1]*1.25+uC[2]*.05)*nl*1.35*(.35+.65*occ)*nap;
  c+=key*uC[2]*sheen*(.35+.65*nl)*1.5*(.2+.8*occ)*nap;
  c+=uC[2]*uC[1]*sheen*.10*occ;
  return c;
}
void main(){
  vec2 p=(gl_FragCoord.xy-vec2(.5*uR.x,0.))/uR.y;
  float fl=.10,hem=fl+.012*sin(p.x*21.)+.01;
  float gap=uO*1.35,edge=abs(p.x)-gap;
  vec3 c; float dep;
  vec2 sp=mix(vec2(.26+.05*sin(uT*.21),.52+.03*sin(uT*.17)),uM,uOn);
  if(p.y>fl){
    vec2 q=vec2(p.x,(p.y-fl)/(1.-fl));
    c=lit(q,dep);
    float hm=smoothstep(.0,.012,q.y-.012-dep*.18);
    c*=.12+.88*hm;
    // The gold hem.
    float band=smoothstep(.052,.056,q.y-dep*.18)*smoothstep(.072,.068,q.y-dep*.18);
    c+=band*uC[3]*uC[2]*(.05+.45*smoothstep(.75,.2,length(q-sp)))*(.6+.4*sin(p.x*900.));
    c*=.35+.65*smoothstep(1.05,.62,q.y);
  } else {
    // Boards of the stage, with the cloth and the light in their polish.
    float z=(fl-p.y)/fl,per=1.+z*1.4;
    float bx=p.x/per*9.;
    float board=smoothstep(.0,.035,abs(fract(bx)-.5)*2.-.0)*1.;
    float grain=n(vec2(bx*14.,z*3.+floor(bx)*7.));
    vec2 q=vec2(p.x+(grain-.5)*.012,z*.20);
    vec3 r=lit(q,dep);
    float pool=smoothstep(.75,.0,length(vec2((p.x-sp.x)*1.1,(z-.35)*.35)));
    vec3 wood=mix(uC[0],uC[1]*.22+vec3(.02,.012,.006),.6)*(.6+.6*grain);
    c=wood*(.4+uC[3]*pool*uS*1.7)*board+r*.34*(1.-z*.55)*(.7+.5*grain);
    c*=smoothstep(.0,.16,z)*.75+.25;
  }
  if(uO>0.){
    float open=smoothstep(.0,.012,-edge);
    vec3 back=uC[0]+uC[3]*.10*exp(-dot(p-vec2(0.,.4),p-vec2(0.,.4))*1.4);
    if(p.y>fl)c=mix(c*(.35+.65*smoothstep(.0,.09,edge)),back,open);
  }
  // Dust in the beam.
  float beam=smoothstep(.20,.0,abs((p.x-sp.x)-(p.y-sp.y)*.30)-.05-.22*(1.-p.y))*smoothstep(.1,1.,p.y);
  c+=uC[3]*beam*.012*uS*(.6+.8*n(p*3.+vec2(uT*.05,-uT*.03)));
  c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);
  o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2))+(h(gl_FragCoord.xy)-.5)/150.,1.);
}`;

function scene(gl: WebGL2RenderingContext, get: () => Options): Scene {
  const cloth = program(gl, FULL, FRAG);
  return {
    draw({ time, w, h, mx, my, on }) {
      const o = get();
      gl.viewport(0, 0, w, h);
      cloth({ uR: [w, h], uT: time, uO: o.open, uS: o.spot, uOn: on, uM: [(mx - 0.5) * (w / h), my], uC: o.colors.flatMap(rgb) });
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
 * A heavy theatre curtain in a spotlight, breathing as if someone just walked past behind it. Velvet is
 * brightest where the cloth turns away from you, and that is how this one is lit. The spotlight follows the
 * pointer, and `open` draws the curtain.
 */
export function VelvetCurtain({
  look = "oxblood",
  colors,
  speed = 1,
  open = 0,
  spot = 1,
  children,
  className,
}: {
  /** A ready made set of colours. */
  look?: keyof typeof LOOKS;
  /** Your own colours as "#rrggbb", in the same order as the looks above. */
  colors?: string[];
  /** 1 is the natural pace. 0 holds still. */
  speed?: number;
  /** 0 is closed, 1 is drawn right back. Animate it to reveal your page. */
  open?: number;
  /** Strength of the light on the cloth. */
  spot?: number;
  children?: ReactNode;
  className?: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<ReturnType<typeof runStage> | null>(null);
  const palette = colors?.length === LOOKS[look].length ? colors : LOOKS[look];
  const live = useRef<Options>({ colors: palette, speed, open, spot });

  useEffect(() => {
    live.current = { colors: palette, speed, open, spot };
    stage.current?.poke();
  });

  useEffect(() => {
    const s = runStage(host.current!, canvas.current!, () => live.current.speed, 0.9, (gl) => scene(gl, () => live.current));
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
