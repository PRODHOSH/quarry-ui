"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/* Tint of the dark parts and of the light parts. */
const LOOKS = {
  dusk: ["#ffffff", "#ffffff"],
  teal: ["#7fe0e0", "#d8fff0"],
  ember: ["#ff9a70", "#ffe2b0"],
  moon: ["#8fa4d8", "#dfe8ff"],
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
float seg(vec2 p,vec2 a,vec2 b){vec2 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));}
void main(){
  vec2 uv=at(gl_FragCoord.xy),q=uv*vec2(1.5,1.),m=at(uP)*vec2(1.5,1.);
  float hill=.215-.42*pow(max(uv.x-.62,0.),2.)-.30*pow(max(.62-uv.x,0.),2.),gr=smoothstep(.02,-.05,uv.y-hill),g=fbm(vec2(uv.x*4.-uTime*.45,uv.y*5.))-.45;
  vec2 d=vec2(g*2.6+.4*sin(uTime*1.7+uv.x*60.+uv.y*30.),0.)*.0040*gr;
  // The painted sky moves like wind, along its own brush strokes.
  float up=smoothstep(.30,.60,uv.y);vec2 v=vec2(.022,-.005)*up;float ph=uTime*.05,a=fract(ph),b=fract(ph+.5);
  vec3 c=mix(texture(uT0,sky(uv+d-v*(a-.5),.06)).rgb,texture(uT0,sky(uv+d-v*(b-.5),.06)).rgb,abs(a*2.-1.));
  c=mix(c,texture(uT0,uv+d).rgb,1.-up);
  vec2 s=q*17.,id=floor(s),e=fract(s)-.5;float r=h(id);e-=(vec2(h(id+3.),h(id+8.))-.5)*.7;c+=vec3(1.,.93,.80)*smoothstep(.05,.0,length(e))*step(r,.22)*smoothstep(.42,.55,uv.y)*smoothstep(.72,.66,uv.y)*max(0.,.30+.40*sin(uTime*(.5+r*4.)+r*70.));
  // The whale. Its back bends in a slow wave that grows towards the tail.
  vec2 aim=clamp(m,vec2(.30,.47),vec2(1.25,.66)),w=mix(vec2(.52+.055*sin(uTime*.17),.555+.018*sin(uTime*.31)),aim,uOn*.38);
  float tilt=.07*sin(uTime*.31+.8);vec2 z=vec2(.40,.1917),l=rot(tilt)*(q-w)/z;
  float tail=smoothstep(-.30,.5,l.x);l.y-=.085*tail*tail*sin(uTime*1.05-l.x*3.2)+.012*sin(uTime*1.05);
  vec2 wu=l+.5;vec2 ed=smoothstep(vec2(0.),vec2(.01),wu)*smoothstep(vec2(1.),vec2(.99),wu);vec4 wh=texture(uT1,clamp(wu,0.,1.))*ed.x*ed.y;
  // The string: from the raised hand to the chin, with slack.
  vec2 A=vec2(.9045,.4165),B=w+rot(-tilt)*(vec2(-.17,-.10)*z)+vec2(0.,.012*sin(uTime*1.05)*z.y),M=mix(A,B,.5)-vec2(0.,.040+.012*sin(uTime*.5));float ds=9.;vec2 p0=A;
  for(int i=1;i<=14;i++){float t=float(i)/14.;vec2 p1=mix(mix(A,M,t),mix(M,B,t),t);ds=min(ds,seg(q,p0,p1));p0=p1;}
  float px=uFit.w;c=mix(c,vec3(1.,.95,.86),smoothstep(px*1.5,px*.5,ds)*.75);
  vec3 wc=wh.rgb/max(wh.a,.01);wc=mix(wc,wc*vec3(.95,.86,1.10),.5);wc+=vec3(.50,.20,.30)*.28*smoothstep(.55,.15,wu.y)*(1.-dot(wc,vec3(.33)));
  c=mix(c,wc,wh.a);
  float L=dot(c,vec3(.3,.55,.15));c*=mix(uC[0],uC[1],smoothstep(.1,.7,L));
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
  { title: "Studio", links: [{ label: "Work", href: "#" }, { label: "About", href: "#" }, { label: "Journal", href: "#" }, { label: "Shop", href: "#" }] },
  { title: "Follow", links: [{ label: "Instagram", href: "#" }, { label: "YouTube", href: "#" }, { label: "Letterboxd", href: "#" }] },
];

/**
 * Someone on a hill, flying a whale on a string. It swims slowly through an oil painted evening, the string slackens and
 * tightens, and the grass bends. The whale turns up to meet the pointer.
 *
 * Before you ship, copy hill.webp and whale.webp into your own public folder and pass that folder as `from`.
 */
export function WhaleFooter({
  brand = "Bigsmall",
  line = "Hold on to the big ideas.",
  columns = COLUMNS,
  legal = [{ label: "Privacy", href: "#" }, { label: "Terms", href: "#" }],
  note = `© ${brand}. All rights reserved.`,
  look = "dusk",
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
  /** Tint of the dark parts and of the light parts. Use it to match your brand. */
  colors?: string[];
  /** Folder that holds the pictures. */
  from?: string;
  className?: string;
}) {
  const host = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const ink = colors?.length === 2 ? colors : LOOKS[look] ?? LOOKS.dusk;
  const live = useRef(ink);

  useEffect(() => {
    live.current = ink;
    canvas.current?.dispatchEvent(new Event("redraw"));
  });

  useEffect(() => {
    if (!host.current || !canvas.current) return;
    return runScene(host.current, canvas.current, SCENE, ["hill", "whale"].map((n) => `${from}${n}.webp`), 0.4, 0, (f) => {
      const c = live.current.map(rgb);
      return { "uC[0]": c[0], "uC[1]": c[1], uP: [f.mx * f.w, f.my * f.h], uOn: f.on };
    });
  }, [from]);

  return (
    <footer ref={host} className={cn("@container relative isolate w-full overflow-hidden", className)} style={{ backgroundColor: "#241b63", color: "#ffffff" }}>
      <canvas ref={canvas} aria-hidden className="absolute inset-0 -z-10 size-full opacity-0 transition-opacity duration-700" />
      <div className="flex flex-col items-center px-6 pb-[max(23rem,45cqw)] pt-16 text-center @3xl:px-[6cqw]">
        <p className="text-base font-semibold">{brand}</p>
        <p className="mt-5 max-w-[14ch] text-balance text-5xl font-semibold leading-[0.98] tracking-tight @3xl:text-[5.6cqw]">{line}</p>
        <nav aria-label="Footer" className="mt-8 flex flex-col gap-3 text-[0.9375rem] @3xl:flex-row @3xl:gap-10">
          {columns.map((c) => (
            <ul key={c.title} aria-label={c.title} className="flex flex-wrap justify-center gap-x-6 gap-y-2">
              {c.links.map((l) => (
                <li key={l.label}>
                  <a href={l.href} className="inline-block py-1 rounded-sm opacity-90 transition-opacity hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current">{l.label}</a>
                </li>
              ))}
            </ul>
          ))}
        </nav>
        <div className="mt-5 flex flex-wrap justify-center gap-x-6 gap-y-2 text-xs">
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
