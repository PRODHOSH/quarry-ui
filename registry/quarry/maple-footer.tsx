"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/* Paper, leaves and ink. */
const LOOKS = {
  autumn: ["#fbf1dd", "#d8341f", "#23262b"],
  blossom: ["#f8f1ea", "#e2688c", "#2a2730"],
  verdant: ["#f3f2e2", "#3f8a4a", "#1f2a26"],
  plum: ["#efeaf0", "#7a3fa0", "#25212c"],
};

type Link = { label: string; href: string };
type Column = { title: string; links: Link[] };

/* Where the pictures come from while you try it out. */
const PICTURES = "https://quarry-ui.vercel.app/footers/";

const SCENE = `
uniform vec4 uFit;uniform vec2 uP;uniform float uTime,uOn;uniform sampler2D uT0,uT1;out vec4 o;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(p);p=mat2(.8,.6,-.6,.8)*p*2.05+3.;a*=.5;}return v;}
mat2 rot(float a){return mat2(cos(a),-sin(a),sin(a),cos(a));}
// Pixel to picture. Above the picture the top of the sky repeats, so the footer can be any height.
vec2 at(vec2 px){return uFit.xy+px*uFit.zw;}
vec2 sky(vec2 u,float k){if(u.y>1.){float t=mod(u.y-1.,2.*k);u.y=1.-min(t,2.*k-t);}return u;}
// A cut-out: q is where we are, c its middle, s its size.
vec4 cut(sampler2D t,vec2 q,vec2 c,vec2 s,float a){vec2 u=rot(a)*(q-c)/s+.5;vec2 e=smoothstep(vec2(0.),vec2(.01),u)*smoothstep(vec2(1.),vec2(.99),u);return texture(t,clamp(u,0.,1.))*e.x*e.y;}
uniform vec3 uC[3];
float leaf(vec2 p){float a=atan(p.x,p.y),r=length(p),k=.50+.30*cos(a*5.)+.14*cos(a*15.)+.08*cos(a);k*=mix(1.,.72,smoothstep(1.7,3.1,abs(a)));float s=smoothstep(.035,.015,abs(p.x+p.y*.06))*step(p.y,0.)*step(-1.15,p.y);return max(smoothstep(.04,-.04,r-k),s);}
vec3 dye(vec3 c){float r=smoothstep(.10,.42,c.r-max(c.g*.85,c.b)-.02);float l=dot(c,vec3(.4,.45,.15));vec3 lf=mix(uC[1]*.55,mix(uC[1],vec3(1.,.93,.80),.28),smoothstep(.16,.66,l));
  vec3 base=mix(uC[2],uC[0],smoothstep(.12,.93,l));base=mix(base,c*uC[0]/vec3(.984,.945,.867),.62);return mix(base,mix(lf,c,.25*step(.5,uC[1].r-uC[1].b)),r);}
void main(){
  vec2 uv=at(gl_FragCoord.xy),q=uv*vec2(1.5,1.),m=at(uP)*vec2(1.5,1.);
  float crown=smoothstep(.36,.46,uv.y)*smoothstep(.36,.50,uv.x),g=fbm(vec2(uv.x*3.-uTime*.22,uv.y*3.+uTime*.05))-.45;
  float red0=0.;vec3 k=texture(uT0,uv).rgb;red0=smoothstep(.10,.35,k.r-max(k.g,k.b));
  float lake=smoothstep(.155,.135,uv.y)*smoothstep(.72,.60,uv.x);
  vec2 d=vec2(g*2.+.5*sin(uTime*1.2+uv.x*34.+uv.y*28.),.4*g+.35*sin(uTime*1.5+uv.x*40.))*.0034*crown*(.35+.65*red0);d.x+=sin(uv.y*240.+uTime*1.1+4.*n(uv*vec2(7.,40.)))*.0016*lake;
  vec3 c=dye(texture(uT0,sky(uv+d,.10)).rgb);
  // Mist between the peaks.
  float mi=smoothstep(.36,.75,fbm(vec2(uv.x*3.2-uTime*.024,uv.y*9.+uTime*.008)))*smoothstep(.12,.20,uv.y)*smoothstep(.47,.30,uv.y)*smoothstep(.90,.62,uv.x);
  c=mix(c,uC[0],mi*.80*(1.-red0));
  // The boat and its reflection.
  float p=mod(uTime*.0075+.42,1.25);vec2 bc=vec2(-.12+p,.118+.0012*sin(uTime*.9)),bs=vec2(.150,.078);
  float fade=smoothstep(1.02,.84,bc.x)*smoothstep(-.10,.05,bc.x);
  vec2 rq=vec2(q.x+.0022*sin(q.y*300.+uTime*1.6),2.*(bc.y-bs.y*.44)-q.y);vec4 rf=cut(uT1,rq,bc,bs,0.);
  c=mix(c,mix(uC[0],uC[2],.42),rf.a*.36*fade*step(q.y,bc.y-bs.y*.44)*smoothstep(.0,.06,q.y));
  vec4 b=cut(uT1,q,bc,bs,.012*sin(uTime*.7));vec3 bt=mix(uC[2],uC[0],smoothstep(.05,.95,dot(b.rgb/max(b.a,.01),vec3(.333))));c=mix(c,bt,b.a*fade);
  // Falling leaves, three sizes.
  for(int i=0;i<16;i++){float f=float(i),r=h(vec2(f,1.)),r2=h(vec2(f,4.)),life=fract(uTime*(.030+.018*r)+r2),z=.0085+.0085*fract(f*.618);
    vec2 s=vec2(.92+.50*r2,.80-.18*r),pos=s+vec2(-life*(.55+.55*r)+.035*sin(uTime*(.7+r)+f*3.),-life*.78+.014*cos(uTime*(1.1+r)+f));
    vec2 aw=pos-m;pos+=aw/(length(aw)+.06)*.075*uOn*exp(-dot(aw,aw)*22.);
    float a=uTime*(.5+r)*(r2>.5?1.:-1.)+f,tip=.25+.75*abs(cos(uTime*(.8+r2)+f*2.));vec2 v=rot(a)*(q-pos)/z;v.x/=tip;if(dot(v,v)>5.)continue;
    float lf=leaf(v)*smoothstep(0.,.06,life)*smoothstep(1.,.9,life);vec3 lc=mix(uC[1],mix(uC[1],vec3(1.,.72,.30),.45),r2*step(.4,uC[1].r))*(.72+.28*tip);c=mix(c,lc,lf*.93);}
  c*=.985+.03*n(gl_FragCoord.xy*.35);o=vec4(c+(h(gl_FragCoord.xy)-.5)*.016,1.);
}`;

