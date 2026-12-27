"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/* Tint of the wall and colour of the light. */
const LOOKS = {
  plaster: ["#ffffff", "#ffb45e"],
  clay: ["#f0c4a4", "#ffa64a"],
  sage: ["#cfdcc4", "#ffc46a"],
  sky: ["#c6d8ea", "#ffbe70"],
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
uniform vec3 uC[2];uniform float uLit,uAng,uTall;uniform vec2 uHang;
void main(){
  vec2 uv=at(gl_FragCoord.xy),q=uv*vec2(1.5,1.);
  // Leaves of the potted tree and the shadow above it move in the same wind.
  float g=fbm(vec2(uv.x*3.-uTime*.25,uv.y*3.))-.45,tr=smoothstep(.17,.05,length((uv-vec2(.85,.56))*vec2(1.,.75))),sh=smoothstep(.62,.80,uv.y)*smoothstep(.50,.62,uv.x);
  vec2 d=vec2(g*2.+.5*sin(uTime*1.3+uv.x*30.+uv.y*22.),.6*g)*(.0032*tr+.0100*sh);
  // Above the picture the plain left part of the wall carries on.
  vec3 day=mix(texture(uT0,uv+d).rgb,texture(uT0,vec2(.04+uv.x*.38,1.-abs(fract(uv.y*.9+.36)*2.-1.)*.42-.06)).rgb,smoothstep(.62,.74,uv.y)*smoothstep(1.02,1.06,uFit.y+uTall*uFit.w));day*=uC[0];
  // The lantern hangs from uHang.
  float len=uHang.y-.425;vec2 pin=uHang,v=rot(-uAng)*(q-pin);vec2 z=vec2(.232,.3683),lc=vec2(0.,-len);
  vec4 b=cut(uT1,v,lc,z,0.);float top=lc.y+z.y*.5;
  // Its shadow on the wall, soft and to the right, only while the lamp is off.
  vec2 so=v-vec2(.060,-.045);float body=smoothstep(.150,.045,length((so-lc-vec2(0.,.045))*vec2(1.,1.12))),cs=smoothstep(.010,.0,abs(so.x))*step(top,so.y)*step(so.y,.02);
  float ledge=smoothstep(.075,.085,uv.y);day*=1.-(.30*body+.10*cs)*(1.-uLit)*ledge;
  // Switched on: the wall falls dark and the paper glows onto it.
  vec2 lamp=pin+rot(uAng)*(lc+vec2(0.,.045));float r=length(q-lamp),fl=1.+.018*sin(uTime*7.)*n(vec2(uTime*3.,1.));
  vec3 lin=day*day;vec3 night=lin*vec3(.030,.036,.062)+lin*uC[1]*uC[1]*(1.35*exp(-r*r*16.)+.34*exp(-r*2.6))*fl;
  vec3 c=mix(day,sqrt(night),uLit);
  // Cord and lantern.
  float cord=smoothstep(uFit.w*1.9,uFit.w*.8,abs(v.x))*step(top-.006,v.y)*step(v.y,0.);c=mix(c,mix(vec3(.20,.16,.13),vec3(.09,.07,.06),uLit),cord);
  vec3 lp=b.rgb/max(b.a,.01);float paper=smoothstep(.45,.75,lp.r)*smoothstep(.118,.10,length((v-lc-vec2(0.,.045))*vec2(1.,1.05)));
  float hot=exp(-dot((v-lc-vec2(0.,.035))*vec2(1.,1.1),(v-lc-vec2(0.,.035)))*70.);
  vec3 on=lp*lp*uC[1]*(.50+2.4*hot)*mix(.55,1.75,paper)*fl;c=mix(c,mix(lp*mix(vec3(1.),uC[0],.4)*.97,sqrt(min(on,vec3(1.3))),uLit),b.a);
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
  { title: "Rooms", links: [{ label: "Paper", href: "#" }, { label: "Bamboo", href: "#" }, { label: "Linen", href: "#" }] },
  { title: "Studio", links: [{ label: "How we make", href: "#" }, { label: "Repairs", href: "#" }, { label: "Visit", href: "#" }] },
];

/**
 * A paper lantern in front of a plaster wall. Push it with the pointer and it swings. Press it and it switches on: the
 * day fades, the wall catches the light, and the text changes colour with it.
 *
 * Before you ship, copy wall.webp and lantern.webp into your own public folder and pass that folder as `from`.
 */
export function LanternFooter({
  brand = "Evenfall",
  line = "Lamps for the end of the day.",
  columns = COLUMNS,
  legal = [{ label: "Privacy", href: "#" }, { label: "Terms", href: "#" }],
  note = `© ${brand}. All rights reserved.`,
  look = "plaster",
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
  /** Tint of the wall and colour of the light. Use it to match your brand. */
  colors?: string[];
  /** Folder that holds the pictures. */
  from?: string;
  className?: string;
}) {
  const host = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const ink = colors?.length === 2 ? colors : LOOKS[look] ?? LOOKS.plaster;
  const live = useRef(ink);
  const [lit, setLit] = useState(false);
  const wanted = useRef(lit);
  const lamp = useRef<HTMLButtonElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const push = useRef(0);

  useEffect(() => {
    live.current = ink;
    canvas.current?.dispatchEvent(new Event("redraw"));
  });

  useEffect(() => {
    if (!host.current || !canvas.current) return;
    // The swing: an angle, its speed, and how far the light has come on.
    let angle = 0.05, speed = 0, light = 0, before = 0.5;
    return runScene(host.current, canvas.current, SCENE, ["wall", "lantern"].map((n) => `${from}${n}.webp`), 0.86, 0, (f) => {
      const c = live.current.map(rgb), box = host.current!, k = f.w / box.clientWidth;
      const high = Math.max(f.w / 1.5, 560 * k), left = 0.86 * (high * 1.5 - f.w);
      // On wide screens the cord comes from the top edge, on phones from the line under the links.
      const top = box.clientWidth >= 768 ? f.h : f.h - (rail.current!.getBoundingClientRect().bottom - box.getBoundingClientRect().top) * k;
      const x = 0.93, y = top / high, reach = y - 0.425 - 0.045;
      const px = x * high - left + Math.sin(angle) * reach * high, py = top - Math.cos(angle) * reach * high;
      const near = Math.hypot(f.mx * f.w - px, f.my * f.h - py) < 0.15 * high;
      if (near) speed += (f.mx - before) * 9 * f.on;
      before = f.mx;
      speed += push.current;
      push.current = 0;
      speed += (-7 * Math.sin(angle) - 0.45 * speed + 0.10 * Math.sin(f.time * 0.7)) * f.dt;
      angle = Math.max(-0.6, Math.min(0.6, angle + speed * f.dt));
      light += ((wanted.current ? 1 : 0) - light) * (f.dt ? Math.min(1, f.dt * 5) : 1);
      const b = lamp.current;
      if (b) {
        const size = (0.23 * high) / k;
        Object.assign(b.style, { display: "block", width: `${size}px`, height: `${size}px`, transform: `translate(${px / k - size / 2}px, ${(f.h - py) / k - size / 2}px)` });
      }
      return { "uC[0]": c[0], "uC[1]": c[1], uP: [0, 0], uOn: 0, uLit: light, uAng: angle, uTall: f.h, uHang: [x, y] };
    });
  }, [from]);

  return (
    <footer
      ref={host}
      className={cn("@container relative isolate w-full overflow-hidden transition-colors duration-700", className)}
      style={{ backgroundColor: lit ? "#1b130d" : "#d9d0c4", color: lit ? "#ffe8cc" : "#2a231d" }}
    >
      <canvas ref={canvas} aria-hidden className="absolute inset-0 -z-10 size-full opacity-0 transition-opacity duration-700" />
      <button
        ref={lamp}
        type="button"
        aria-pressed={lit}
        aria-label="Lantern"
        title={lit ? "Switch off" : "Switch on"}
        onClick={() => {
          wanted.current = !lit;
          push.current = lit ? -0.5 : 0.5;
          setLit(!lit);
        }}
        className="absolute left-0 top-0 hidden cursor-pointer rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current"
      />
      <div className="px-6 pb-[24rem] pt-14 @3xl:min-h-[63cqw] @3xl:pb-[13cqw] @3xl:pl-[7cqw] @3xl:pt-[6cqw]">
        <div className="pointer-events-none relative @3xl:w-[40cqw] [&_a]:pointer-events-auto">
          <p className="text-base font-semibold">{brand}</p>
          <p className="mt-6 max-w-[13ch] text-balance text-5xl font-medium leading-[1.0] tracking-tight @3xl:text-[4.8cqw]">{line}</p>
          <nav aria-label="Footer" className="mt-12 grid max-w-sm grid-cols-2 gap-8 text-[0.9375rem]">
          {columns.map((c) => (
            <div key={c.title}>
              <h3 className="font-semibold">{c.title}</h3>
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
          <div className="mt-10 flex flex-wrap gap-x-8 gap-y-2 text-xs">
          <p>{note}</p>
          <ul className="flex gap-6">
            {legal.map((l) => (
              <li key={l.label}>
                <a href={l.href} className="rounded-sm opacity-80 transition-opacity hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current">{l.label}</a>
              </li>
            ))}
          </ul>
        </div>
          <div ref={rail} className="mt-6 border-t border-current/30 @3xl:hidden" />
        </div>
      </div>
    </footer>
  );
}
