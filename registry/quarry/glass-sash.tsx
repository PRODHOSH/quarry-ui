"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Air at the top, air at the bottom, glass, edge light. */
const LOOKS = {
  lagoon: ["#7fa6ab", "#dfeae6", "#5fb4bd", "#ffffff"],
  ink: ["#05070f", "#16244a", "#3f6bff", "#dbe6ff"],
  amber: ["#8a4a26", "#f3d9bd", "#e8813a", "#fff6e6"],
  orchid: ["#6d5a8f", "#ecdff0", "#b77ce0", "#ffffff"],
};

type Options = { colors: string[]; speed: number; twist: number; dust: boolean };

const U = 420, V = 28, DUST = 900;
const SHAPE = `
uniform float uT,uTw,uAsp; uniform vec2 uM;
vec3 spine(float u){float x=u*4.6;return vec3(x,.50*sin(x*.62+uT*.13)+.20*sin(x*1.3-uT*.09)+x*.16,.55*sin(x*.5+uT*.1+1.));}
vec3 sash(float u,float v){
  vec3 c=spine(u);
  float a=(u*4.6+.35*sin(u*3.-uT*.11))*uTw+uT*.12+uM.x*.9;
  float w=.92+.26*sin(u*2.7+uT*.08);
  float cup=.34*(1.-v*v);
  vec3 across=vec3(.18*sin(a*.7),cos(a),sin(a)),out_=vec3(0.,-sin(a),cos(a));
  return c+across*v*w+out_*cup;
}
mat4 cam(){float n=.1,f=20.,s=1.9;return mat4(s/uAsp,0,0,0,0,s,0,0,0,0,(f+n)/(n-f),-1,0,0,2.*f*n/(n-f),0);}
vec4 look(vec3 p){float r=-.16+uM.y*.12;p.xy=mat2(cos(r),-sin(r),sin(r),cos(r))*p.xy;p.z-=uAsp>1.?3.7:5.4;return cam()*vec4(p,1.);}`;
const SASH_VERT = `${SHAPE}
out vec3 vN,vP; out vec2 vU;
void main(){
  int q=gl_VertexID/6,k=gl_VertexID%6;
  int i=q%${U},j=q/${U};
  vec2 c=vec2(k==1||k==2||k==4?1:0,k==2||k==4||k==5?1:0);
  float u=(float(i)+c.x)/${U}.*2.-1.,v=(float(j)+c.y)/${V}.*2.-1.;
  vec3 p=sash(u,v);
  vec3 a=sash(u+.004,v)-p,b=sash(u,v+.01)-p;
  vN=normalize(cross(a,b)); vP=p; vU=vec2(u,v);
  gl_Position=look(p);
}`;
const SASH_FRAG = `
in vec3 vN,vP; in vec2 vU; uniform vec3 uC[4]; uniform float uT; out vec4 o;
void main(){
  vec3 N=normalize(vN),E=normalize(vec3(0.,0.,4.3)-vP);
  if(dot(N,E)<0.)N=-N;
  float f=1.-dot(N,E),rim=pow(f,3.);
  vec3 R=reflect(-E,N);
  // A tall window and a low one, seen in the glass.
  float win=smoothstep(.16,.0,abs(R.x-.35+.15*R.y))*smoothstep(-.2,.7,R.y);
  float low=smoothstep(.22,.0,abs(R.y+.45))*.5;
  float e=1.-abs(vU.y),px=fwidth(vU.y);
  float edge=smoothstep(.040+px,.040,e),bevel=smoothstep(.17,.03,e)*(1.-edge);
  float thick=mix(.16,.92,smoothstep(.1,.95,f));
  vec3 glass=mix(uC[2]*uC[2]*.55,uC[2]*1.05,smoothstep(-.7,.9,N.y+.35*sin(vU.x*3.)));
  float deep=smoothstep(-1.,1.,vU.y*sin(vU.x*4.+uT*.05));
  glass*=mix(.45,1.15,deep);
  float a=clamp(thick*.95+.20+bevel*.16,0.,1.);
  vec3 c=glass*a+uC[3]*(rim*.42+win*.34+low*.13+bevel*.20);
  float shine=.55+.45*sin(vU.x*5.+uT*.2);
  c=mix(c,uC[3]*(.62+.55*shine),edge*.92);a=max(a,edge*.92);
  o=vec4(c,clamp(a+win*.12,0.,1.));
}`;
const DUST_VERT = `${SHAPE}
uniform float uH; out float vB;
float h(float n){return fract(sin(n*91.17)*43758.5);}
void main(){
  float i=float(gl_VertexID);
  float u=fract(h(i)+uT*.006*(0.4+h(i+3.)))*1.1-.62,v=(h(i+7.)+h(i+9.)-1.)*.85;
  vec3 p=sash(u,v)+(vec3(h(i+1.),h(i+2.),h(i+4.))-.5)*.10;
  gl_Position=look(p);
  float cl=exp(-pow((u+.12)*3.2,2.));
  vB=(.25+.75*pow(.5+.5*sin(uT*(.6+h(i+5.)*1.6)+i),3.))*cl;
  gl_PointSize=uH*(.0022+.0075*pow(h(i+6.),9.))*(.6+.6*cl)+1.;
}`;
const DUST_FRAG = `in float vB; uniform vec3 uC[4]; out vec4 o; void main(){float d=length(gl_PointCoord-.5)*2.;float a=(smoothstep(.45,.0,d)+.25*smoothstep(1.,.0,d))*vB;o=vec4(uC[3]*a,a*.3);}`;
const AIR = `
uniform vec2 uR,uM; uniform float uT; uniform vec3 uC[4]; out vec4 o;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 u=gl_FragCoord.xy/uR;float k=1.-u.y+.22*(n(u*1.6+uT*.02)-.5)+.12*(u.x-.5);
 vec3 c=mix(uC[0],uC[1],smoothstep(.05,1.,k));c*=1.-.42*smoothstep(.55,.0,length((u-vec2(.86,1.02))*vec2(.9,1.)));c+=uC[2]*.10*smoothstep(.7,.0,length((u-vec2(.72,.42))*vec2(1.,1.2)));
 o=vec4(c,1.);}`;
