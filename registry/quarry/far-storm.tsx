"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Night sky, horizon, cloud, lightning. */
const LOOKS = {
  violet: ["#060818", "#2b2a55", "#6d6a9c", "#c9b8ff"],
  teal: ["#020d14", "#0f3d4a", "#4f7f8c", "#b8fff0"],
  amber: ["#0d0808", "#5a2a1f", "#8f6a5c", "#ffd08a"],
  steel: ["#07090d", "#27323f", "#737f8c", "#e6f2ff"],
};

type Options = { colors: string[]; speed: number; strikes: number };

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
const VIEW = `
uniform sampler3D uV; uniform vec2 uR,uM; uniform float uT,uOn; uniform vec4 uB[3]; uniform vec3 uC[4]; out vec4 o;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float ball(vec3 p,vec3 c,vec3 r){return 1.-length((p-c)/r);}
// A thunderhead: a boiling tower, a second one growing beside it, a flat anvil, a dark base.
float shape(vec3 p){
  float d=ball(p,vec3(.02,.24,0.),vec3(.30,.34,.30));
  d=max(d,ball(p,vec3(.10,.50,0.),vec3(.25,.27,.26)));
  d=max(d,ball(p,vec3(-.22,.17,.05),vec3(.27,.24,.27)));
  d=max(d,ball(p,vec3(.36,.16,.05),vec3(.27,.22,.27)));
  d=max(d,ball(p,vec3(-.52,.07,.1),vec3(.30,.13,.25)));
  d=max(d,ball(p,vec3(.72,.07,.1),vec3(.32,.12,.25)));
  d=max(d,ball(p,vec3(.17,.70,0.),vec3(.58,.085,.34))*1.05);
  return d;
}
// How deep inside the cloud a point is. Below zero is clear air.
float depth_(vec3 p,bool fine){
  float s=shape(p); if(s<-.45)return -.6;
  vec3 q=p+vec3(uT*.0035,-uT*.0065,0.);
  float v=texture(uV,q*1.55).r;
  if(fine)v=v*.58+.27*texture(uV,q*3.7+.2).r+.15*texture(uV,q*8.3+.5).r;
  return s*1.05+(v-.42)*2.3-smoothstep(.05,.0,p.y)*.8;
}
float cloud(vec3 p,bool fine){return smoothstep(.0,.30,depth_(p,fine));}
void main(){
  vec2 u=gl_FragCoord.xy/uR; float asp=uR.x/uR.y; vec2 p=(gl_FragCoord.xy-.5*uR)/uR.y;
  float hz=-.30; float cx=asp>1.?asp*.155:.0; float zoom=asp>1.?1.22:1.75;
  vec2 q=vec2((p.x-cx)*zoom,(p.y-hz)*zoom);
  float y=max(0.,p.y-hz);
  vec3 c=mix(uC[1],uC[0],smoothstep(.0,.62,y));
  c+=uC[1]*.55*exp(-y*11.);
  // Stars, fewer near the horizon.
  vec2 g=gl_FragCoord.xy/(uR.y/230.),id=floor(g);float r=h(id);
  vec2 at=vec2(h(id+3.),h(id+5.))*.6+.2;
  float st=step(.965,r)*smoothstep(.22,.0,length(fract(g)-at))*pow(h(id+9.),3.)*(.75+.25*sin(uT*(.5+h(id+1.))+r*90.));
  c+=st*vec3(.85,.9,1.)*1.6*smoothstep(.05,.4,y);
  float light=0.;for(int i=0;i<3;i++)light+=uB[i].w;
  c+=uC[3]*light*.030*exp(-length(q-vec2(.05,.3))*2.6);
  if(p.y>hz){
    vec3 ro=vec3(0.,.10,-2.2),rd=normalize(vec3(q.x,q.y-.10,2.2));
    float dither=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    vec3 acc=vec3(0.);float tra=1.,s=1.70+dither*.022;
    for(int i=0;i<60;i++){
      if(tra<.02)break; vec3 w=ro+rd*s; float d=cloud(w,true);
      if(d>.01){
        float a=1.-exp(-d*.022*46.);
        // Moon from the upper left. The side that turns to it is lit, the folds and the base are not.
        float here=depth_(w,true);vec3 M=vec3(-.62,.66,-.42);
        float face=clamp((here-depth_(w+M*.035,true))*1.5+.10,0.,1.)*.55+clamp((here-depth_(w+M*.11,false))*.95+.10,0.,1.)*.75;
        float sh=cloud(w+M*.22,false)+cloud(w+M*.38,false);
        vec3 k=uC[2]*(.018+.030*smoothstep(.0,.7,w.y)+.60*face*face*exp(-sh*.55)*(.35+.65*smoothstep(.02,.45,w.y)))+uC[1]*.10*smoothstep(.30,.0,w.y);
        for(int j=0;j<3;j++){
          if(uB[j].w<.002)continue;
          vec3 L=uB[j].xyz-w;float l=length(L);
          float th=cloud(w+L*.35,false)+cloud(w+L*.7,false);
          k+=uC[3]*uB[j].w*exp(-l*4.6)*(.22+1.3*exp(-th*l*3.6))*(.45+face)*4.2;
          k+=mix(uC[3],vec3(1.),.7)*uB[j].w*exp(-l*l*160.)*1.3;
        }
        acc+=tra*a*k;tra*=1.-a;
      }
      s+=.0165;
    }
    c=acc+c*tra;
    // Rain hanging under the base.
    float rx=q.x-.04;float rain=smoothstep(.50,.0,abs(rx))*smoothstep(.075,.0,q.y)*(.5+.5*n(vec2(q.x*46.+q.y*9.,uT*.05)));
    c=mix(c,uC[1]*.40+uC[3]*light*.10,rain*.62);
  }
  // A dark plain with a road and a few far windows.
  float ridge=hz+.010*n(vec2(p.x*4.,1.))+.006*n(vec2(p.x*22.,2.));
  float land=smoothstep(ridge+.0015,ridge-.0015,p.y);
  float dy=max(.0,hz-p.y);
  vec3 soil=uC[0]*.35+uC[1]*.05*exp(-dy*9.)+uC[3]*light*.018*exp(-dy*7.)*exp(-pow((p.x-cx)*1.6,2.));
  soil*=.8+.4*n(vec2(p.x*7./(dy+.05),2.2/(dy+.02)));
  c=mix(c,soil,land);
  vec2 wg=vec2(p.x*150.,(p.y-hz)*150.+1.3),wi=floor(wg);
  float win=step(.80,h(vec2(wi.x,7.)))*step(abs(wi.y),.0)*smoothstep(.42,.12,length(fract(wg)-.5))*step(.35,n(vec2(p.x*3.,9.)));
  c+=vec3(1.,.66,.32)*win*(.55+.35*h(wi))*(.85+.15*sin(uT*1.1+wi.x));
  c*=1.-.25*dot(p*vec2(.6,1.),p);
  c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14)*1.05;
  o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2))+(h(gl_FragCoord.xy+fract(uT)*9.)-.5)/130.,1.);
}`;

