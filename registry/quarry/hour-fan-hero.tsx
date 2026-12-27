"use client";

import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/* The sticks of the fan, their shine, and the mark on the hours everyone shares. */
const LOOKS = {
  lacquer: { stick: [0.50, 0.075, 0.075], shine: [1, 0.72, 0.6], mark: "#e8402a" },
  ink: { stick: [0.075, 0.07, 0.10], shine: [0.7, 0.78, 1], mark: "#e2a21b" },
  bamboo: { stick: [0.70, 0.52, 0.30], shine: [1, 0.95, 0.8], mark: "#1f7a4d" },
};

/* The light on the page at each hour, midnight to midnight. */
const SKY = [
  "#12183a", "#141b42", "#1b2150", "#2b2a5e", "#45356e", "#e6b9c0", "#f2c6b4", "#f3d3c4", "#cfdeee", "#bedcf1", "#b2d8f2", "#a9d3f2",
  "#a3d0f2", "#aed5ec", "#c3dbdf", "#dfdfc4", "#f2dca5", "#f7ca89", "#f8ae6d", "#f59263", "#7a2f4e", "#4a2553", "#2a1f4a", "#181a40",
];

type Link = { label: string; href: string };
type City = { name: string; /** Hours ahead of UTC. */ offset: number; /** Left out at first. */ off?: boolean };

const CITIES: City[] = [
  { name: "Lisbon", offset: 0 },
  { name: "Nairobi", offset: 3 },
  { name: "Osaka", offset: 9 },
  { name: "Bogotá", offset: -5, off: true },
];

const ROWS = 48;
const VERT = `#version 300 es
precision highp float;
in vec2 aAt;uniform vec2 uSize,uHinge,uTurn,uDrop;uniform float uR,uStep,uOpen,uFlat,uLift[24];out vec2 vAt;out float vHour,vW;out vec3 vN;
void main(){
  float i=float(gl_InstanceID),y=aAt.y,full=tan(uStep*.5)*1.13;
  // A stick near the hinge, a leaf from two fifths out, with round shoulders at the tip.
  float w=mix(.0135,y*full,smoothstep(.33,.42,y)),rr=.017,k=max(0.,y-(1.-rr));w-=rr-sqrt(max(0.,rr*rr-k*k));
  vec3 p=vec3(aAt.x*w,y+uLift[gl_InstanceID],0.);
  float lean=.17*smoothstep(.3,.45,y);p.z=i*.0036+p.x*lean+uLift[gl_InstanceID]*.35;
  float a=(i-11.5)*uStep*uOpen,c=cos(a),s=sin(a);
  p.xy=vec2(p.x*c+p.y*s,-p.x*s+p.y*c);
  vec3 n=normalize(vec3(-lean*c,lean*s,1.));
  float cx=cos(uTurn.x),sx=sin(uTurn.x),cy=cos(uTurn.y),sy=sin(uTurn.y);
  mat3 m=mat3(cy,0.,-sy,0.,1.,0.,sy,0.,cy)*mat3(1.,0.,0.,0.,cx,sx,0.,-sx,cx);
  p=m*p;vN=m*n;vAt=vec2(aAt.x*w,y);vHour=i;vW=w;
  p.xy+=uDrop*uFlat*(.25+.75*length(p.xy));
  float f=1./(1.-p.z*.34);
  vec2 px=uHinge+vec2(p.x,-p.y)*uR*f;
  gl_Position=vec4(px/uSize*vec2(2.,-2.)+vec2(-1.,1.),uFlat>.5?0.:-p.z*.5,1.);
}`;
const FRAG = `#version 300 es
precision highp float;
in vec2 vAt;in float vHour,vW;in vec3 vN;uniform float uStep,uFlat,uR,uPick,uHints,uOpen;uniform vec3 uStick,uShine,uMark;uniform vec2 uLamp;uniform float uShare[24];uniform sampler2D uArt,uInk;out vec4 o;
void main(){
  int i=int(vHour+.5);float y=vAt.y,edge=vW-abs(vAt.x),px=1./uR;
  // Two slots cut through every stick.
  float slot=max(abs(vAt.x)-.0038,abs(y-.285)-.032),slot2=max(abs(vAt.x)-.0036,abs(y-.205)-.024);
  float solid=y<.33?smoothstep(-px*.6,px*.6,min(slot,slot2)):1.;
  if(solid<.02)discard;
  if(uFlat>.5){o=vec4(0.,0.,0.,(uFlat-1.)*solid);return;}
  vec3 n=normalize(vN),l=normalize(vec3(uLamp,1.05)),e=normalize(l+vec3(0.,0.,1.));
  float leaf=smoothstep(.405,.408,y),spec=pow(max(dot(n,e),0.),46.),dif=.60+.44*max(dot(n,l),0.);
  vec3 stick=uStick*dif*1.1+uShine*(spec*.55+.30*smoothstep(px*2.6,0.,edge)*step(vAt.x,0.)+.10*smoothstep(.6,0.,abs(vAt.x/vW+.35)));
  float turn=atan(vAt.x,y)/uStep,u=(vHour+.5+turn)/24.,v=(y-.405)/(.93-.405);
  vec3 art=texture(uArt,vec2(u,1.-clamp(v,0.,1.))).rgb;
  // A paper band around the rim carries the hours. The shared ones are marked.
  float band=smoothstep(.93-px*.7,.93+px*.7,y),share=uShare[i],pick=1.-smoothstep(.4,.6,abs(vHour-uPick));
  vec3 paper=mix(vec3(.965,.93,.86),uMark,share);paper=mix(paper,mix(vec3(1.),uMark,share),pick);
  vec2 q=vec2(vAt.x/.078+.5,(y-.9665)/.052+.5);
  float ink=texture(uInk,vec2((vHour+clamp(q.x,.02,.98))/24.,1.-clamp(q.y,.02,.98))).r*step(abs(q.x-.5),.48)*step(abs(q.y-.5),.48);
  float show=max(uHints,max(max(share,pick),step(mod(vHour,3.),.5)));
  paper=mix(paper,mix(vec3(.10,.08,.13),vec3(1.),share),ink*show);
  vec3 col=mix(art,paper,band);
  col=mix(col,vec3(.93,.74,.36),smoothstep(px*1.6,px*.5,abs(y-.93))+smoothstep(px*2.2,px*.8,abs(y-.4085)));
  col*=dif;col+=vec3(1.,.96,.88)*spec*.10;
  // The next blade lies over this one and shades it, and each has a lit edge of its own.
  col*=1.-.42*smoothstep(vW*.72,vW,vAt.x)*step(vHour,22.5)*smoothstep(0.,.5,uOpen);
  col+=vec3(.16,.14,.11)*smoothstep(px*2.,0.,vAt.x+vW);
  col*=1.+.10*pick;
  o=vec4(mix(stick,col,leaf)*solid,solid);
}`;

