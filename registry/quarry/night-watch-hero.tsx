"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/* Lit window, ink on it, and the tint of the evening. */
const LOOKS = {
  dusk: { lamp: "#ffbe5c", ink: "#1b1206", tint: [1, 1, 1] },
  frost: { lamp: "#ffd9a0", ink: "#17140d", tint: [0.9, 1.02, 1.2] },
  ember: { lamp: "#ff9d5c", ink: "#210d03", tint: [1.16, 0.96, 0.88] },
};

type Link = { label: string; href: string };

const HOUSES = 10; // how many groups of windows the map can switch off

/* The painting is 1536 wide. Its first 1088 rows are spare sky for tall screens, the scene is the 1024 below. */
const SCENE = `#version 300 es
precision highp float;
uniform vec2 uSize;uniform vec4 uFit,uText;uniform float uDpr,uTime,uNight,uEye;uniform vec2 uLook,uDrift;uniform vec3 uTint;uniform sampler2D uArt,uMap,uLid,uDark;out vec4 o;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return n(p)*.55+n(p*2.1+7.)*.3+n(p*4.3+3.)*.15;}
void main(){
  vec2 px=vec2(gl_FragCoord.x/uDpr,uSize.y-gl_FragCoord.y/uDpr);
  vec2 p=(px-uFit.xy)/uFit.z; // in pixels of the painting, with 0 at the top of the scene
  float depth=texture(uMap,p/vec2(1536.,1024.)).b*step(0.,p.y);
  p+=uDrift*(depth-.35)*13.;
  // The cat breathes, and the village on it rides along.
  vec2 v=p-vec2(1120.,640.);float body=exp(-dot(v*vec2(.92,1.25),v*vec2(.92,1.25))/210000.);
  p-=v*body*(.010+.010*sin(uTime*1.18))*vec2(.55,1.1);
  // An ear flicks now and then.
  float beat=mod(uTime,7.3)-5.2,flick=beat>0.?sin(beat*17.)*exp(-beat*3.6)*.13:0.;
  vec2 e=p-vec2(1296.,590.);float ear=smoothstep(215.,70.,length((p-vec2(1262.,470.))*vec2(1.25,1.)));
  p-=vec2(-e.y,e.x)*flick*ear;
  // Wind in the grass.
  float grass=smoothstep(800.,1000.,p.y);
  p.x+=grass*(n(vec2(p.x*.012-uTime*.9,p.y*.02))-.5)*13.;
  vec2 uv=vec2(p.x/1536.,(p.y+1088.)/2112.);
  vec2 gx=vec2(1./uFit.z/uDpr/1536.,0.),gy=vec2(0.,1./uFit.z/uDpr/2112.);
  vec3 col=textureGrad(uArt,uv,gx,gy).rgb;
  // The eye follows, then the lid goes over it.
  vec2 q=(p-vec2(1088.,532.))/vec2(320.,240.);
  if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){
    vec2 c=p-vec2(1243.,640.);float iris=exp(-dot(c,c)/620.);
    vec3 open=textureGrad(uArt,uv-uLook*iris*vec2(7.,4.)/vec2(1536.,2112.),gx,gy).rgb;
    open*=1.+.6*uNight*iris;
    vec2 d=(p-vec2(1246.,642.))*vec2(1.,1.12);float soft=smoothstep(92.,58.,length(d));
    float slant=(p.y-640.)-(p.x-1243.)*.55,wipe=smoothstep(-6.,6.,slant+34.-uEye*78.);
    col=mix(open,textureLod(uLid,q,0.).rgb,soft*wipe);
  }
  col*=uTint;
  vec3 m=texture(uMap,p/vec2(1536.,1024.)).rgb*step(0.,p.y);
  float glass=smoothstep(.52,.72,m.r),glow=min(m.r*2.,1.);
  float dark=smoothstep(m.g-.05,m.g+.03,uNight*1.12);
  float lum=dot(col,vec3(.3,.55,.15));
  // Night comes down over the whole painting.
  vec3 late=mix(vec3(lum),col,.62)*vec3(.30,.44,.66)+vec3(.0,.006,.018);
  vec3 scene=mix(col,late,uNight);
  float quiver=.94+.06*n(vec2(uTime*3.,m.g*90.));
  vec3 lit=mix(scene,col*quiver*1.08,max(glass,glow*.55))+vec3(1.,.55,.18)*glow*(1.-glass)*.16*uNight;
  // The village was painted a second time with its lamps off. Each house changes over in its own time.
  vec2 k=(p-vec2(640.,440.))/vec2(544.,384.);vec2 rim=smoothstep(0.,.08,k)*smoothstep(1.,.92,k);
  vec3 off=textureLod(uDark,clamp(k,0.,1.),0.).rgb*uTint;float ol=dot(off,vec3(.3,.55,.15));
  off=mix(off,mix(vec3(ol),off,.62)*vec3(.30,.44,.66)+vec3(.0,.006,.018),uNight);
  vec3 shut=mix(scene,off,rim.x*rim.y*smoothstep(.0,.12,m.r));
  col=mix(scene,mix(lit,shut,dark),step(.02,m.r));
  // The eye keeps its own light.
  float ey=exp(-dot(p-vec2(1243.,640.),p-vec2(1243.,640.))/900.)*uEye*uNight;
  col+=vec3(1.,.60,.12)*ey*(.10+lum*.75);
  // Smoke from two chimneys.
  for(int i=0;i<2;i++){
    vec2 s=i==0?vec2(836.,560.):vec2(960.,478.);float up=s.y-p.y;
    if(up>0.&&up<330.){float t=up/330.,bend=(n(vec2(up*.011-uTime*.32,float(i)*9.))-.5)*130.*t+34.*t*t*3.;
      float w=7.+58.*t,a=exp(-pow((p.x-s.x-bend)/w,2.))*fbm(vec2((p.x-bend)*.03,p.y*.018+uTime*.55))*smoothstep(0.,.05,t)*(1.-t);
      col=mix(col,mix(vec3(.62,.62,.66),vec3(.22,.29,.40),uNight),a*.62);}
  }
  // Stars come out from the top of the sky down.
  float sky=smoothstep(.09,.03,depth)*smoothstep(690.,420.,p.y);
  // None behind the words.
  vec2 t0=smoothstep(uText.xy-60.,uText.xy,px)*smoothstep(uText.zw+60.,uText.zw,px);sky*=1.-t0.x*t0.y*.94;
  if(sky>0.&&uNight>0.){
    for(int i=0;i<2;i++){float g=i==0?92.:41.;vec2 c=p/g+float(i)*31.,id=floor(c),r=vec2(h(id),h(id+7.3));
      float k=h(id+3.1),when=smoothstep(k*.5+.3,k*.5+.5,uNight),big=i==0?mix(1.5,3.1,k*k):1.15;
      float d=length((fract(c)-(.2+.6*r))*g);
      col+=vec3(.86,.93,1.)*smoothstep(big+.9/uFit.z,big*.35,d)*step(i==0?.42:.72,h(id+11.))*when*sky*(.62+.38*sin(uTime*(1.+r.x*1.6)+r.y*40.))*(i==0?.95:.5);}
  }
  col+=(h(gl_FragCoord.xy)-.5)/255.;
  o=vec4(col,1.);
}`;

