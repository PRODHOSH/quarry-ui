"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

const SHAPES = { dot: 0, square: 1, line: 2, cross: 3 };

const FRAG = `#version 300 es
precision highp float;
uniform vec2 uSize,uFrom,uTo,uPointer;uniform float uDpr,uCell,uTime,uMix,uOn,uGain,uTurn,uKeep,uReach;uniform int uShape;uniform vec3 uInk,uPaper;uniform float uClear,uFlip;uniform sampler2D uA,uB;out vec4 o;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec4 look(sampler2D t,vec2 p,vec2 fit){vec2 uv=(p/uSize-.5)*fit+.5;vec4 c=textureLod(t,uv,log2(max(1.,uCell*fit.x/uSize.x*float(textureSize(t,0).x))));return c*step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.);}
void main(){
  vec2 px=vec2(gl_FragCoord.x/uDpr,uSize.y-gl_FragCoord.y/uDpr);
  float s=sin(uTurn),c=cos(uTurn);mat2 r=mat2(c,s,-s,c);
  vec2 g=r*(px-uSize*.5)/uCell,id=floor(g)+.5,u=g-id,at=id*uCell*r+uSize*.5;
  // The hand lifts the dots it passes over and pushes them aside.
  vec2 away=at-uPointer;float near=uOn*exp(-dot(away,away)/(uReach*uReach));
  float wave=uOn*sin(length(away)*.09-uTime*5.)*exp(-length(away)/(uReach*1.7));
  vec2 from=at-away*near*.34;
  // Each dot changes over in its own moment, sweeping from the pointer or the middle.
  float turnAt=.55*clamp(length(at-mix(uSize*.5,uPointer,uOn))/length(uSize)*1.35,0.,1.)+.15*h(id);
  float k=smoothstep(turnAt,turnAt+.30,uMix),dip=1.-.85*sin(3.14159*k);
  vec4 a=look(uA,from,uFrom),b=look(uB,from,uTo),q=mix(a,b,k);
  float lum=dot(q.rgb,vec3(.3,.59,.11))/max(q.a,.001),dark=mix(1.-lum,lum,uFlip);
  dark=clamp((dark-.5)*uGain+.5,0.,1.)*q.a;
  float size=sqrt(dark)*.62*dip*(1.+near*.45+wave*.22),aa=.8/(uCell*uDpr),d;
  if(uShape==0)d=length(u);else if(uShape==1)d=max(abs(u.x),abs(u.y))*1.12;else if(uShape==2){d=abs(u.y);size=dark*.52*dip*(1.+near*.4+wave*.25);}else{vec2 v=abs(u);d=min(max(v.x*2.6,v.y),max(v.y*2.6,v.x))*1.05;}
  float ink=smoothstep(size+aa,size-aa,d)*step(.012,dark);
  vec3 col=mix(uInk,q.rgb/max(q.a,.001),uKeep);
  o=vec4(mix(uPaper*(1.-uClear),col,ink),mix(1.-uClear,1.,ink));
}`;

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

type Settings = { cell: number; angle: number; contrast: number; shape: keyof typeof SHAPES; ink: string; paper: string; invert: boolean; reach: number; fit: "cover" | "contain"; index: number };

