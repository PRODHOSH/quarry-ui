"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/* Four inks: sky, fields, trees and paper. */
const LOOKS = {
  summer: ["#5a9ee2", "#6d7c38", "#f5764a", "#fbe8c4"],
  dusk: ["#8b7bd8", "#2f4a6b", "#ff8f6b", "#ffe9d6"],
  mint: ["#9fd8c4", "#2f6b52", "#f2a03d", "#fff6dd"],
  rose: ["#f4a9b8", "#7a3b52", "#e8432e", "#fff0e0"],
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
uniform vec3 uC[4];
// How much of each ink is on a spot, read back from the picture.
vec4 ink(vec3 c){vec3 a=c-vec3(.353,.620,.886),b=c-vec3(.440,.500,.235),d=c-vec3(.965,.470,.290),e=c-vec3(.985,.905,.765);
  vec4 w=exp(-vec4(dot(a,a),dot(b,b),dot(d,d),dot(e,e))*26.);return w/(w.x+w.y+w.z+w.w+1e-4);}
vec3 mixInk(vec4 w){return uC[0]*w.x+uC[1]*w.y+uC[2]*w.z+uC[3]*w.w;}
void main(){
  vec2 uv=at(gl_FragCoord.xy),q=uv*vec2(1.5,1.),m=at(uP)*vec2(1.5,1.);
  // Wind in the trees and in the grass at the front.
  float g=fbm(vec2(uv.x*3.-uTime*.30,uv.y*2.))-.45,tr=smoothstep(.335,.44,uv.y)*smoothstep(.60,.50,uv.y),bl=smoothstep(.24,.17,uv.x)*smoothstep(.20,.38,uv.y)*smoothstep(.56,.5,uv.y),gr=smoothstep(.14,.0,uv.y);
  vec2 d=vec2(g*2.+.45*sin(uTime*1.5+uv.x*26.+uv.y*18.),0.)*(.0030*max(tr,bl)+.0045*gr);
  // The plates slip towards the pointer.
  vec2 slip=(m-vec2(.75,.5))*.010*uOn+vec2(.0012,-.0008);
  vec4 w=ink(texture(uT0,sky(uv+d,.2)).rgb),w2=ink(texture(uT0,sky(uv+d+slip,.2)).rgb);
  vec3 c=mixInk(w);
  float open=smoothstep(.55,.9,w.x)*smoothstep(.0,.02,uv.y-.33)*(1.-smoothstep(.235,.20,uv.x)*step(uv.y,.56));
  // Flat paper clouds.
  for(int i=0;i<3;i++){float f=float(i),x=mod(.55+f*.71+uTime*(.0075+.002*f),2.2)-.35;vec2 v=(q-vec2(x,.570-.030*f))/(.085+.022*f);
    float body=length(v*vec2(.62,1.7))-.42;for(int j=0;j<4;j++){float k=float(j);body=min(body,length(v-vec2(-.42+k*.29,.10+.10*sin(k*2.1+f*3.)))-.19-.06*h(vec2(k,f)));}
    body=max(body,-v.y-.085);float cl=smoothstep(.02,-.02,body+.05*(n(q*150.)-.5));c=mix(c,uC[3],cl*open*.93);}
  // Balloons.
  for(int i=0;i<4;i++){float f=float(i),r=h(vec2(f,5.)),s=.060+.044*fract(f*.618+.45),k=fract(uTime*(.0060+.0016*r)+f*.26+.17);
    vec2 cc=vec2(.44+k*1.25,.33+.165*smoothstep(0.,.16,k)+.012*sin(uTime*.25+f*2.)+(.09-s)*.55);vec4 b=cut(uT1,q,cc,vec2(s*.74,s)*1.7,.05*sin(uTime*.5+f));
    vec4 bi=ink(b.rgb/max(b.a,.01));if(i==1)bi=bi.xzyw;c=mix(c,mixInk(bi),b.a*open);}
  // The coral plate goes on last, slightly off.
  c=mix(c,uC[2],w2.z*.95);c=mix(c,mix(c,uC[1],.55),w2.y*(1.-w.y)*uOn);
  float gn=n(gl_FragCoord.xy*.55)*.6+h(gl_FragCoord.xy)*.4;c=mix(c,uC[3],smoothstep(.80,.97,gn)*.16*(1.-w.w));
  o=vec4(c,1.);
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
  { title: "Shop", links: [{ label: "This week's box", href: "#" }, { label: "Orchard", href: "#" }, { label: "Gifts", href: "#" }] },
  { title: "Farm", links: [{ label: "Our fields", href: "#" }, { label: "Visit us", href: "#" }, { label: "Harvest diary", href: "#" }] },
  { title: "Help", links: [{ label: "Delivery", href: "#" }, { label: "Questions", href: "#" }, { label: "Say hello", href: "#" }] },
];

/**
 * Farmland printed in four inks, like an old riso poster. Balloons rise from behind the hills, clouds slide by, and the trees
 * lean in the wind. Move over it and the inks slip out of register, as they do in a real print.
 *
 * Before you ship, copy riso.webp and balloon.webp into your own public folder and pass that folder as `from`.
 */
export function HarvestFooter({
  brand = "Plottwell",
  line = "Good things grow slowly.",
  columns = COLUMNS,
  legal = [{ label: "Privacy", href: "#" }, { label: "Terms", href: "#" }],
  note = `© ${brand}. All rights reserved.`,
  look = "summer",
  colors,
  from = PICTURES,
  onSubscribe,
  className,
}: {
  brand?: string;
  line?: string;
  columns?: Column[];
  legal?: Link[];
  note?: string;
  look?: keyof typeof LOOKS;
  /** Four inks: sky, fields, trees and paper. Use it to match your brand. */
  colors?: string[];
  /** Folder that holds the pictures. */
  from?: string;
  /** Called with the address when someone signs up. */
  onSubscribe?: (email: string) => void | Promise<void>;
  className?: string;
}) {
  const host = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const ink = colors?.length === 4 ? colors : LOOKS[look] ?? LOOKS.summer;
  const live = useRef(ink);

  useEffect(() => {
    live.current = ink;
    canvas.current?.dispatchEvent(new Event("redraw"));
  });

  useEffect(() => {
    if (!host.current || !canvas.current) return;
    return runScene(host.current, canvas.current, SCENE, ["riso", "balloon"].map((n) => `${from}${n}.webp`), 0.62, 0, (f) => {
      const c = live.current.map(rgb);
      return { "uC[0]": c[0], "uC[1]": c[1], "uC[2]": c[2], "uC[3]": c[3], uP: [f.mx * f.w, f.my * f.h], uOn: f.on };
    });
  }, [from]);

  return (
    <footer ref={host} className={cn("@container relative isolate w-full overflow-hidden", className)} style={{ backgroundColor: ink[0], color: "#131a2b" }}>
      <canvas ref={canvas} aria-hidden className="absolute inset-0 -z-10 size-full opacity-0 transition-opacity duration-700" />
      <div className="px-6 pb-[max(21rem,41cqw)] pt-12 @3xl:px-[6cqw]">
        <div className="grid gap-12 @4xl:grid-cols-[1.35fr_1fr] @4xl:gap-[7cqw]">
          <div>
            <p className="mb-4 font-semibold">{brand}</p>
            <p className="max-w-[12ch] text-balance text-5xl font-semibold leading-[0.95] tracking-tight @3xl:text-7xl">{line}</p>
            <Signup onSubscribe={onSubscribe} className="mt-8 max-w-sm" />
          </div>
          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-6 gap-y-10 font-sans text-[0.9375rem] @lg:grid-cols-3 @4xl:pt-2">
          {columns.map((c) => (
            <div key={c.title}>
              <h3 className="font-semibold">{c.title}</h3>
              <ul className="mt-3 space-y-1">
                {c.links.map((l) => (
                  <li key={l.label}>
                    <a href={l.href} className="inline-block py-0.5 rounded-sm opacity-90 transition-opacity hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current">{l.label}</a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          </nav>
        </div>
        <div className="mt-6 flex flex-wrap gap-x-8 gap-y-2 font-sans text-sm">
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
    </footer>
  );
}

function Signup({ onSubscribe, className }: { onSubscribe?: (email: string) => void | Promise<void>; className?: string }) {
  const [state, setState] = useState<"idle" | "busy" | "done" | "failed">("idle");
  return (
    <form
      className={cn("max-w-xs", className)}
      onSubmit={async (e) => {
        e.preventDefault();
        const email = String(new FormData(e.currentTarget).get("email"));
        setState("busy");
        try {
          await onSubscribe?.(email);
          setState("done");
        } catch {
          setState("failed");
        }
      }}
    >
      <label className="flex items-center gap-2 rounded-full p-1.5 pl-5 bg-[#fff6e4] text-[#131a2b]">
        <span className="sr-only">Email address</span>
        <input name="email" type="email" required autoComplete="email" placeholder="Email address" className="min-w-0 flex-1 bg-transparent font-sans text-base outline-none placeholder:text-current placeholder:opacity-65 @3xl:text-sm" />
        <button type="submit" disabled={state === "busy"} className="h-10 shrink-0 rounded-full px-5 font-sans text-sm font-medium transition-transform active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current bg-[#131a2b] text-[#fff6e4]">Sign up</button>
      </label>
      <p role="status" className="mt-2 min-h-5 text-xs">
        {state === "done" ? "Thank you. Look for us in your inbox." : state === "failed" ? "That did not work. Please try again." : ""}
      </p>
    </form>
  );
}
