"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/* Sky, cloud shadow and cloud light. */
const LOOKS = {
  dusk: ["#5b5099", "#8a5fa8", "#ffb98f"],
  noon: ["#2b74cc", "#78aeec", "#ffffff"],
  night: ["#0d1740", "#2b3f86", "#a9c4ff"],
  rose: ["#bd4771", "#c0629a", "#ffe0b8"],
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
float cloud(vec3 c){return smoothstep(.045,.16,distance(c,vec3(.361,.318,.600)));}
void main(){
  vec2 uv=at(gl_FragCoord.xy),q=uv*vec2(1.5,1.),m=at(uP)*vec2(1.5,1.);
  float low=smoothstep(.62,.0,uv.y);
  // Clouds never slide as one sheet. Every part swells on its own and the near ones move more.
  vec2 v=vec2(.030+.050*low,.004);float ph=uTime*.034,a=fract(ph),b=fract(ph+.5);
  vec2 sw=(vec2(fbm(uv*4.+uTime*.030),fbm(uv*4.+7.-uTime*.026))-.47)*.022*smoothstep(.66,.50,uv.y);
  vec3 c0=mix(texture(uT0,sky(uv+sw-v*(a-.5),.2)).rgb,texture(uT0,sky(uv+sw-v*(b-.5),.2)).rgb,abs(a*2.-1.));
  float cl=cloud(c0),l=dot(c0,vec3(.45,.40,.15));
  vec3 lit=mix(uC[1]*.86,uC[2],smoothstep(.36,.80,l));lit=mix(lit,vec3(1.),smoothstep(.74,.95,l)*.45);
  vec3 skyc=mix(uC[0],mix(uC[0],uC[2],.34),smoothstep(.62,.28,uv.y));vec3 c=skyc;
  // Stars.
  vec2 g=q*19.,id=floor(g),e=fract(g)-.5;float r=h(id);e-=(vec2(h(id+3.),h(id+8.))-.5)*.7;
  c+=smoothstep(.045,.0,length(e))*step(r,.26)*smoothstep(.40,.56,uv.y)*smoothstep(.70,.62,uv.y)*max(0.,.30+.45*sin(uTime*(.5+r*5.)+r*70.))*step(uC[0].b,.7);
  // Thin far clouds.
  c=mix(c,mix(uC[0],uC[2],.5),smoothstep(.56,.80,fbm(vec2(uv.x*2.4-uTime*.010,uv.y*13.)))*.30*smoothstep(.80,.60,uv.y)*smoothstep(.36,.5,uv.y));
  // The seaplane, with the clouds in front of it.
  float p=mod(uTime*.030+.26,2.1)-.25;float y=.520+.022*sin(uTime*.35)+.05*uOn*clamp(m.y-.52,-1.,1.),dy=.10*cos(uTime*.35)*.35+.22*uOn*clamp(m.y-.52,-.5,.5)*exp(-abs(m.x-p)*2.);
  vec2 pc=vec2(p,y);float tr=smoothstep(.0022,.0004,abs(q.y-(.520+.022*sin((uTime-(p-q.x)/.030)*.35)+(y-.520-.022*sin(uTime*.35)))-.004))*step(q.x,p-.045)*smoothstep(.50,.05,p-q.x);
  c=mix(c,vec3(1.),tr*.30);vec4 s=cut(uT1,q,pc,vec2(.105,.0525),-dy);c=mix(c,s.rgb/max(s.a,.01)*mix(vec3(1.),uC[2],.30)*mix(.72,1.,step(.5,uC[0].b)),s.a);
  c=mix(c,lit,cl);
  o=vec4(c+(h(gl_FragCoord.xy)-.5)*.016,1.);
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
  { title: "Fly", links: [{ label: "Destinations", href: "#" }, { label: "Sky map", href: "#" }, { label: "Gift a flight", href: "#" }] },
  { title: "Hangar", links: [{ label: "Our planes", href: "#" }, { label: "Safety", href: "#" }, { label: "Pilots", href: "#" }] },
  { title: "Company", links: [{ label: "About", href: "#" }, { label: "Press", href: "#" }, { label: "Careers", href: "#" }] },
  { title: "Help", links: [{ label: "Bookings", href: "#" }, { label: "Weather", href: "#" }, { label: "Contact", href: "#" }] },
];

/**
 * A sea of clouds, painted like the background of an animated film. The clouds swell and slide past at different speeds, stars come
 * and go, and a small seaplane flies out from behind them. It climbs and dives towards the pointer.
 *
 * Before you ship, copy cumulus.webp and seaplane.webp into your own public folder and pass that folder as `from`.
 */
export function CloudFooter({
  brand = "Nimbra",
  line = "Short flights over long clouds.",
  columns = COLUMNS,
  legal = [{ label: "Privacy", href: "#" }, { label: "Terms", href: "#" }],
  note = `© ${brand}. All rights reserved.`,
  look = "dusk",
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
  /** Sky, cloud shadow and cloud light. Use it to match your brand. */
  colors?: string[];
  /** Folder that holds the pictures. */
  from?: string;
  /** Called with the address when someone signs up. */
  onSubscribe?: (email: string) => void | Promise<void>;
  className?: string;
}) {
  const host = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const ink = colors?.length === 3 ? colors : LOOKS[look] ?? LOOKS.dusk;
  const live = useRef(ink);

  useEffect(() => {
    live.current = ink;
    canvas.current?.dispatchEvent(new Event("redraw"));
  });

  useEffect(() => {
    if (!host.current || !canvas.current) return;
    return runScene(host.current, canvas.current, SCENE, ["cumulus", "seaplane"].map((n) => `${from}${n}.webp`), 0.3, 0, (f) => {
      const c = live.current.map(rgb);
      return { "uC[0]": c[0], "uC[1]": c[1], "uC[2]": c[2], uP: [f.mx * f.w, f.my * f.h], uOn: f.on };
    });
  }, [from]);

  return (
    <footer ref={host} className={cn("@container relative isolate w-full overflow-hidden", className)} style={{ backgroundColor: ink[0], color: "#ffffff" }}>
      <canvas ref={canvas} aria-hidden className="absolute inset-0 -z-10 size-full opacity-0 transition-opacity duration-700" />
      <div className="px-6 pb-[max(22rem,41cqw)] pt-14 @3xl:px-[6cqw]">
        <div className="flex flex-col justify-between gap-8 @3xl:flex-row @3xl:items-start">
          <div>
            <p className="text-lg font-semibold">{brand}</p>
            <p className="mt-3 max-w-[18ch] text-balance text-4xl font-medium leading-[1.05] tracking-tight @3xl:text-5xl">{line}</p>
          </div>
          <Signup onSubscribe={onSubscribe} className="w-full max-w-sm @3xl:pt-1" />
        </div>
        <nav aria-label="Footer" className="mt-10 grid grid-cols-2 gap-x-6 gap-y-10 border-t border-white/25 pt-7 font-sans text-sm @3xl:grid-cols-4">
          {columns.map((c) => (
            <div key={c.title}>
              <h3 className="font-medium">{c.title}</h3>
              <ul className="mt-3 space-y-1">
                {c.links.map((l) => (
                  <li key={l.label}>
                    <a href={l.href} className="inline-block py-0.5 rounded-sm opacity-85 transition-opacity hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current">{l.label}</a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <div className="mt-8 flex flex-wrap gap-x-8 gap-y-2 font-sans text-xs">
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
      <label className="flex items-center gap-2 rounded-full p-1.5 pl-5 bg-white/15 text-white ring-1 ring-white/30 backdrop-blur-md">
        <span className="sr-only">Email address</span>
        <input name="email" type="email" required autoComplete="email" placeholder="Email address" className="min-w-0 flex-1 bg-transparent font-sans text-base outline-none placeholder:text-current placeholder:opacity-65 @3xl:text-sm" />
        <button type="submit" disabled={state === "busy"} className="h-10 shrink-0 rounded-full px-5 font-sans text-sm font-medium transition-transform active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current bg-white text-[#2a2350]">Sign up</button>
      </label>
      <p role="status" className="mt-2 min-h-5 text-xs">
        {state === "done" ? "Thank you. Look for us in your inbox." : state === "failed" ? "That did not work. Please try again." : ""}
      </p>
    </form>
  );
}