type Frame = { time: number; dt: number; w: number; h: number; mx: number; my: number; on: number };

/** "#rrggbb" to numbers from 0 to 1. */
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

/** Draws the scene behind the footer. It follows the pointer, rests off screen, and holds still when reduced motion is on. */
function runScene(host: HTMLElement, canvas: HTMLCanvasElement, frag: string, pictures: string[], focus: number, shift: number, values: (f: Frame) => Record<string, number | number[]>) {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: false });
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  const fall = () => {
    // Without WebGL the painting still shows, it just does not move.
    canvas.style.display = "none";
    if (pictures[0]) Object.assign(host.style, { backgroundImage: `url(${pictures[0]})`, backgroundSize: "max(100%, 840px) auto", backgroundPosition: `${focus * 100}% 100%`, backgroundRepeat: "no-repeat" });
  };
  if (!gl) {
    fall();
    return () => {};
  }
  const f: Frame = { time: 8, dt: 0, w: 0, h: 0, mx: 0.5, my: 0.5, on: 0 };
  const aim = { x: 0.5, y: 0.5, on: 0 };
  let prog: WebGLProgram | null = null, at: Record<string, WebGLUniformLocation | null> = {};
  let raf = 0, last = 0, seen = false, ready = 0, scale = 1, slow = 0;

  const start = () => {
    const p = gl.createProgram()!;
    for (const [type, src] of [
      [gl.VERTEX_SHADER, "void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.-1.,0.,1.);}"],
      [gl.FRAGMENT_SHADER, frag],
    ] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, "#version 300 es\nprecision highp float;\n" + src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn("Footer scene:", gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return fall();
    gl.useProgram(p);
    prog = p;
    at = {};
    ready = 0;
    pictures.forEach((src, i) => {
      const t = gl.createTexture();
      gl.uniform1i(gl.getUniformLocation(p, `uT${i}`), i);
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        if (prog !== p || gl.isContextLost()) return;
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, i ? gl.CLAMP_TO_EDGE : gl.MIRRORED_REPEAT);
        ready++;
        poke();
      };
      img.src = src;
    });
  };
  const poke = () => {
    if (raf || !seen) return;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  };
  function tick(now: number) {
    raf = 0;
    if (!gl || !prog || gl.isContextLost()) return;
    const gap = now - last;
    last = now;
    f.dt = still.matches ? 0 : Math.min(0.05, gap / 1000);
    f.time += f.dt;
    f.mx += (aim.x - f.mx) * 0.06;
    f.my += (aim.y - f.my) * 0.06;
    f.on += (aim.on - f.on) * 0.05;
    // A long run of slow frames lowers the resolution one step.
    slow = gap > 24 && gap < 200 ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow > 40 && scale > 0.4) {
      scale *= 0.8;
      slow = 0;
    }
    const k = Math.min(window.devicePixelRatio || 1, 2) * scale;
    const w = Math.max(2, Math.round(host.clientWidth * k)), h = Math.max(2, Math.round(host.clientHeight * k));
    if (w !== f.w || h !== f.h) {
      canvas.width = f.w = w;
      canvas.height = f.h = h;
      gl.viewport(0, 0, w, h);
    }
    // The painting is 3:2 and stands on the bottom edge. It never gets smaller than 560px high, so phones see a part of it.
    const ph = Math.max(w / 1.5, 560 * k), pw = ph * 1.5;
    const all: Record<string, number | number[]> = { uFit: [(focus * (pw - w)) / pw, shift, 1 / pw, 1 / ph], uTime: f.time, ...values(f) };
    for (const [name, v] of Object.entries(all)) {
      const l = (at[name] ??= gl.getUniformLocation(prog, name));
      if (typeof v === "number") gl.uniform1f(l, v);
      else if (v.length === 2) gl.uniform2fv(l, v);
      else if (v.length === 3) gl.uniform3fv(l, v);
      else gl.uniform4fv(l, v);
    }
    if (ready === pictures.length) {
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      canvas.style.opacity = "1";
    }
    if (seen && !still.matches && !document.hidden) raf = requestAnimationFrame(tick);
  }
  const move = (e: PointerEvent) => {
    const b = host.getBoundingClientRect();
    aim.x = (e.clientX - b.left) / b.width;
    aim.y = 1 - (e.clientY - b.top) / b.height;
    aim.on = 1;
    if (still.matches) poke();
  };
  const leave = () => void (aim.on = 0);
  const lost = (e: Event) => {
    e.preventDefault();
    prog = null;
  };
  const back = () => {
    start();
    poke();
  };
  start();
  const ro = new ResizeObserver(poke);
  const io = new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    poke();
  });
  ro.observe(host);
  io.observe(host);
  host.addEventListener("pointermove", move);
  host.addEventListener("pointerleave", leave);
  document.addEventListener("visibilitychange", poke);
  canvas.addEventListener("redraw", poke);
  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("webglcontextrestored", back);
  return () => {
    cancelAnimationFrame(raf);
    prog = null;
    ro.disconnect();
    io.disconnect();
    host.removeEventListener("pointermove", move);
    host.removeEventListener("pointerleave", leave);
    document.removeEventListener("visibilitychange", poke);
    canvas.removeEventListener("redraw", poke);
    canvas.removeEventListener("webglcontextlost", lost);
    canvas.removeEventListener("webglcontextrestored", back);
  };
}

