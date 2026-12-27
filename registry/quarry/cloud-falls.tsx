"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** High sky, low sky, sun, cloud in shade, rock. */
const LOOKS = {
  sunrise: ["#4f7fb0", "#ffcf9f", "#fff0c8", "#7f93c4", "#232c40"],
  noon: ["#2f6fb8", "#cfe6f4", "#ffffff", "#8ea8c6", "#243039"],
  ember: ["#33254f", "#ff8a5b", "#ffd08a", "#6a4a72", "#150f1a"],
  moon: ["#050a18", "#1b3052", "#cfdcff", "#2a3f66", "#03050a"],
};

type Options = { colors: string[]; speed: number; flow: number; depth: number };

/** A small block of tiling noise, soft in the middle and lumpy at the edges, like cloud. */
function puff(gl: WebGL2RenderingContext) {
  const N = 48, data = new Uint8Array(N * N * N);
  const hash = (x: number, y: number, z: number, s: number) => { const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + s * 19.3) * 43758.5453; return v - Math.floor(v); };
  const grids = [4, 8, 16].map((g) => {
    const pts = new Float32Array(g * g * g * 3);
    for (let i = 0; i < g * g * g; i++) for (let k = 0; k < 3; k++) pts[i * 3 + k] = hash(i % g, Math.floor(i / g) % g, Math.floor(i / g / g), g + k);
    return { g, pts };
  });
  /** Distance to the nearest scattered point, turned upside down: round lumps. */
  const lumps = ({ g, pts }: { g: number; pts: Float32Array }, x: number, y: number, z: number) => {
    const cx = Math.floor(x * g), cy = Math.floor(y * g), cz = Math.floor(z * g);
    let best = 9;
    for (let k = -1; k < 2; k++) for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
      const at = ((((cz + k + g) % g) * g + ((cy + j + g) % g)) * g + ((cx + i + g) % g)) * 3;
      const dx = cx + i + pts[at] - x * g, dy = cy + j + pts[at + 1] - y * g, dz = cz + k + pts[at + 2] - z * g;
      best = Math.min(best, dx * dx + dy * dy + dz * dz);
    }
    return 1 - Math.min(1, Math.sqrt(best));
  };
  for (let z = 0, i = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, i++) {
    const u = (x + 0.5) / N, v = (y + 0.5) / N, w = (z + 0.5) / N;
    data[i] = 255 * (0.58 * lumps(grids[0], u, v, w) + 0.28 * lumps(grids[1], u, v, w) + 0.14 * lumps(grids[2], u, v, w));
  }
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_3D, t);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage3D(gl.TEXTURE_3D, 0, gl.R8, N, N, N, 0, gl.RED, gl.UNSIGNED_BYTE, data);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
}
const LAND = `
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
const vec2 BOX=vec2(9.,11.);`;
/** The mountains, drawn once: rock height, then the height of the cloud lying on them. */
const MAP = `${LAND}
uniform vec2 uR; uniform float uD; out vec4 o;
float ridged(vec2 p){float v=0.,a=.5,w=1.;for(int i=0;i<7;i++){float r=1.-abs(n(p)*2.-1.);r*=r;v+=r*a*w;w=clamp(r*1.6,0.,1.);p=mat2(1.6,1.2,-1.2,1.6)*p+3.7;a*=.5;}return v;}
void main(){
  vec2 u=gl_FragCoord.xy/uR; float x=(u.x*2.-1.)*BOX.x,z=u.y*BOX.y;
  float line=6.2+.5*sin(x*.55+1.)+.25*sin(x*1.3);
  // The crest: high peaks with low passes between them.
  float crest=.62+.62*pow(.5+.5*sin(x*.78+2.3),1.6)+.34*pow(.5+.5*sin(x*1.9+.4),2.)+.22*(n(vec2(x*1.5,4.))-.5);
  crest*=mix(.95,1.18,smoothstep(-1.,4.,x));
  float pass=smoothstep(1.16,.86,crest);
  float s=z-line,front=max(0.,-s),behind=max(0.,s);
  float rock=crest*exp(-front*front*.14-front*.34)-front*.10-behind*.40;
  rock+=(ridged(vec2(x,z)*.62)-.42)*(.30+.24*smoothstep(3.,0.,abs(s)))*mix(1.,.35,pass);
  float smooth_=crest*exp(-front*front*.14-front*.34)-front*.10;
  float sea=1.06+.05*sin(x*1.1);
  float fall=smooth_+.34*pass*uD*exp(-front*.10);
  float valley=-.10+.14*(uD-1.);
  float top=s>0.?sea:mix(max(fall,-9.),sea,smoothstep(-.55,.0,s)*pass);
  top=s>0.?top:mix(rock-.35,top,pass);
  top=max(top,valley+.12*n(vec2(x*.5,z*.5)));
  o=vec4(rock,top,s,pass);
}`;
const VIEW = `${LAND}
uniform sampler2D uS; uniform sampler3D uV; uniform vec2 uR,uM; uniform float uT,uFl; uniform vec3 uC[5]; out vec4 o;
vec4 map(vec2 q){return texture(uS,vec2(q.x/BOX.x*.5+.5,q.y/BOX.y));}
float cloud(vec3 p,bool fine){
  vec4 m=map(p.xz); float d=m.y-p.y;
  float soft=mix(.20,.26,m.w*step(m.z,0.)); 
  if(d<-soft||p.y<m.y-1.1)return d<-soft?0.:1.;
  // The cloud moves with the ground: flat over the sea, downhill over the pass.
  float f=uT*uFl; vec3 q=p;
  q.z+=f*.105; q.y+=(m.z<0.?f*.075*m.w:0.); q.x+=f*.018;
  float v=texture(uV,q*vec3(.42,.62,.42)).r;
  if(fine)v=v*.70+.30*texture(uV,q*vec3(1.35,1.7,1.35)+.3).r+.0;
  return clamp((d/soft+ (v-.50)*2.6)*1.0,0.,1.);
}
vec3 SUN;
vec3 sky(vec3 d){
  float y=max(d.y,0.);vec3 c=mix(uC[1],uC[0],smoothstep(.0,.42,y));
  float s=max(0.,dot(d,SUN));c=mix(c,uC[2],.55*pow(s,12.));c+=uC[2]*(pow(s,700.)*2.6+pow(s,60.)*.35);
  float w=texture(uV,vec3(d.xz/(d.y+.16)*.16+uT*.002,.3)).r;c=mix(c,mix(uC[1],uC[2],.55),.35*smoothstep(.46,.70,w)*smoothstep(.03,.2,y));
  return c;
}
void main(){
  vec2 p=(gl_FragCoord.xy-.5*uR)/uR.y; if(uR.x<uR.y)p*=1.25;
  SUN=normalize(vec3(-.56,.15,.84));
  vec3 ro=vec3(.0+uM.x*.35,1.30+uM.y*.10,.9);
  float yaw=.06+uM.x*.10+.02*sin(uT*.05),pit=-.150+uM.y*.05;
  vec3 rd=normalize(vec3(p.x,p.y,1.12)); rd.yz=mat2(cos(pit),-sin(pit),sin(pit),cos(pit))*rd.yz; rd.xz=mat2(cos(yaw),-sin(yaw),sin(yaw),cos(yaw))*rd.xz;
  vec3 bg=sky(rd);
  // Rock first: walk to the ground.
  float t=.4,far=11.;bool hit=false;
  for(int i=0;i<90;i++){vec3 q=ro+rd*t;if(q.z>10.6||q.y>1.9)break;float d=q.y-map(q.xz).x;if(d<.002*t){hit=true;break;}t+=max(.012*t,d*.42);}
  float tr=hit?t:far; vec3 land=bg;
  if(hit){
    vec3 q=ro+rd*t;float e=.018+.004*t;
    vec3 N=normalize(vec3(map(q.xz-vec2(e,0)).x-map(q.xz+vec2(e,0)).x,2.*e,map(q.xz-vec2(0,e)).x-map(q.xz+vec2(0,e)).x));
    float sun=max(0.,dot(N,SUN)),up=.5+.5*N.y;
    vec3 k=uC[4]*(.75+.7*n(q.xz*26.)*up);
    float snow=smoothstep(.52,.80,N.y+.25*(n(q.xz*13.)-.5))*smoothstep(.55,1.05,q.y);
    k=mix(k,vec3(.55),snow*.55);
    land=k*(uC[0]*.45*up+uC[1]*.12+uC[2]*sun*2.2+uC[3]*.25*up);
    float rim=pow(1.-max(0.,dot(N,-rd)),4.);land+=uC[2]*uC[4]*rim*1.2;
    land=mix(land,mix(uC[1],uC[2],pow(max(0.,dot(rd,SUN)),6.)*.6),1.-exp(-max(0.,t-2.)*.030));
  }
  // Then the cloud in front of it.
  vec3 acc=vec3(0.);float tra=1.;
  float dither=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  float phase=.75+1.5*pow(max(0.,dot(rd,SUN)),5.);
  float s=.7,stp=.05; s+=dither*.05;
  for(int i=0;i<120;i++){
    if(s>tr||tra<.02||s>10.8)break;
    vec3 q=ro+rd*s; if(q.y>1.6&&rd.y>0.)break;
    float d=cloud(q,true);
    stp=mix(.080,.042,step(.01,d))*(.45+s*.17);
    if(d>.01){
      float a=1.-exp(-d*d*stp*11.);
      float sh=cloud(q+SUN*.10,false)*.9+cloud(q+SUN*.26,false)*1.1+cloud(q+SUN*.55,false)*1.2;
      float lit=exp(-sh*1.05)*.85+exp(-sh*.28)*.22;
      float pow_=1.-exp(-d*3.2);
      vec3 c=uC[2]*lit*phase*1.35*mix(.6,1.,pow_)+mix(uC[3],uC[0],.35)*(.26+.34*smoothstep(-.4,1.1,q.y));
      c=mix(c,mix(uC[1],uC[2],.3),1.-exp(-s*.022));
      acc+=tra*a*c;tra*=1.-a;
    }
    s+=stp;
  }
  vec3 c=acc+land*tra;
  c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14)*1.02;
  o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2))+(h(gl_FragCoord.xy)-.5)/150.,1.);
}`;