type State = { night: boolean; tint: number[] };

/** Runs the painting. It rests off screen, and with reduced motion it only redraws when something changes. */
function runScene(host: HTMLElement, canvas: HTMLCanvasElement, from: string, state: () => State, count: (lit: number, away: boolean) => void) {
  const gl = canvas.getContext("webgl2", { antialias: false });
  if (!gl) {
    // Without WebGL the painting itself is dimmed, and the lights go out at once.
    const plain = () => count(state().night ? 0 : HOUSES, state().night);
    canvas.addEventListener("redraw", plain);
    return () => canvas.removeEventListener("redraw", plain);
  }
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  let prog: WebGLProgram | null = null, ready = 0, raf = 0, last = 0, seen = false, gone = false, time = 0, night = state().night ? 1 : 0, eye = 0;
  const words = host.querySelector<HTMLElement>("[data-words]");
  const aim = { x: 0, y: 0, on: false }, look = [0, 0], drift = [0, 0];
  let at: Record<string, WebGLUniformLocation | null> = {};

  const art = ["night-watch.webp", "night-watch-map.webp", "night-watch-asleep.webp", "night-watch-dark.webp"].map((file) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = from + file;
    return img;
  });
  const load = (img: HTMLImageElement, i: number, p: WebGLProgram) => {
    if (gone || prog !== p || gl.isContextLost()) return;
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    if (i === 0) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, i === 0 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, i === 0 ? gl.MIRRORED_REPEAT : gl.CLAMP_TO_EDGE);
    ready++;
    poke();
  };
  const build = () => {
    const p = gl.createProgram()!;
    for (const [type, src] of [
      [gl.VERTEX_SHADER, "#version 300 es\nvoid main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.-1.,0.,1.);}"],
      [gl.FRAGMENT_SHADER, SCENE],
    ] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn("Night watch hero:", gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return;
    gl.useProgram(p);
    prog = p;
    ready = 0;
    at = {};
    ["uArt", "uMap", "uLid", "uDark"].forEach((name, i) => gl.uniform1i(gl.getUniformLocation(p, name), i));
    // A picture that cannot be read leaves the plain painting behind the canvas in place.
    art.forEach((img, i) => void img.decode().then(() => load(img, i, p), () => {}));
  };
  const poke = () => {
    if (raf || !seen) return;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  };
  const set = (name: string, ...v: number[]) => {
    const l = (at[name] ??= gl.getUniformLocation(prog!, name));
    if (v.length === 1) gl.uniform1f(l, v[0]);
    else if (v.length === 2) gl.uniform2fv(l, v);
    else if (v.length === 3) gl.uniform3fv(l, v);
    else gl.uniform4fv(l, v);
  };
  function tick(now: number) {
    raf = 0;
    if (gone || !gl || !prog || ready < 4 || gl.isContextLost()) return;
    const dt = Math.min(0.05, (now - last) / 1000), { night: want, tint } = state(), still = calm.matches;
    last = now;
    if (!still) time += dt;
    night = still ? +want : want ? Math.min(1, night + dt / 4.2) : Math.max(0, night - dt / 1.5);

    const W = host.clientWidth, H = host.clientHeight, dpr = Math.min(window.devicePixelRatio || 1, 2), w = Math.round(W * dpr), h = Math.round(H * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
    // Phones move in on the cat. Wide screens show it all.
    const zoom = (W < 1024 ? W * 1.42 : W * 1.015) / 1536, left = W - 1536 * zoom + (W < 1024 ? 4 : 2), top = H - 1024 * zoom * (W < 1024 ? 0.975 : 0.93);
    const ex = left + 1243 * zoom, ey = top + 640 * zoom, dx = aim.x - ex, dy = aim.y - ey, far = Math.hypot(dx, dy);
    const peek = time % 13 > 1.6 && time % 13 < 4.4, blink = night > 0.9 && time % 5.7 < 0.17;
    const open = still || ((night > 0.72 || (aim.on && far < 420 * zoom) || peek) && !blink) ? 1 : 0;
    eye += (open - eye) * (still ? 1 : 1 - Math.exp(-dt * (blink ? 40 : 9)));
    const reach = aim.on ? 1 / Math.max(far, 160 * zoom) : 0, ease = still ? 0 : 0.07;
    look[0] += (dx * reach - look[0]) * ease;
    look[1] += (dy * reach - look[1]) * ease;
    drift[0] += ((aim.on ? aim.x / W - 0.5 : 0) - drift[0]) * ease * 0.6;
    drift[1] += ((aim.on ? aim.y / H - 0.5 : 0) - drift[1]) * ease * 0.6;

    set("uSize", W, H);
    set("uDpr", dpr);
    set("uFit", left, top, zoom, 0);
    if (words) set("uText", words.offsetLeft, words.offsetTop, words.offsetLeft + words.offsetWidth, words.offsetTop + words.offsetHeight);
    set("uTime", time);
    set("uNight", night);
    set("uEye", eye);
    set("uLook", look[0], look[1]);
    set("uDrift", drift[0], drift[1]);
    set("uTint", tint[0], tint[1], tint[2]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    canvas.style.opacity = "1";
    count(Math.max(0, HOUSES - Math.floor(night * 1.12 * HOUSES + 0.5)), night >= 1);
    if (seen && !document.hidden && !still) raf = requestAnimationFrame(tick);
  }
  const move = (e: PointerEvent) => {
    const b = host.getBoundingClientRect(), k = host.clientWidth / b.width;
    Object.assign(aim, { x: (e.clientX - b.left) * k, y: (e.clientY - b.top) * k, on: true });
  };
  const leave = () => void (aim.on = false);
  const lost = (e: Event) => {
    e.preventDefault();
    prog = null;
  };
  const back = () => build();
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
  document.addEventListener("visibilitychange", poke);
  canvas.addEventListener("redraw", poke);
  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("webglcontextrestored", back);
  return () => {
    gone = true;
    cancelAnimationFrame(raf);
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

/**
 * A painted cat the size of a hill sleeps around a village. It breathes, an ear flicks, and one eye opens to follow you.
 * The button says good night: the windows go out house by house, the stars come out and the eye stays open.
 */
export function NightWatchHero({
  brand = "Tabby",
  links = [{ label: "How it listens", href: "#" }, { label: "Privacy", href: "#" }, { label: "Help", href: "#" }],
  buy = { label: "Buy Tabby, £119", href: "#" },
  title = "Sleeps with one eye open",
  text = "Tabby is the home alarm that curls up around your house. It listens to every door and window all night, and wakes you only when it matters.",
  sleep = "Say good night",
  wake = "Good morning",
  look = "dusk",
  startAtNight = false,
  from = "https://quarry-ui.vercel.app/heroes/",
  onChange,
  className,
}: {
  brand?: string;
  links?: Link[];
  /** The way to buy, in the corner. */
  buy?: Link;
  title?: string;
  text?: string;
  /** The words on the button that puts the village to bed. */
  sleep?: string;
  /** The words on the same button at night. */
  wake?: string;
  look?: keyof typeof LOOKS;
  startAtNight?: boolean;
  /** The folder the four pictures are in. Copy them to your own site and point this at it. */
  from?: string;
  onChange?: (night: boolean) => void;
  className?: string;
}) {
  const host = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const tally = useRef<HTMLSpanElement>(null);
  const [night, setNight] = useState(startAtNight);
  const [watching, setWatching] = useState(startAtNight);
  const { lamp, ink, tint } = LOOKS[look] ?? LOOKS.dusk;
  const live = useRef<State>({ night, tint });

  useEffect(() => {
    live.current = { night, tint };
    canvas.current?.dispatchEvent(new Event("redraw"));
  }, [night, tint]);

  useEffect(() => {
    if (!host.current || !canvas.current) return;
    let shown = -1;
    return runScene(host.current, canvas.current, from, () => live.current, (lit, away) => {
      if (lit !== shown && tally.current) tally.current.textContent = lit === 1 ? "1 light on" : `${(shown = lit)} lights on`;
      shown = lit;
      setWatching(away);
    });
  }, [from]);

  const ring = "outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--lamp)";

  return (
    <section
      ref={host}
      className={cn("@container relative isolate w-full overflow-hidden bg-[#10262e] text-[#f6efe3]", className)}
      style={{ "--lamp": lamp, "--lamp-ink": ink } as React.CSSProperties}
    >
      {/* The painting on its own, for the first moment and for browsers without WebGL. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`${from}night-watch.webp`} alt="A tabby cat as big as a hill, curled around a small village at dusk with one eye open" crossOrigin="anonymous" fetchPriority="high" className={cn("absolute bottom-[-2.4cqw] right-0 -z-20 w-[142%] max-w-none transition-[filter] duration-1000 @5xl:bottom-[-4.7cqw] @5xl:w-[101.5%]", night && "brightness-[.42] saturate-[.7]")} />
      <canvas ref={canvas} aria-hidden className="absolute inset-0 -z-10 size-full opacity-0 transition-opacity duration-500" />

      <header className="flex items-center justify-between gap-6 px-5 pt-5 @3xl:px-8 @5xl:px-[4cqw] @5xl:pt-7">
        <a href="#" className={cn("flex items-center gap-2.5 rounded-sm text-xl font-medium tracking-tight", ring)}>
          <svg viewBox="0 0 24 24" aria-hidden className="size-6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M3.5 20V4.5l5 4h7l5-4V20" /><path d="M7 15.5c1 .9 2.5 .9 3.5 0" /><circle cx="15.5" cy="15" r="1.9" fill="var(--lamp)" stroke="none" /></svg>
          {brand}
        </a>
        <nav aria-label="Main" className="flex items-center gap-8 text-[0.9375rem]">
          {links.map((l) => <a key={l.label} href={l.href} className={cn("hidden rounded-sm underline-offset-4 hover:underline @3xl:block", ring)}>{l.label}</a>)}
          <a href={buy.href} className={cn("rounded-full border border-[#f6efe3]/45 px-4 py-2 lining-nums transition-colors hover:bg-[#f6efe3] hover:text-[#10262e]", ring)}>{buy.label}</a>
        </nav>
      </header>

      <div className="min-h-[max(46rem,112cqw)] px-5 pt-12 @3xl:px-8 @5xl:min-h-[min(100svh-5rem,55cqw)] @5xl:px-[4cqw] @5xl:pt-[4.4cqw]">
        <div data-words className="w-fit">
        <h1 className="-ml-[0.03em] max-w-[11ch] text-balance text-[3.375rem] font-normal @3xl:text-[5rem] leading-[0.96] tracking-[-0.035em] @5xl:text-[min(6.4cqw,7.5rem)]">{title}</h1>
        <p className="mt-5 max-w-[37ch] text-pretty text-[1.0625rem] leading-normal @3xl:text-xl text-[#f6efe3]/90 @5xl:mt-[1.7cqw] @5xl:max-w-[min(37ch,31cqw)] @5xl:text-[max(1rem,min(1.25cqw,1.375rem))]">{text}</p>
        <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3 @5xl:mt-[2cqw]">
          {/* The button is one more lit window. It goes out with the others. */}
          <button
            type="button"
            aria-pressed={night}
            onClick={() => {
              setNight(!night);
              onChange?.(!night);
            }}
            className={cn(
              "cursor-pointer rounded-full border px-6 py-3.5 text-[1.0625rem] font-medium transition-[background-color,border-color,color,box-shadow,scale] duration-700 active:scale-[0.98]",
              night ? "border-[#f6efe3]/55 bg-[#0b1a26] text-[#f6efe3] hover:border-[#f6efe3]" : "border-(--lamp) bg-(--lamp) text-(--lamp-ink) shadow-[0_0_2.5rem_-0.25rem_color-mix(in_oklab,var(--lamp)_55%,transparent)] hover:bg-[color-mix(in_oklab,var(--lamp)_85%,white)]",
              ring,
            )}
          >
            {night ? wake : sleep}
          </button>
          <span aria-hidden className="text-[0.9375rem] tabular-nums lining-nums text-[#f6efe3]/85"><span ref={tally}>{startAtNight ? 0 : HOUSES} lights on</span>{watching && ", one eye open"}</span>
          <span role="status" className="sr-only">{watching ? `All lights are off. ${brand} is watching.` : ""}</span>
        </div>
        </div>
      </div>
    </section>
  );
}