const COLUMNS: Column[] = [
  { title: "Tea", links: [{ label: "Leaf", href: "#" }, { label: "Matcha", href: "#" }, { label: "Tea ware", href: "#" }] },
  { title: "House", links: [{ label: "Tea room", href: "#" }, { label: "Ceremony", href: "#" }, { label: "Journal", href: "#" }] },
];

/**
 * An ink wash landscape on soft paper. Leaves let go of the maple and drift over the page, mist moves between the peaks, and
 * a fishing boat slides across the lake. Move over it to blow the leaves around.
 *
 * Before you ship, copy maple.webp and sampan.webp into your own public folder and pass that folder as `from`.
 */
export function MapleFooter({
  brand = "Akiyo",
  line = "Tea from a quiet valley, picked by hand every autumn.",
  columns = COLUMNS,
  legal = [{ label: "Privacy", href: "#" }, { label: "Terms", href: "#" }],
  note = `© ${brand}. All rights reserved.`,
  look = "autumn",
  colors,
  from = PICTURES,
  className,
}: {
  brand?: string;
  line?: string;
  columns?: Column[];
  legal?: Link[];
  note?: string;
  look?: keyof typeof LOOKS;
  /** Paper, leaves and ink. Use it to match your brand. */
  colors?: string[];
  /** Folder that holds the pictures. */
  from?: string;
  className?: string;
}) {
  const host = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const ink = colors?.length === 3 ? colors : LOOKS[look] ?? LOOKS.autumn;
  const live = useRef(ink);

  useEffect(() => {
    live.current = ink;
    canvas.current?.dispatchEvent(new Event("redraw"));
  });

  useEffect(() => {
    if (!host.current || !canvas.current) return;
    return runScene(host.current, canvas.current, SCENE, ["maple", "sampan"].map((n) => `${from}${n}.webp`), 0.93, 0, (f) => {
      const c = live.current.map(rgb);
      return { "uC[0]": c[0], "uC[1]": c[1], "uC[2]": c[2], uP: [f.mx * f.w, f.my * f.h], uOn: f.on };
    });
  }, [from]);

  return (
    <footer ref={host} className={cn("@container relative isolate w-full overflow-hidden", className)} style={{ backgroundColor: ink[0], color: ink[2] }}>
      <canvas ref={canvas} aria-hidden className="absolute inset-0 -z-10 size-full opacity-0 transition-opacity duration-700" />
      <div className="px-6 pb-[32rem] pt-16 @3xl:min-h-[62cqw] @3xl:pb-[22cqw] @3xl:pl-[7cqw] @3xl:pt-[6cqw]">
        <div className="@3xl:w-[36cqw]">
          <p className="text-sm font-medium">{brand}</p>
          <p className="mt-6 max-w-[18ch] text-balance text-4xl leading-[1.08] tracking-tight @3xl:text-[3.4cqw]">{line}</p>
          <nav aria-label="Footer" className="mt-12 grid max-w-sm grid-cols-2 gap-8 text-[0.9375rem]">
          {columns.map((c) => (
            <div key={c.title}>
              <h3 className="font-medium">{c.title}</h3>
              <ul className="mt-3 space-y-1">
                {c.links.map((l) => (
                  <li key={l.label}>
                    <a href={l.href} className="inline-block py-0.5 rounded-sm opacity-75 transition-opacity hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current">{l.label}</a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          </nav>
          <div className="mt-12 flex flex-wrap gap-x-8 gap-y-2 text-xs">
          <p>{note}</p>
          <ul className="flex gap-6">
            {legal.map((l) => (
              <li key={l.label}>
                <a href={l.href} className="rounded-sm opacity-80 transition-opacity hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current">{l.label}</a>
              </li>
            ))}
          </ul>
        </div>
        </div>
      </div>
    </footer>
  );
}