type State = { hour: number; shared: boolean[]; look: (typeof LOOKS)[keyof typeof LOOKS] };

/** Draws the fan around the element it hinges on. It rests off screen and opens at once when reduced motion is on. */
function runFan(host: HTMLElement, canvas: HTMLCanvasElement, hinge: HTMLElement, words: HTMLElement, from: string, state: () => State, choose: (hour: number) => void) {
  const gl = canvas.getContext("webgl2", { antialias: true, alpha: true });
  if (!gl) {
    host.dataset.flat = "";
    return () => {};
  }
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  let prog: WebGLProgram | null = null, ready = false, gone = false, raf = 0, last = 0, seen = false, time = 0;
  let open = 0.02, push = 0, R = 1, step = 0.1, cx = 0, cy = 0;
  const lift = new Float32Array(24), speed = new Float32Array(24), share = new Float32Array(24), turn = [-0.2, 0], aim = [0, 0];
  let at: Record<string, WebGLUniformLocation | null> = {};
  const art = new Image();
  art.crossOrigin = "anonymous";
  art.src = `${from}hour-fan.webp`;

  const texture = (unit: number, src: TexImageSource) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    for (const wrap of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, wrap, gl.CLAMP_TO_EDGE);
    const sharp = gl.getExtension("EXT_texture_filter_anisotropic");
    if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  };
  const figures = () => {
    const c = document.createElement("canvas"), x = c.getContext("2d")!;
    c.width = 24 * 128;
    c.height = 84;
    x.fillStyle = "#fff";
    x.font = `600 58px ${getComputedStyle(host).fontFamily}`;
    x.textAlign = "center";
    x.textBaseline = "middle";
    for (let i = 0; i < 24; i++) x.fillText(String(i), i * 128 + 64, 45);
    return c;
  };
  const build = () => {
    const p = gl.createProgram()!;
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn("Hour fan hero:", gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return;
    gl.useProgram(p);
    prog = p;
    ready = false;
    at = {};
    // Rows are packed where the outline bends.
    const strip = new Float32Array((ROWS + 1) * 4);
    for (let i = 0; i <= ROWS; i++) {
      const t = i / ROWS, y = t < 0.3 ? (t / 0.3) * 0.33 : t < 0.55 ? 0.33 + ((t - 0.3) / 0.25) * 0.09 : t < 0.6 ? 0.42 + ((t - 0.55) / 0.05) * 0.56 : 0.98 + 0.02 * Math.sin(((t - 0.6) / 0.4) * (Math.PI / 2));
      strip.set([-1, y, 1, y], i * 4);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, strip, gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(p, "aAt");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.uniform1i(gl.getUniformLocation(p, "uArt"), 0);
    gl.uniform1i(gl.getUniformLocation(p, "uInk"), 1);
    gl.enable(gl.DEPTH_TEST);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    void Promise.all([art.decode(), document.fonts.ready]).then(
      () => {
        if (gone || prog !== p || gl.isContextLost()) return;
        texture(0, art);
        texture(1, figures());
        ready = true;
        poke();
      },
      () => void (host.dataset.flat = ""),
    );
  };
  const poke = () => {
    if (raf || !seen) return;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  };
  const u = (name: string) => (at[name] ??= gl.getUniformLocation(prog!, name));
  function tick(now: number) {
    raf = 0;
    if (gone || !gl || !prog || !ready || gl.isContextLost()) return;
    const dt = Math.min(0.033, (now - last) / 1000), still = calm.matches, { hour, shared, look } = state();
    last = now;
    time += dt;
    const W = host.clientWidth, H = host.clientHeight, dpr = Math.min(window.devicePixelRatio || 1, 2), w = Math.round(W * dpr), h = Math.round(H * dpr), wide = W >= 768;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
    // The fan fills the room between the words and the hinge.
    const box = host.getBoundingClientRect(), a = hinge.getBoundingClientRect(), b = words.getBoundingClientRect(), k = W / box.width; // k undoes any scale on the page around it
    cx = (a.left + a.width / 2 - box.left) * k;
    cy = (a.top + a.height / 2 - box.top) * k;
    R = Math.min((cy - (b.bottom - box.top) * k) / 1.07, wide ? W * 0.46 : W * 0.59);
    step = ((wide ? 148 : 118) / 24) * (Math.PI / 180);

    if (still) open = 1;
    else {
      push += ((1 - open) * 26 - push * 7.4) * dt;
      open += push * dt;
    }
    let busy = Math.abs(1 - open) > 0.001 || Math.abs(push) > 0.001;
    for (let i = 0; i < 24; i++) {
      const to = open > 0.8 ? (shared[i] ? 0.042 : 0) + (i === hour ? 0.05 : 0) : 0;
      if (still) lift[i] = to;
      else {
        speed[i] += ((to - lift[i]) * 210 - speed[i] * 19) * dt;
        lift[i] += speed[i] * dt;
      }
      share[i] += (+shared[i] - share[i]) * (still ? 1 : 0.14);
      busy ||= Math.abs(to - lift[i]) > 0.0004;
    }
    const sway = still ? 0 : Math.sin(time * 0.7) * 0.02;
    turn[0] += (-0.2 + aim[1] * 0.12 + sway - turn[0]) * (still ? 1 : 0.06);
    turn[1] += (aim[0] * 0.2 - turn[1]) * (still ? 1 : 0.06);

    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform2f(u("uSize"), W, H);
    gl.uniform2f(u("uHinge"), cx, cy);
    gl.uniform2f(u("uTurn"), turn[0], turn[1]);
    gl.uniform2f(u("uLamp"), -0.45 + aim[0] * 0.7, 0.75 - aim[1] * 0.4);
    gl.uniform1f(u("uR"), R);
    gl.uniform1f(u("uStep"), step);
    gl.uniform1f(u("uOpen"), open);
    gl.uniform1f(u("uPick"), hour);
    gl.uniform1f(u("uHints"), wide ? 1 : 0);
    gl.uniform1fv(u("uLift"), lift);
    gl.uniform1fv(u("uShare"), share);
    gl.uniform3fv(u("uStick"), look.stick);
    gl.uniform3fv(u("uShine"), look.shine);
    gl.uniform3fv(u("uMark"), [1, 3, 5].map((i) => parseInt(look.mark.slice(i, i + 2), 16) / 255));
    // A soft shadow: the same shape laid down many times, each a little further off.
    gl.enable(gl.BLEND);
    gl.depthFunc(gl.LESS);
    for (let k = 0; k < 14; k++) {
      const t = (k + 1) / 14, s = k * 2.4;
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.uniform1f(u("uFlat"), 1.026);
      gl.uniform2f(u("uDrop"), 0.018 * t + Math.cos(s) * 0.016 * t, -0.075 * t + Math.sin(s) * 0.016 * t);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (ROWS + 1) * 2, 24);
    }
    gl.disable(gl.BLEND);
    gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(u("uFlat"), 0);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (ROWS + 1) * 2, 24);
    gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    canvas.style.opacity = "1";
    if (seen && !document.hidden && (!still || busy)) raf = requestAnimationFrame(tick);
  }
  const find = (e: PointerEvent) => {
    const b = host.getBoundingClientRect(), k = host.clientWidth / b.width, x = (e.clientX - b.left) * k - cx, y = cy - (e.clientY - b.top) * k, r = Math.hypot(x, y) / R;
    if (r < 0.32 || r > 1.16) return -1;
    const i = Math.floor(Math.atan2(x, y) / step + 12);
    return i < 0 || i > 23 ? -1 : i;
  };
  let held = false;
  const move = (e: PointerEvent) => {
    const b = host.getBoundingClientRect();
    if (e.pointerType === "mouse") {
      aim[0] = (e.clientX - b.left) / b.width - 0.5;
      aim[1] = (e.clientY - b.top) / b.height - 0.5;
    } else if (!held) return;
    const i = find(e);
    canvas.style.cursor = i < 0 ? "" : "pointer";
    if (i >= 0 && i !== state().hour) choose(i);
    if (calm.matches) poke();
  };
  const down = (e: PointerEvent) => {
    held = find(e) >= 0;
    move(e);
  };
  const up = () => void (held = false);
  const leave = () => {
    aim.fill(0);
    held = false;
  };
  const lost = (e: Event) => {
    e.preventDefault();
    prog = null;
  };
  build();
  const ro = new ResizeObserver(poke);
  const io = new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    poke();
  }, { threshold: 0.15 });
  ro.observe(host);
  io.observe(host);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointerup", up);
  host.addEventListener("pointerleave", leave);
  document.addEventListener("visibilitychange", poke);
  canvas.addEventListener("redraw", poke);
  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("webglcontextrestored", build);
  return () => {
    gone = true;
    cancelAnimationFrame(raf);
    ro.disconnect();
    io.disconnect();
    canvas.removeEventListener("pointermove", move);
    canvas.removeEventListener("pointerdown", down);
    canvas.removeEventListener("pointerup", up);
    host.removeEventListener("pointerleave", leave);
    document.removeEventListener("visibilitychange", poke);
    canvas.removeEventListener("redraw", poke);
    canvas.removeEventListener("webglcontextlost", lost);
    canvas.removeEventListener("webglcontextrestored", build);
  };
}