function scene(gl: WebGL2RenderingContext, get: () => Options): Scene {
  puff(gl);
  const view = program(gl, FULL, VIEW);
  const rnd = (n: number) => { const v = Math.sin(n * 91.17) * 43758.5453; return v - Math.floor(v); };
  /** Each glow rises in a third of a second, wavers, and takes three seconds to die away. */
  const bolt = (t: number, i: number, rate: number) => {
    const beat = 4.2 + i * 1.3, k = t / beat + i * 0.31, turn = Math.floor(k), s = (k - turn) * beat, r = (n: number) => rnd(turn * 3.7 + i * 11.3 + n);
    const on = r(1) < 0.5 + 0.4 * rate && rate > 0 ? 1 : 0;
    const glow = Math.min(1, s / 0.32) * Math.exp(-s * 1.15) * (0.82 + 0.18 * Math.sin(s * 9 + i)) * (0.7 + 0.5 * r(2));
    return [(r(3) - 0.42) * 0.72, 0.13 + r(4) * 0.44, (r(5) - 0.6) * 0.22, on * glow * Math.min(1.3, 0.7 + rate * 0.4)];
  };
  return {
    draw({ time, w, h, mx, my, on }) {
      const o = get(), b = [0, 1, 2].map((i) => bolt(time, i, o.strikes));
      if (on > 0.05 && o.strikes > 0) {
        const asp = w / h, z = asp > 1 ? 1.22 : 1.75;
        b[2] = [((mx - 0.5) * asp - (asp > 1 ? asp * 0.155 : 0)) * z, (my - 0.2) * z, -0.05, on * (0.5 + 0.2 * Math.sin(time * 1.7))];
      }
      gl.viewport(0, 0, w, h);
      view({ uR: [w, h], uT: time, uOn: on, uM: [mx, my], "uB[0]": b[0], "uB[1]": b[1], "uB[2]": b[2], uC: o.colors.flatMap(rgb) });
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
 * A thunderstorm so far away that you cannot hear it. The cloud is a real volume and the lightning goes off inside it,
 * so each glow shows a different part of its shape. The light swells and fades slowly. It never flashes hard.
 * The pointer calls the next one.
 */
export function FarStorm({
  look = "violet",
  colors,
  speed = 1,
  strikes = 1,
  children,
  className,
}: {
  /** A ready made set of colours. */
  look?: keyof typeof LOOKS;
  /** Your own colours as "#rrggbb", in the same order as the looks above. */
  colors?: string[];
  /** 1 is the natural pace. 0 holds still. */
  speed?: number;
  /** How often the cloud lights up. 0 turns it off. */
  strikes?: number;
  children?: ReactNode;
  className?: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<ReturnType<typeof runStage> | null>(null);
  const palette = colors?.length === LOOKS[look].length ? colors : LOOKS[look];
  const live = useRef<Options>({ colors: palette, speed, strikes });

  useEffect(() => {
    live.current = { colors: palette, speed, strikes };
    stage.current?.poke();
  });

  useEffect(() => {
    const s = runStage(host.current!, canvas.current!, () => live.current.speed, 0.62, (gl) => scene(gl, () => live.current));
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
