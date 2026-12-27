"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Sand, shadow, lamp, ball. */
const LOOKS = {
  dune: ["#d9b98c", "#5b3420", "#ffe0b0", "#c9ccd2"],
  bone: ["#e4e0d6", "#74757f", "#fff6e6", "#b9bec7"],
  charcoal: ["#75757c", "#1c1d24", "#ffc98f", "#e8d9c4"],
  blush: ["#e3aea0", "#7a3441", "#ffe3c9", "#d8d2d6"],
};

type Options = { colors: string[]; speed: number; pattern: "rosette" | "ripple" | "weave"; lamp: number };

const PRESS = `
uniform sampler2D uS; uniform vec2 uR,uA,uB; uniform float uW,uD; out vec4 o;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){
  vec2 u=gl_FragCoord.xy/uR,p=u*vec2(uR.x/uR.y,1.);
  float c=texture(uS,u).r;
  vec2 d=uB-uA;float raw=dot(p-uA,d)/max(dot(d,d),1e-9),k=clamp(raw,0.,1.);
  float r=length(p-uA-d*k)/uW;
  // The ball presses a round groove, and what it moves piles up at the sides.
  float groove=-uD*(1.-r*r);
  float bank=uD*.62*exp(-pow((r-1.4)*2.6,2.))*step(-.02,raw)*step(raw,1.02)*(.85+.3*h(floor(gl_FragCoord.xy)));
  if(r<1.)c=mix(c,groove,smoothstep(1.,.75,r));
  else if(r<2.4&&raw>-.02&&raw<1.02)c=mix(c,c*.35+bank,smoothstep(2.4,1.7,r));
  // Loose sand slides until it is no steeper than it can be.
  vec2 e=1./uR;float av=(texture(uS,u+vec2(e.x,0)).r+texture(uS,u-vec2(e.x,0)).r+texture(uS,u+vec2(0,e.y)).r+texture(uS,u-vec2(0,e.y)).r)*.25;
  if(r<4.)c=mix(c,av,.07);
  o=vec4(c,0.,0.,1.);
}`;
const VIEW = `
uniform sampler2D uS; uniform vec2 uR,uG,uP; uniform float uT,uLamp,uOn,uBr; uniform vec2 uM; uniform vec3 uC[4]; out vec4 o;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float H(vec2 p){return texture(uS,p/vec2(uG.x/uG.y,1.)).r;}
void main(){
  vec2 fc=gl_FragCoord.xy; float asp=uR.x/uR.y;
  vec2 p=fc/uR.y;
  float e=1./uG.y;
  float hc=H(p);
  vec2 g=vec2(H(p+vec2(e,0))-H(p-vec2(e,0)),H(p+vec2(0,e))-H(p-vec2(0,e)))/(2.*e);
  float gr=h(floor(fc/max(1.,uR.y/1800.)));
  float gr2=h(floor(fc/max(1.,uR.y/1800.))+7.);
  g+=(vec2(gr,gr2)-.5)*.42+(vec2(n(p*160.),n(p*160.+9.))-.5)*.35;
  vec3 N=normalize(vec3(-g,1.));
  vec2 lamp=vec2(asp*-.12+.1*sin(uT*.06),1.12);
  vec3 to=vec3(lamp-p,.16+uLamp*.62); float ld=length(to); vec3 L=to/ld;
  float sh=1.; vec2 dir=normalize(L.xy); float slope=L.z/length(L.xy);
  for(int i=1;i<=18;i++){float s=float(i)*.0021*(1.+float(i)*.05);float y=H(p+dir*s);sh=min(sh,1.-smoothstep(.0,.0024,y-(hc+slope*s)));}
  vec2 bd=p-uP; float bs=dot(bd,-dir),bc=abs(dot(bd,vec2(-dir.y,dir.x)));
  float ballSh=smoothstep(uBr*1.1,uBr*.55,bc)*smoothstep(-uBr*.2,uBr*.5,bs)*smoothstep(uBr*2.2/slope,uBr*.6,bs);
  sh*=1.-.85*ballSh;
  float fall=1.9/(1.+ld*ld*1.5);
  float nl=max(0.,dot(N,L));
  vec3 tint=uC[0]*(.93+.14*gr)*(.94+.12*n(p*3.));
  vec3 c=tint*mix(uC[1]*.55,uC[1],.5+.5*N.y)*.85;
  c+=tint*uC[2]*nl*sh*fall*1.15/(.35+slope*.55);
  // One grain in a few hundred points straight at you.
  c+=uC[2]*step(.9965,gr)*sh*fall*1.2*gr2;
  float ao=smoothstep(-.012,.004,hc);c*=.72+.28*ao;
  float r=length(bd)/uBr;
  if(r<1.){
    vec3 bn=vec3(bd/uBr,sqrt(1.-r*r)),rf=reflect(vec3(0,0,-1),bn);
    vec3 env=mix(uC[0]*uC[1]*.7,vec3(.03),smoothstep(-.2,.6,rf.z)); 
    env=mix(uC[0]*uC[2]*.55*smoothstep(-1.,.4,rf.y),env,smoothstep(-.1,.35,rf.z));
    env+=uC[2]*smoothstep(.93,.985,dot(rf,L))*5.+uC[2]*.35*smoothstep(.4,1.,dot(rf,L));
    vec3 b=env*uC[3]*1.25+pow(1.-bn.z,4.)*.10;
    c=mix(c,b,smoothstep(1.,1.-2.5/(uBr*uR.y),r));
  }
  c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);
  o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2))+(h(fc)-.5)/200.,1.);
}`;

