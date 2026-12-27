"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/* The ink and the paper. */
const LOOKS = {
  cobalt: ["#04309c", "#fdf0d2"],
  bottle: ["#0b4a3c", "#f6eedb"],
  oxblood: ["#6d1420", "#fbe9d6"],
  ink: ["#14161c", "#f0ece2"],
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
uniform vec3 uC[2];
float cone(vec2 v,vec2 d,float s){float x=dot(v,d),y=abs(v.x*d.y-v.y*d.x),w=.006+x*s;return x<0.?0.:smoothstep(w,w*.35,y)*exp(-x*1.25)*smoothstep(0.,.03,x);}
float tone(vec2 u){return smoothstep(.05,.92,texture(uT0,sky(u,.2)).r);}
void main(){
  vec2 uv=at(gl_FragCoord.xy),q=uv*vec2(1.5,1.),m=at(uP)*vec2(1.5,1.);
  float shore=.60+(uv.y-.30)*1.1,sea=smoothstep(.339,.332,uv.y)*smoothstep(shore,shore-.05,uv.x),near=1.-clamp(uv.y/.34,0.,1.);
  vec2 d=vec2(sin(uv.y*210.+uTime*.9+6.*n(uv*vec2(8.,36.)+uTime*.12))*.0011,sin(uv.x*22.-uTime*.7+uv.y*34.)*.0045*near)*sea;
  float t=tone(uv+d),air=smoothstep(.339,.345,uv.y);
  // Glints on the far water.
  t=max(t,sea*step(.80,n(vec2(uv.x*70.+uTime*.35,uv.y*300.))*n(vec2(uv.x*44.-uTime*.5,uv.y*210.+4.))*1.9)*.9*smoothstep(.12,.30,uv.y));
  // Stars, printed as small crosses.
  vec2 g=q*13.,id=floor(g),e=fract(g)-.5;float r=h(id);e-=(vec2(h(id+3.),h(id+8.))-.5)*.7;
  float st=max(smoothstep(.010,.004,abs(e.x))*smoothstep(.055,.03,abs(e.y)),smoothstep(.010,.004,abs(e.y))*smoothstep(.055,.03,abs(e.x)));
  t=max(t,st*step(r,.24)*smoothstep(.44,.52,uv.y)*smoothstep(.72,.66,uv.y)*(1.-smoothstep(.2,.5,t))*max(0.,.35+.55*sin(uTime*(.6+r*5.)+r*80.)));
  // The lamp: two beams that turn, or one that looks at the pointer.
  vec2 L=vec2(1.2475,.605),v=q-L;float a=uTime*.42,c=cos(a),s=abs(sin(a)),sp=.055+.30*s*s*s;
  float beam=(cone(v,normalize(vec2(c,.10*c)),sp)+cone(v,normalize(vec2(-c,-.03*c)),sp))*pow(abs(c),.6)*(1.-uOn);
  beam+=cone(v,normalize(m-L+1e-4),.085)*1.15*uOn;
  float line=smoothstep(.0,.35,min(beam,.56)-abs(fract((q.y-q.x*.02)*170.)-.5)*1.05);
  t=mix(t,1.,clamp(line*.62*air+beam*.55*sea*step(.35,t),0.,1.));
  t=max(t,exp(-dot(v,v)*2600.)+.5*s*s*exp(-dot(v,v)*900.)*(1.-uOn));
  // The mail ship. It comes out from behind the headland and leaves on the left.
  float go=mod(uTime*.011+.30,1.45),bob=sin(uTime*.8);vec2 sc=vec2(1.08-go,.359+.0012*bob),sz=vec2(.165,.093);
  float hide=smoothstep(.0,-.012,q.x-(.915+(q.y-.33)*1.5));
  vec2 fu=q-sc-vec2(.012,.040);float up=max(fu.x,0.),sw=.004+up*.16,sy=fu.y-up*.30-.010*sin(up*38.-uTime*.8);
  float sm=exp(-sy*sy/(sw*sw))*smoothstep(0.,.012,fu.x)*smoothstep(.36,.05,up)*smoothstep(.25,.62,fbm(vec2(up*22.-uTime*.5,fu.y*34.+3.)));
  t=mix(t,1.,smoothstep(.10,.42,sm-abs(fract(q.y*190.)-.5)*.55)*.85*hide);
  vec4 b=cut(uT1,q,sc,sz,.012*bob);t=mix(t,smoothstep(.06,.92,b.r/max(b.a,.01)),b.a*hide);
  vec3 col=mix(uC[0],uC[1],clamp(t,0.,1.));o=vec4(col+(h(gl_FragCoord.xy)-.5)*.022,1.);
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
  { title: "Voyages", links: [{ label: "Mail ships", href: "#" }, { label: "Islands", href: "#" }, { label: "Winter route", href: "#" }] },
  { title: "Company", links: [{ label: "About", href: "#" }, { label: "Harbours", href: "#" }, { label: "Careers", href: "#" }] },
  { title: "Help", links: [{ label: "Contact", href: "#" }, { label: "Timetable", href: "#" }, { label: "Lost property", href: "#" }] },
];

/**
 * A footer printed in two inks. The lamp turns and sweeps its light over the sea, a mail ship crosses with
 * smoke behind it, and the water never quite stops. Move over it and the lamp follows you.
 *
 * Before you ship, copy lighthouse.webp and steamer.webp into your own public folder and pass that folder as `from`.
 */
export function LighthouseFooter({
  brand = "Farwater",
  line = "Slow boats to quiet places. One letter a month, when the tide is right.",
  columns = COLUMNS,
  legal = [{ label: "Privacy", href: "#" }, { label: "Terms", href: "#" }],
  note = `© ${brand}. All rights reserved.`,
  look = "cobalt",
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
  /** The ink and the paper. Use it to match your brand. */
  colors?: string[];
  /** Folder that holds the pictures. */
  from?: string;
  /** Called with the address when someone signs up. */
  onSubscribe?: (email: string) => void | Promise<void>;
  className?: string;
}) {
  const host = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const ink = colors?.length === 2 ? colors : LOOKS[look] ?? LOOKS.cobalt;
  const live = useRef(ink);

  useEffect(() => {
    live.current = ink;
    canvas.current?.dispatchEvent(new Event("redraw"));
  });

  useEffect(() => {
    if (!host.current || !canvas.current) return;
    return runScene(host.current, canvas.current, SCENE, ["lighthouse", "steamer"].map((n) => `${from}${n}.webp`), 0.86, 0, (f) => {
      const c = live.current.map(rgb);
      return { "uC[0]": c[0], "uC[1]": c[1], uP: [f.mx * f.w, f.my * f.h], uOn: f.on };
    });
  }, [from]);

  return (
    <footer ref={host} className={cn("@container relative isolate w-full overflow-hidden", className)} style={{ backgroundColor: ink[0], color: ink[1] }}>
      <canvas ref={canvas} aria-hidden className="absolute inset-0 -z-10 size-full opacity-0 transition-opacity duration-700" />
      <div className="px-6 pb-[max(24rem,43cqw)] pt-14 @3xl:px-[6cqw]">
        <div className="grid gap-12 @3xl:grid-cols-[1.1fr_1.5fr] @3xl:gap-[8cqw]">
          <div>
            <p className="text-4xl leading-none tracking-tight">{brand}</p>
            <p className="mt-4 max-w-[34ch] text-pretty font-sans text-sm leading-relaxed opacity-80">{line}</p>
            <Signup onSubscribe={onSubscribe} className="mt-7" />
          </div>
          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-6 gap-y-10 font-sans text-sm @lg:grid-cols-3">
          {columns.map((c) => (
            <div key={c.title}>
              <h3 className="font-medium">{c.title}</h3>
              <ul className="mt-4 space-y-1.5">
                {c.links.map((l) => (
                  <li key={l.label}>
                    <a href={l.href} className="inline-block py-0.5 rounded-sm opacity-75 transition-opacity hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current">{l.label}</a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          </nav>
        </div>
        <div className="mt-8 flex flex-wrap justify-between gap-x-8 gap-y-2 border-t border-current/25 pt-4 font-sans text-xs">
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
      <label className="flex items-center gap-3 border-b border-current/40 pb-2 focus-within:border-current">
        <span className="sr-only">Email address</span>
        <input name="email" type="email" required autoComplete="email" placeholder="Email address" className="min-w-0 flex-1 bg-transparent font-sans text-base outline-none placeholder:text-current placeholder:opacity-60 @3xl:text-sm" />
        <button type="submit" disabled={state === "busy"} className="shrink-0 rounded-sm font-sans text-sm font-medium underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current">Sign up</button>
      </label>
      <p role="status" className="mt-2 min-h-5 text-xs">
        {state === "done" ? "Thank you. Look for us in your inbox." : state === "failed" ? "That did not work. Please try again." : ""}
      </p>
    </form>
  );
}