/** One pass over one triangle. It rests off screen, and stops completely once nothing is moving. */
function runPrint(host: HTMLElement, canvas: HTMLCanvasElement, srcs: string[], state: () => Settings) {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: true });
  if (!gl) return () => {};
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  let prog: WebGLProgram | null = null, gone = false, raf = 0, last = 0, seen = false, time = 0, on = 0, mix = 1, from = -1, to = -1;
  const aim = { x: 0, y: 0, on: 0 }, at = { x: 0, y: 0 };
  let where: Record<string, WebGLUniformLocation | null> = {}, art: ({ tex: WebGLTexture; w: number; h: number } | undefined)[] = [];
  const imgs = srcs.map((src) => {
    const img = new Image();
    if (/^https?:/.test(src)) img.crossOrigin = "anonymous";
    img.src = src;
    return img;
  });
  const build = () => {
    const p = gl.createProgram()!;
    for (const [type, src] of [
      [gl.VERTEX_SHADER, "#version 300 es\nvoid main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.-1.,0.,1.);}"],
      [gl.FRAGMENT_SHADER, FRAG],
    ] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn("Dot print:", gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return;
    gl.useProgram(p);
    prog = p;
    where = {};
    art = [];
    from = to = -1;
    gl.uniform1i(gl.getUniformLocation(p, "uB"), 1);
    // A picture that cannot be read leaves the plain one in place.
    imgs.forEach((img, i) => void img.decode().then(() => {
      if (gone || prog !== p || gl.isContextLost()) return;
      const tex = gl.createTexture()!;
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      for (const wrap of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, wrap, gl.CLAMP_TO_EDGE);
      art[i] = { tex, w: img.naturalWidth || 1, h: img.naturalHeight || 1 };
      poke();
    }, () => {}));
  };
  const poke = () => {
    if (raf || !seen) return;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  };
  const u = (name: string) => (where[name] ??= gl.getUniformLocation(prog!, name));
  function tick(now: number) {
    raf = 0;
    if (gone || !gl || !prog || gl.isContextLost()) return;
    const s = state(), next = art[s.index], dt = Math.min(0.05, (now - last) / 1000), still = calm.matches;
    last = now;
    if (next && to !== s.index) {
      // The first picture grows out of blank paper. Later ones take over from the one before.
      from = to;
      to = s.index;
      mix = still ? 1 : 0;
    }
    if (to < 0) return;
    time += dt;
    mix = Math.min(1, mix + dt / 1.5);
    on += ((still ? 0 : aim.on) - on) * 0.1;
    at.x += (aim.x - at.x) * 0.22;
    at.y += (aim.y - at.y) * 0.22;
    const W = host.clientWidth, H = host.clientHeight, dpr = Math.min(window.devicePixelRatio || 1, 2), w = Math.round(W * dpr), h = Math.round(H * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
    const fit = (a: { w: number; h: number }) => {
      const box = W / H, pic = a.w / a.h;
      return (s.fit === "cover") === (box > pic) ? [1, pic / box] : [box / pic, 1];
    };
    const b = art[to]!, a = art[from] ?? b;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, a.tex);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, b.tex);
    gl.uniform2f(u("uSize"), W, H);
    // With nothing to change from, the old picture is moved out of sight.
    gl.uniform2fv(u("uFrom"), from < 0 ? [1e4, 1e4] : fit(a));
    gl.uniform2fv(u("uTo"), fit(b));
    gl.uniform2f(u("uPointer"), at.x, at.y);
    for (const [name, v] of Object.entries({ uDpr: dpr, uCell: Math.max(2, s.cell), uTime: time, uMix: mix, uOn: on, uGain: s.contrast, uTurn: (s.angle * Math.PI) / 180, uKeep: +(s.ink === "picture"), uReach: s.reach, uClear: +(s.paper === "transparent"), uFlip: +s.invert })) gl.uniform1f(u(name), v);
    gl.uniform1i(u("uShape"), SHAPES[s.shape] ?? 0);
    gl.uniform3fv(u("uInk"), rgb(s.ink === "picture" ? "#000000" : s.ink));
    gl.uniform3fv(u("uPaper"), rgb(s.paper === "transparent" ? "#000000" : s.paper));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    canvas.style.opacity = "1";
    host.dataset.printed = "";
    if (seen && !document.hidden && (mix < 1 || on > 0.004 || aim.on)) raf = requestAnimationFrame(tick);
  }
  const move = (e: PointerEvent) => {
    const b = host.getBoundingClientRect(), k = host.clientWidth / b.width, x = (e.clientX - b.left) * k, y = (e.clientY - b.top) * k;
    if (on < 0.02) Object.assign(at, { x, y });
    Object.assign(aim, { x, y, on: 1 });
    poke();
  };
  const leave = () => void (aim.on = 0);
  const lost = (e: Event) => {
    e.preventDefault();
    prog = null;
  };
  build();
  const ro = new ResizeObserver(poke);
  const io = new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    poke();
  });
  ro.observe(host);
  io.observe(host);
  host.addEventListener("pointermove", move);
  host.addEventListener("pointerleave", leave);
  host.addEventListener("pointercancel", leave);
  document.addEventListener("visibilitychange", poke);
  canvas.addEventListener("redraw", poke);
  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("webglcontextrestored", build);
  return () => {
    gone = true;
    cancelAnimationFrame(raf);
    ro.disconnect();
    io.disconnect();
    host.removeEventListener("pointermove", move);
    host.removeEventListener("pointerleave", leave);
    host.removeEventListener("pointercancel", leave);
    document.removeEventListener("visibilitychange", poke);
    canvas.removeEventListener("redraw", poke);
    canvas.removeEventListener("webglcontextlost", lost);
    canvas.removeEventListener("webglcontextrestored", build);
  };
}