const clock = (h: number) => `${String(((h % 24) + 24) % 24).padStart(2, "0")}:00`;

/**
 * A folding fan with one blade for every hour and a whole day painted across it. The hours everyone is awake stand out,
 * the page takes the light of the hour you point at, and the hinge is the button that books it.
 */
export function HourFanHero({
  brand = "Commonhour",
  links = [{ label: "How it works", href: "#" }, { label: "For teams", href: "#" }],
  enter = { label: "Log in", href: "#" },
  title = "One hour suits everyone",
  text = "Open the day like a fan. The blades that stand out are the hours all of you are awake.",
  cities = CITIES,
  day = [8, 20],
  startAt,
  look = "lacquer",
  from = "https://quarry-ui.vercel.app/heroes/",
  onBook,
  className,
}: {
  brand?: string;
  links?: Link[];
  enter?: Link;
  title?: string;
  text?: string;
  /** The first city sets the hours on the fan. Offsets are plain numbers, so pass the ones that hold on the day of the meeting. */
  cities?: City[];
  /** The first and last hour people are glad to talk, in their own time. */
  day?: [number, number];
  /** The hour picked at first. Without it, the first hour everyone shares. */
  startAt?: number;
  look?: keyof typeof LOOKS;
  /** The folder the painting is in. Copy it to your own site and point this at it. */
  from?: string;
  onBook?: (hour: number, cities: { name: string; time: string }[]) => void;
  className?: string;
}) {
  const host = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const hinge = useRef<HTMLButtonElement>(null);
  const words = useRef<HTMLDivElement>(null);
  const id = useId();
  const [on, setOn] = useState(() => cities.map((c) => !c.off));
  const home = cities[0]?.offset ?? 0;
  const there = (h: number, c: City) => (((h + c.offset - home) % 24) + 24) % 24;
  const shared = Array.from({ length: 24 }, (_, h) => cities.every((c, i) => !on[i] || (there(h, c) >= day[0] && there(h, c) <= day[1])));
  const total = shared.filter(Boolean).length;
  const [hour, setHour] = useState(() => startAt ?? Math.max(0, shared.indexOf(true)));
  const [booked, setBooked] = useState("");
  const dress = LOOKS[look] ?? LOOKS.lacquer;
  const live = useRef<State>({ hour, shared, look: dress });
  const night = hour < 5 || hour > 19;

  useEffect(() => {
    live.current = { hour, shared, look: dress };
    canvas.current?.dispatchEvent(new Event("redraw"));
  });

  useEffect(() => {
    if (!host.current || !canvas.current || !hinge.current || !words.current) return;
    return runFan(host.current, canvas.current, hinge.current, words.current, from, () => live.current, (h) => {
      setHour(h);
      setBooked("");
    });
  }, [from]);

  const going = cities.filter((_, i) => on[i]);
  const asleep = going.filter((c) => there(hour, c) < day[0] || there(hour, c) > day[1]).map((c) => c.name);
  const names = asleep.length > 1 ? `${asleep.slice(0, -1).join(", ")} and ${asleep.at(-1)}` : asleep[0];
  const ring = "outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current";

  return (
    <section
      ref={host}
      className={cn("group/fan @container relative isolate flex w-full flex-col overflow-hidden transition-colors duration-700 motion-reduce:transition-none", night ? "text-[#fbf3e6]" : "text-[#191327]", className)}
      style={{ backgroundColor: SKY[hour], "--mark": dress.mark } as React.CSSProperties}
    >
      <canvas ref={canvas} aria-hidden className="absolute inset-0 -z-10 size-full touch-pan-y opacity-0 transition-opacity duration-300" />

      <header className="grid grid-cols-[1fr_auto] items-center px-5 pt-5 @3xl:grid-cols-[1fr_auto_1fr] @3xl:px-[4cqw] @3xl:pt-7">
        <a href="#" className={cn("flex items-center gap-2.5 justify-self-start rounded-sm text-lg font-semibold tracking-tight", ring)}>
          <svg viewBox="0 0 24 24" aria-hidden className="size-6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M12 20 3 9M12 20 7.2 5.200M12 20V4M12 20l4.8-14.800M12 20l9-11" /></svg>
          {brand}
        </a>
        <nav aria-label="Main" className="hidden gap-8 text-[0.9375rem] font-medium @3xl:flex">
          {links.map((l) => <a key={l.label} href={l.href} className={cn("rounded-sm underline-offset-4 hover:underline", ring)}>{l.label}</a>)}
        </nav>
        <a href={enter.href} className={cn("justify-self-end rounded-sm text-[0.9375rem] font-medium underline-offset-4 hover:underline", ring)}>{enter.label}</a>
      </header>

      <div ref={words} className="mx-auto px-5 pt-10 text-center @3xl:pt-[min(3.2cqw,5.5svh)]">
        <h1 className="mx-auto max-w-[12ch] text-balance text-[3.125rem] font-semibold leading-[0.96] tracking-[-0.045em] @3xl:max-w-none @3xl:text-[min(6.6cqw,11svh)]">{title}</h1>
        <p className="mx-auto mt-4 max-w-[36ch] text-pretty text-[1.0625rem] leading-snug @3xl:max-w-none @3xl:text-lg">{text}</p>
      </div>

      {/* For browsers that cannot draw the fan: the same day, laid flat. */}
      <div className="mx-auto mt-8 hidden w-[min(90%,70rem)] group-data-flat/fan:block">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`${from}hour-fan.webp`} alt="" loading="lazy" className="w-full rounded-2xl" />
      </div>

      {/* The hinge is the button. The fan is drawn around it. */}
      <div className="pointer-events-none mt-auto grid grid-cols-1 items-end gap-x-8 px-5 pb-6 pt-[min(24rem,68cqw)] group-data-flat/fan:pt-8 @3xl:grid-cols-[1fr_auto_1fr] @3xl:px-[4cqw] @3xl:pb-8 @3xl:pt-[min(50svh,34cqw)]">
        <button
          ref={hinge}
          type="button"
          onClick={() => {
            const plan = going.map((c) => ({ name: c.name, time: clock(there(hour, c)) }));
            setBooked(plan.map((p) => `${p.time} ${p.name}`).join(", "));
            onBook?.(hour, plan);
          }}
          className="pointer-events-auto mx-auto grid size-[6.75rem] cursor-pointer place-content-center rounded-full bg-[#191327] text-center text-[#fbf3e6] shadow-[0_0_0_4px_#d9a94a,0_0_0_5px_#6b4a16,0_1rem_2rem_rgb(0_0_0/.35)] outline-none transition-[background-color,scale] hover:bg-(--mark) focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-current active:scale-[0.97] @3xl:order-2 @3xl:size-[7.5rem]"
        >
          <span className="text-[0.9375rem] font-medium leading-none">Book</span>
          <span className="mt-1.5 text-2xl font-semibold leading-none tabular-nums tracking-tight">{clock(hour)}</span>
        </button>

        <fieldset className="pointer-events-auto mt-7 w-full max-w-[22rem] justify-self-center @3xl:order-1 @3xl:mt-0 @3xl:max-w-[12rem] @3xl:justify-self-start">
          <legend className="text-sm font-medium">Who is coming?</legend>
          {cities.map((c, i) => (
            <label key={c.name} className="flex cursor-pointer items-center gap-3 border-t border-current/20 py-2 text-[1.0625rem] first-of-type:mt-2 @3xl:py-1.5 @3xl:text-base has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-current">
              <input
                type="checkbox"
                checked={on[i]}
                disabled={i === 0}
                onChange={() => {
                  const next = on.map((v, k) => (k === i ? !v : v));
                  const fits = (h: number) => cities.every((x, k) => !next[k] || (there(h, x) >= day[0] && there(h, x) <= day[1]));
                  setOn(next);
                  setBooked("");
                  // Move to an hour that still works, if there is one.
                  if (!fits(hour)) setHour(Array.from({ length: 24 }, (_, h) => h).find(fits) ?? hour);
                }}
                className="peer sr-only"
              />
              <span aria-hidden className="grid size-[1.125rem] place-items-center rounded-full border-[1.5px] border-current peer-checked:bg-current peer-checked:[&>svg]:opacity-100"><svg viewBox="0 0 12 12" className={cn("size-2.5 opacity-0", night ? "text-[#191327]" : "text-[#fbf3e6]")} fill="none" stroke="currentColor" strokeWidth="2.2"><path d="m2.5 6.3 2.4 2.4 4.6-5.2" /></svg></span>
              <span className={cn("flex-1", !on[i] && "opacity-75")}>{c.name}</span>
              <span className={cn("tabular-nums", on[i] ? "font-medium" : "opacity-75")}>{clock(there(hour, c))}</span>
            </label>
          ))}
        </fieldset>

        <div className="mt-6 w-full max-w-[22rem] justify-self-center @3xl:order-3 @3xl:mt-0 @3xl:max-w-[15rem] @3xl:justify-self-end @3xl:text-right">
          <p role="status" className="text-pretty text-[1.0625rem] leading-snug">
            {booked ? (
              <><strong className="font-semibold">Held for you.</strong> {booked}</>
            ) : !total ? (
              <><strong className="font-semibold">No hour works for all {going.length}.</strong> Someone gets up early, or leave one out.</>
            ) : asleep.length ? (
              <><strong className="font-semibold">Too early or late for {names}.</strong> The marked blades work for everyone.</>
            ) : (
              <><strong className="font-semibold">{total === 1 ? "1 hour works" : `${total} hours work`}</strong> for {going.length === 1 ? going[0].name : `all ${going.length} of you`}. Slide across the fan to pick one.</>
            )}
          </p>
          <label htmlFor={id} className="sr-only">Hour of the meeting, in {cities[0]?.name} time</label>
          <input id={id} type="range" min={0} max={23} step={1} value={hour} aria-valuetext={`${going.map((c) => `${clock(there(hour, c))} in ${c.name}`).join(", ")}${shared[hour] ? ". Works for everyone" : ""}`} onChange={(e) => { setHour(+e.target.value); setBooked(""); }} className="pointer-events-auto mt-3 h-6 w-full cursor-pointer accent-current" />
        </div>
      </div>
    </section>
  );
}