function scene(gl: WebGL2RenderingContext, get: () => Options): Scene {
  gl.getExtension("EXT_color_buffer_float");
  gl.getExtension("OES_texture_float_linear");
  const map = program(gl, FULL, MAP), view = program(gl, FULL, VIEW);
  const W = 1024, land = gl.createTexture(), fbo = gl.createFramebuffer();
  gl.activeTexture(gl.TEXTURE1);
  puff(gl);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, land);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, W, W);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, land, 0);
  let made = -1;
  return {
    draw({ time, w, h, mx, my, on }) {
      const o = get();
      if (made !== o.depth) {
        made = o.depth;
        gl.bindTexture(gl.TEXTURE_2D, null);
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
        gl.viewport(0, 0, W, W);
        map({ uR: [W, W], uD: made });
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.bindTexture(gl.TEXTURE_2D, land);
      gl.viewport(0, 0, w, h);
      view({ uR: [w, h], uT: time, uFl: o.flow, uM: [(mx - 0.5) * 2 * on, (my - 0.5) * 2 * on], uC: o.colors.flatMap(rgb) });
      gl.uniform1i(gl.getUniformLocation(gl.getParameter(gl.CURRENT_PROGRAM), "uV"), 1);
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
 * A sea of cloud reaching a mountain ridge, finding the low passes, and pouring down the other side like a
 * waterfall. It is a real volume lit by a low sun, so thin edges glow and thick banks go blue. The pointer
 * turns your head a little.
 */
export function CloudFalls({
  look = "sunrise",
  colors,
  speed = 1,
  flow = 1,
  depth = 1,
  children,
  className,
}: {
  /** A ready made set of colours. */
  look?: keyof typeof LOOKS;
  /** Your own colours as "#rrggbb", in the same order as the looks above. */
  colors?: string[];
  /** 1 is the natural pace. 0 holds still. */
  speed?: number;
  /** How fast the cloud pours. */
  flow?: number;
  /** How much cloud there is. */
  depth?: number;
  children?: ReactNode;
  className?: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<ReturnType<typeof runStage> | null>(null);
  const palette = colors?.length === LOOKS[look].length ? colors : LOOKS[look];
  const live = useRef<Options>({ colors: palette, speed, flow, depth });

  useEffect(() => {
    live.current = { colors: palette, speed, flow, depth };
    stage.current?.poke();
  });

  useEffect(() => {
    const s = runStage(host.current!, canvas.current!, () => live.current.speed, 0.62, (gl) => scene(gl, () => live.current));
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