/**
 * Prints any picture in live dots. Give it several and set `index`: the dots shrink and grow into the next one.
 * They swell and part under the cursor. Give it a size with a class, like `aspect-square` or `h-96`.
 */
export function DotPrint({
  src,
  alt,
  index = 0,
  cell = 7,
  angle = 0,
  shape = "dot",
  ink = "#14141a",
  paper = "transparent",
  contrast = 1.25,
  invert = false,
  reach = 90,
  fit = "cover",
  className,
  children,
}: {
  /** One picture or several. Pictures from another site must allow it to be read (CORS). */
  src: string | string[];
  /** What the picture shows. Leave it empty if it is only decoration. */
  alt: string;
  /** Which of the pictures to show. */
  index?: number;
  /** The space between dots, in pixels. */
  cell?: number;
  /** Turns the grid, in degrees. Print shops use 45. */
  angle?: number;
  shape?: keyof typeof SHAPES;
  /** A hex colour, or "picture" to keep the picture's own colours. */
  ink?: string;
  /** A hex colour, or "transparent". */
  paper?: string;
  contrast?: number;
  /** Prints the light parts instead of the dark ones, for dark pages. */
  invert?: boolean;
  /** How far the cursor reaches, in pixels. */
  reach?: number;
  fit?: "cover" | "contain";
  className?: string;
  /** Anything to place on top. */
  children?: React.ReactNode;
}) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const plain = useRef<HTMLImageElement>(null);
  const list = (Array.isArray(src) ? src : [src]).join("\n");
  const srcs = list.split("\n");
  const now = { cell, angle, contrast, shape, ink, paper, invert, reach, fit, index: Math.min(Math.max(0, index), srcs.length - 1) };
  const live = useRef<Settings>(now);

  useEffect(() => {
    live.current = now;
    canvas.current?.dispatchEvent(new Event("redraw"));
  });
  useEffect(() => {
    if (host.current && canvas.current) return runPrint(host.current, canvas.current, list.split("\n"), () => live.current);
  }, [list]);

  // A site that will not share its picture for printing will still show it, so ask again the ordinary way.
  const shown = srcs[now.index];
  useEffect(() => {
    const img = plain.current;
    if (!img) return;
    const retry = () => {
      if (!img.hasAttribute("crossorigin")) return;
      img.removeAttribute("crossorigin");
      img.src = shown;
    };
    if (img.complete && !img.naturalWidth) retry();
    img.addEventListener("error", retry);
    return () => img.removeEventListener("error", retry);
  }, [shown]);

  return (
    <div ref={host} className={cn("group/print relative isolate overflow-hidden", className)} style={{ backgroundColor: paper }}>
      {/* The plain picture shows until the dots are ready, and stays if they cannot be drawn. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img ref={plain} key={shown} src={shown} alt={alt} crossOrigin={/^https?:/.test(shown) ? "anonymous" : undefined} className={cn("absolute inset-0 -z-10 size-full transition-opacity duration-300 group-data-printed/print:opacity-0", fit === "cover" ? "object-cover" : "object-contain")} />
      <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 -z-10 size-full opacity-0 transition-opacity duration-300" />
      {children}
    </div>
  );
}