/** Where the ball is at step s, around the middle of the table, in units of half its height. */
const PATHS: Record<string, (s: number) => [number, number]> = {
  rosette: (s) => {
    const a = s * 0.027, k = 1 - Math.abs(((a / 170 + 0.05) % 2) - 1), r = 0.05 + 0.86 * k;
    return [Math.cos(a) * r * (1 + 0.17 * Math.cos(a * 7 + k * 5)), Math.sin(a) * r * (1 + 0.17 * Math.cos(a * 7 + k * 5))];
  },
  ripple: (s) => {
    const a = s * 0.027, k = 1 - Math.abs(((a / 170 + 0.05) % 2) - 1), r = 0.04 + 0.95 * k;
    return [Math.cos(a) * r + 0.02 * Math.sin(k * 40), Math.sin(a) * r];
  },
  weave: (s) => {
    const a = s * 0.021;
    return [0.98 * Math.sin(a * 1.03 + 0.3), 0.98 * Math.sin(a * 0.6667)];
  },
};

function scene(gl: WebGL2RenderingContext, get: () => Options): Scene {
  gl.getExtension("EXT_color_buffer_float");
  gl.getExtension("OES_texture_float_linear");
  const press = program(gl, FULL, PRESS), view = program(gl, FULL, VIEW);
  const fbo = [gl.createFramebuffer(), gl.createFramebuffer()], ball = 0.0135;
  let tex: WebGLTexture[] = [], W = 0, H = 0, step = 0, made = "", fx = 0, fy = 0;
  const point = (s: number, asp: number): [number, number] => {
    const [x, y] = PATHS[get().pattern](s);
    return asp > 1 ? [asp * 0.66 + x * 0.62, 0.5 + y * 0.62] : [asp * 0.5 + x * asp * 0.62, 0.42 + y * asp * 0.62];
  };
  const stamp = (a: [number, number], b: [number, number], width: number, depth: number) => {
    // Only the patch of sand around the ball is redrawn, then copied back.
    const pad = width * 4.5, x0 = Math.max(0, Math.floor((Math.min(a[0], b[0]) - pad) * H)), y0 = Math.max(0, Math.floor((Math.min(a[1], b[1]) - pad) * H));
    const x1 = Math.min(W, Math.ceil((Math.max(a[0], b[0]) + pad) * H)), y1 = Math.min(H, Math.ceil((Math.max(a[1], b[1]) + pad) * H));
    if (x1 <= x0 || y1 <= y0) return;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo[1]);
    gl.viewport(0, 0, W, H);
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(x0, y0, x1 - x0, y1 - y0);
    gl.bindTexture(gl.TEXTURE_2D, tex[0]);
    press({ uR: [W, H], uA: a, uB: b, uW: width, uD: depth });
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, x0, y0, x0, y0, x1 - x0, y1 - y0);
    gl.disable(gl.SCISSOR_TEST);
  };
  return {
    size(w, h) {
      H = Math.min(1000, Math.max(500, h));
      W = Math.round((H * w) / h);
      tex.forEach((t) => gl.deleteTexture(t));
      tex = fbo.map((f) => {
        const t = gl.createTexture()!;
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R16F, W, H);
        for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
        gl.bindFramebuffer(gl.FRAMEBUFFER, f);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        return t;
      });
      made = "";
    },
    draw(f) {
      const o = get(), asp = f.w / f.h;
      if (made !== o.pattern) {
        // Start with a drawing that is already well under way.
        made = o.pattern;
        step = 0;
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo[0]);
        gl.clear(gl.COLOR_BUFFER_BIT);
        for (let i = 0; i < 6000; i++) {
          stamp(point(step, asp), point(step + 1, asp), 0.0068, 0.0036);
          step += 1;
        }
      }
      const next = step + f.dt * 5;
      if (next > step) stamp(point(step, asp), point(next, asp), 0.0068, 0.0036);
      step = next;
      const mx = f.mx * asp, my = f.my;
      if (f.on > 0.2 && Math.hypot(mx - fx, my - fy) > 0.0015) stamp([fx, fy], [mx, my], 0.016, 0.006);
      fx = mx;
      fy = my;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, f.w, f.h);
      gl.bindTexture(gl.TEXTURE_2D, tex[0]);
      view({ uR: [f.w, f.h], uG: [W, H], uP: point(step, asp), uT: f.time, uLamp: o.lamp, uBr: ball, uC: o.colors.flatMap(rgb) });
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
 * A steel ball drawing in sand, the way magnetic sand tables do. Each groove pushes up real ridges, and the
 * lamp is low enough for every one of them to throw a shadow. The pointer drags a finger through the sand, and
 * the ball slowly repairs what you did.
 */
export function SandTable({
  look = "dune",
  colors,
  speed = 1,
  pattern = "rosette",
  lamp = 0.5,
  children,
  className,
}: {
  /** A ready made set of colours. */
  look?: keyof typeof LOOKS;
  /** Your own colours as "#rrggbb", in the same order as the looks above. */
  colors?: string[];
  /** 1 is the natural pace. 0 holds still. */
  speed?: number;
  /** The path the ball follows. */
  pattern?: "rosette" | "ripple" | "weave";
  /** A low lamp makes long shadows. */
  lamp?: number;
  children?: ReactNode;
  className?: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<ReturnType<typeof runStage> | null>(null);
  const palette = colors?.length === LOOKS[look].length ? colors : LOOKS[look];
  const live = useRef<Options>({ colors: palette, speed, pattern, lamp });

  useEffect(() => {
    live.current = { colors: palette, speed, pattern, lamp };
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