const GRADE = `
uniform sampler2D uS; uniform vec2 uR; out vec4 o;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){vec3 c=texture(uS,gl_FragCoord.xy/uR).rgb;o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2))+(h(gl_FragCoord.xy)-.5)/160.,1.);}`;

function scene(gl: WebGL2RenderingContext, get: () => Options): Scene {
  gl.getExtension("EXT_color_buffer_float");
  const air = program(gl, FULL, AIR), sash = program(gl, SASH_VERT, SASH_FRAG), dust = program(gl, DUST_VERT, DUST_FRAG), grade = program(gl, FULL, GRADE);
  // Linear light with smooth edges: draw into a multisampled buffer, resolve it, then grade it.
  const ms = gl.createFramebuffer(), flat = gl.createFramebuffer();
  let rb: WebGLRenderbuffer | null = null, tex: WebGLTexture | null = null;
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  return {
    size(w, h) {
      gl.deleteRenderbuffer(rb);
      gl.deleteTexture(tex);
      rb = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, rb);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, Math.min(4, gl.getParameter(gl.MAX_SAMPLES)), gl.RGBA16F, w, h);
      gl.bindFramebuffer(gl.FRAMEBUFFER, ms);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rb);
      tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, w, h);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.bindFramebuffer(gl.FRAMEBUFFER, flat);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    },
    draw({ time, w, h, mx, my, on }) {
      const o = get(), uC = o.colors.flatMap(rgb);
      const all = { uT: time, uTw: o.twist, uAsp: w / h, uM: [(mx - 0.5) * 2 * on, (my - 0.5) * 2 * on], uC, uR: [w, h], uH: h };
      gl.bindFramebuffer(gl.FRAMEBUFFER, ms);
      gl.viewport(0, 0, w, h);
      gl.disable(gl.BLEND);
      air(all);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.BLEND);
      sash(all);
      gl.drawArrays(gl.TRIANGLES, 0, U * V * 6);
      if (o.dust) {
        dust(all);
        gl.drawArrays(gl.POINTS, 0, DUST);
      }
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, ms);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, flat);
      gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.disable(gl.BLEND);
      grade(all);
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
 * A long sash of blown glass turning slowly in clear air. It is real geometry, drawn back to front, so the
 * edges catch light where they face away and the folds darken where they overlap. The pointer turns it.
 */
export function GlassSash({
  look = "lagoon",
  colors,
  speed = 1,
  twist = 1,
  dust = true,
  children,
  className,
}: {
  /** A ready made set of colours. */
  look?: keyof typeof LOOKS;
  /** Your own colours as "#rrggbb", in the same order as the looks above. */
  colors?: string[];
  /** 1 is the natural pace. 0 holds still. */
  speed?: number;
  /** How tightly the glass turns. */
  twist?: number;
  /** Points of light held inside the glass. */
  dust?: boolean;
  children?: ReactNode;
  className?: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<ReturnType<typeof runStage> | null>(null);
  const palette = colors?.length === LOOKS[look].length ? colors : LOOKS[look];
  const live = useRef<Options>({ colors: palette, speed, twist, dust });

  useEffect(() => {
    live.current = { colors: palette, speed, twist, dust };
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
