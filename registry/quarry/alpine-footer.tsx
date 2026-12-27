"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/* The ink and the paper. */
const LOOKS = {
  pine: ["#12523f", "#fbead0"],
  lake: ["#17478f", "#f3efe2"],
  rust: ["#8f3414", "#fbe8cf"],
  night: ["#f3e8cf", "#0f2130"],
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
float tone(vec2 u){return smoothstep(.16,.90,texture(uT0,sky(u,.2)).r);}
// The rope between the station and the far ridge, with a little slack.
float rope(float x,float k){float t=(x-.26)/1.30;return .372+.228*t-k*t*(1.-t)*.17+.006*k;}
void main(){
  vec2 uv=at(gl_FragCoord.xy),q=uv*vec2(1.5,1.),m=at(uP)*vec2(1.5,1.);
  float t=tone(uv);
  // Trees move a little in the front, the river glitters.
  float fr=smoothstep(.26,.05,uv.y);vec2 d=vec2(sin(uTime*1.3+uv.x*40.+uv.y*20.)*.0011+(fbm(uv*vec2(5.,3.)-vec2(uTime*.25,0.))-.45)*.004,0.)*fr;t=tone(uv+d);
  // Mist, made of the same lines as the drawing.
  float lay=exp(-pow((uv.y-.335-.03*sin(uv.x*5.+uTime*.05))/.050,2.))+.8*exp(-pow((uv.y-.455)/.030,2.))*smoothstep(.25,.5,uv.x)*smoothstep(.95,.7,uv.x);
  float mi=lay*smoothstep(.34,.72,fbm(vec2(uv.x*4.2-uTime*.030,uv.y*13.+uTime*.012)));
  t=mix(t,1.,smoothstep(0.,.5,mi*1.5-abs(fract(q.y*200.)-.5)*.6)*.92);
  // Ropes and cabins. One goes up while the other comes down.
  float w=fwidth(q.y);
  for(int i=0;i<2;i++){float f=float(i),k=1.+f*.42,y=rope(q.x,k);
    t=mix(t,0.,smoothstep(w*1.6,w*.4,abs(q.y-y))*step(.27,q.x)*.95);}
  for(int i=0;i<2;i++){float f=float(i),k=1.+f*.42,p=mod(uTime*.0125+.33+f*.5,2.);p=p<1.?p:2.-p;p=smoothstep(0.,1.,p);
    float x=.30+p*1.26,y=rope(x,k),s=.078-.020*p;vec2 sz=vec2(s*.60,s)*1.18;
    float sw=.05*sin(uTime*1.1+f*2.)+.22*uOn*clamp((m.x-x)*1.4,-1.,1.)*exp(-abs(m.x-x)*2.2);
    vec2 pin=vec2(x,y),v=rot(-sw)*(q-pin)+pin;vec4 b=cut(uT1,v,pin-vec2(0.,sz.y*.44),sz,0.);
    float bt=smoothstep(.10,.92,b.r/max(b.a,.01));t=mix(t,bt,b.a*step(.255,q.x));}
  // A few birds.
  for(int i=0;i<6;i++){float f=float(i);vec2 c=vec2(mod(uTime*.016+f*.030+h(vec2(f,2.))*.03+.62,1.9)-.2,.548+.010*sin(uTime*.22+f)+.024*h(vec2(f,7.)));vec2 v=(q-c)*vec2(1.,1.);
    float fl=sin(uTime*(5.+h(vec2(f)))+f*2.),y=abs(v.x)*(.35+.55*fl)-v.x*v.x*22.;t=mix(t,0.,smoothstep(.0016,.0006,abs(v.y-y))*step(abs(v.x),.0100)*smoothstep(.50,.62,q.x)*smoothstep(1.40,1.25,q.x));}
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
  { title: "Stay", links: [{ label: "Rooms", href: "#" }, { label: "The sauna", href: "#" }, { label: "Half board", href: "#" }] },
  { title: "Mountain", links: [{ label: "Lifts today", href: "#" }, { label: "Trails", href: "#" }, { label: "Snow report", href: "#" }] },
  { title: "House", links: [{ label: "Our story", href: "#" }, { label: "Journal", href: "#" }, { label: "Gift cards", href: "#" }] },
  { title: "Contact", links: [{ label: "Write to us", href: "#" }, { label: "Call us", href: "#" }, { label: "How to get here", href: "#" }] },
];

/**
 * A mountain valley engraved in one ink. Two cable cars pass each other over the forest, mist slides between the
 * slopes, and birds cross the sky. Move over it and the cabins sway.
 *
 * Before you ship, copy alps.webp and cabin.webp into your own public folder and pass that folder as `from`.
 */
export function AlpineFooter({
  brand = "Oberhalm",
  line = "A small hotel at the top station. The last cabin leaves at nine.",
  columns = COLUMNS,
  legal = [{ label: "Privacy", href: "#" }, { label: "Terms", href: "#" }],
  note = `© ${brand}. All rights reserved.`,
  look = "pine",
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
  /** The ink and the paper. Use it to match your brand. */
  colors?: string[];
  /** Folder that holds the pictures. */
  from?: string;
  className?: string;
}) {
  const host = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const ink = colors?.length === 2 ? colors : LOOKS[look] ?? LOOKS.pine;
  const live = useRef(ink);

  useEffect(() => {
    live.current = ink;
    canvas.current?.dispatchEvent(new Event("redraw"));
  });

  useEffect(() => {
    if (!host.current || !canvas.current) return;
    return runScene(host.current, canvas.current, SCENE, ["alps", "cabin"].map((n) => `${from}${n}.webp`), 0.18, 0, (f) => {
      const c = live.current.map(rgb);
      return { "uC[0]": c[0], "uC[1]": c[1], uP: [f.mx * f.w, f.my * f.h], uOn: f.on };
    });
  }, [from]);

  return (
    <footer ref={host} className={cn("@container relative isolate w-full overflow-hidden", className)} style={{ backgroundColor: ink[1], color: ink[0] }}>
      <canvas ref={canvas} aria-hidden className="absolute inset-0 -z-10 size-full opacity-0 transition-opacity duration-700" />
      <div className="px-6 pb-[max(22rem,41cqw)] pt-12 @3xl:px-[5cqw]">
        <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-4 pb-8">
          <p className="text-5xl leading-none tracking-tight @3xl:text-6xl">{brand}</p>
          <p className="max-w-[34ch] text-pretty font-sans text-sm leading-relaxed">{line}</p>
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 border-l border-t border-current/30 font-sans text-sm @3xl:grid-cols-4 [&>div]:border-b [&>div]:border-r [&>div]:border-current/30 [&>div]:p-5">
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
        <div className="mt-4 flex flex-wrap justify-between gap-x-8 gap-y-2 font-sans text-xs">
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
