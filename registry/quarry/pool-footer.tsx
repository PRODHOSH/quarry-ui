"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/* Deep end, shallow end, tiles of the word, light. */
const LOOKS = {
  lido: ["#07566e", "#3fb7c4", "#0b2a5c", "#fff6d8"],
  mint: ["#0d5a4c", "#6fcfab", "#0c3a34", "#fffbe0"],
  dusk: ["#3a2a6b", "#b06fb0", "#2a1550", "#ffd9b8"],
  ink: ["#0a1626", "#2d5b86", "#f1f5f2", "#d6ecff"],
};

type Group = { title: string; links: { label: string; href: string }[] };

const GROUPS: Group[] = [
  { title: "Swim", links: [{ label: "Lanes", href: "#" }, { label: "Lessons", href: "#" }, { label: "Night swims", href: "#" }, { label: "Opening hours", href: "#" }] },
  { title: "Club", links: [{ label: "Membership", href: "#" }, { label: "Sauna", href: "#" }, { label: "Kitchen", href: "#" }] },
  { title: "Company", links: [{ label: "About", href: "#" }, { label: "Jobs", href: "#" }, { label: "Press", href: "#" }] },
];

const FULL = `#version 300 es
void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.-1.,0.,1.);}`;

/** Compiles a shader. set() looks each name up once and picks the right call from how many numbers it gets. */
function program(gl: WebGL2RenderingContext, frag: string, vert = FULL) {
  const p = gl.createProgram()!;
  for (const [type, src] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, `#version 300 es\nprecision highp float;\n${frag}`]] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) console.warn(gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  const at: Record<string, WebGLUniformLocation | null> = {};
  const find = (name: string) => (at[name] ??= gl.getUniformLocation(p, name));
  return {
    use: () => gl.useProgram(p),
    set(name: string, ...v: number[]) {
      const l = find(name);
      if (v.length === 1) gl.uniform1f(l, v[0]);
      else if (v.length === 2) gl.uniform2fv(l, v);
      else if (v.length === 3) gl.uniform3fv(l, v);
      else gl.uniform4fv(l, v);
    },
    image(name: string, unit: number, texture: WebGLTexture | null) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.uniform1i(find(name), unit);
    },
  };
}

// Two numbers a point: how high the water is, and how fast it is rising.
const WAVE = `uniform sampler2D uWas;uniform vec2 uGrid,uFrom,uTo;uniform float uPush,uWide;out vec4 o;
void main(){vec2 e=1./uGrid,uv=gl_FragCoord.xy*e;vec4 c=texture(uWas,uv);
  float a=texture(uWas,uv+vec2(e.x,0.)).r+texture(uWas,uv-vec2(e.x,0.)).r+texture(uWas,uv+vec2(0.,e.y)).r+texture(uWas,uv-vec2(0.,e.y)).r;
  float v=(c.g+(a*.25-c.r)*1.7)*.988,h=(c.r+v)*.9975;
  vec2 p=gl_FragCoord.xy-uFrom,d=uTo-uFrom;float k=clamp(dot(p,d)/max(dot(d,d),1e-4),0.,1.),r=length(p-d*k)/uWide;
  h-=uPush*exp(-r*r)*(1.-r*r*.5);o=vec4(h,v,0.,1.);}`;

const POOL = `uniform sampler2D uWater,uWord;uniform vec2 uSize,uGrid;uniform vec3 uC[4],uRing;uniform vec4 uBox;uniform float uDpr,uTime,uTile,uTurn;out vec4 o;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float swell(vec2 p){return (n(p*.011+uTime*.16)+n(p*.017-vec2(uTime*.13,-uTime*.1)+9.)*.7+n(p*.036+vec2(uTime*.22,uTime*.09)+3.)*.32)*5.;}
float W(vec2 p){return texture(uWater,p/uSize).r*26.+swell(p);}
// Light that the ripples gather into a net on the floor.
float net(vec2 p){float t=uTime*.32,s=0.;for(int i=0;i<2;i++){float k=float(i);vec2 q=p*(.0125+.0085*k)+vec2(t*(.5-k),t*.4)+k*17.;q+=vec2(n(q*1.3+t),n(q*1.3+7.-t))*1.5;float a=1.-abs(n(q*1.1)*2.-1.),b=1.-abs(n(q*1.6+a*.8+4.)*2.-1.);s+=pow(a*.55+b*.45,6.5);}return s;}
float ring(vec2 p){return length(p-uRing.xy);}
void main(){vec2 p=gl_FragCoord.xy/uDpr;
  float e=3.;vec2 g=vec2(W(p+vec2(e,0.))-W(p-vec2(e,0.)),W(p+vec2(0.,e))-W(p-vec2(0.,e)))/(2.*e);
  float bend=W(p+vec2(e*2.,0.))+W(p-vec2(e*2.,0.))+W(p+vec2(0.,e*2.))+W(p-vec2(0.,e*2.))-4.*W(p);
  float down=p.y/uSize.y;vec2 f=p+g*mix(34.,54.,down);
  // The floor: small tiles, each a little different, with the word laid in darker ones.
  vec2 id=floor(f/uTile),u=fract(f/uTile)-.5;vec2 q=((id+.5)*uTile-uBox.xy)/uBox.zw;
  float word=(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.)?smoothstep(.42,.58,texture(uWord,vec2(q.x,1.-q.y)).a):0.;
  float edge=max(abs(u.x),abs(u.y)),grout=smoothstep(.43,.47,edge),odd=h(id);
  vec3 sea=mix(uC[1],uC[0],smoothstep(.12,.72,down)),tile=sea*(.86+.24*odd);tile=mix(tile,mix(uC[2],uC[2]*1.35+.02,odd),word);
  tile+=(odd-.5)*.05+.05*step(.93,h(id+4.))*(u.x+u.y+.4);
  vec3 c=mix(tile,mix(sea*1.25+.05,sea,down*.8),grout*.62);
  float lit=net(f+vec2(0.,30.))+max(0.,-bend)*.55;
  // The swimming ring throws its shadow on the floor, away from the sun.
  vec2 s=f-vec2(uRing.z*.62,-uRing.z*.72);float sh=smoothstep(uRing.z*.42,uRing.z*.1,abs(ring(s)-uRing.z*.72));
  c*=1.-.42*sh;c+=uC[3]*lit*mix(.40,.13,smoothstep(.2,.75,down))*(1.-.75*sh)*(1.-word*.45);
  vec3 N=normalize(vec3(-g*1.1,1.));float sky=pow(clamp(dot(N,normalize(vec3(-.35,.62,.70))),0.,1.),170.);
  c+=uC[3]*sky*.75+vec3(.05)*smoothstep(.1,.5,length(g));
  // The ring itself, seen from above.
  float R=uRing.z,w=R*.30,d=abs(ring(p)-R*.71);
  if(d<w+1.5){vec2 a=(p-uRing.xy)/max(1.,ring(p));float x=(ring(p)-R*.71)/w,z=sqrt(max(0.,1.-x*x));vec3 m=normalize(vec3(a*x,z+.05));
    float turn=atan(a.y,a.x)-uTurn,band=smoothstep(-.06,.06,sin(turn*3.)),seam=smoothstep(.05,.0,abs(fract(turn/1.0472)-.5)-.47);
    vec3 b=mix(vec3(.93,.20,.13),vec3(.98,.95,.89),band);float dif=max(0.,dot(m,normalize(vec3(-.5,.75,.75))));
    b=b*(.42+.78*dif)+sea*.16*(1.-z)+pow(max(0.,dot(reflect(vec3(0.,0.,-1.),m),normalize(vec3(-.45,.62,.62)))),40.)*.8;b*=1.-.12*seam;
    c=mix(c,b,smoothstep(w+1.,w-1.,d));}
  o=vec4(pow(max(c,0.),vec3(.4545)),1.);}`;

const linear = (hex: string) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);

/** Calls frame() while the element can be seen. Return true to keep going, or nothing to rest until the next poke(). */
function runner(host: HTMLElement, frame: (dt: number) => boolean | void) {
  let raf = 0, last = 0, seen = false;
  const tick = (now: number) => {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (frame(dt) && seen && !document.hidden) raf ||= requestAnimationFrame(tick);
  };
  const poke = () => {
    if (raf || !seen || document.hidden) return;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  };
  const io = new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    poke();
  });
  const ro = new ResizeObserver(poke);
  io.observe(host);
  ro.observe(host);
  document.addEventListener("visibilitychange", poke);
  return {
    poke,
    stop() {
      cancelAnimationFrame(raf);
      raf = -1;
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", poke);
    },
  };
}

/** Starts the scene, and starts it again if the browser takes the graphics context away and later gives it back. */
function keep(canvas: HTMLCanvasElement, start: () => () => void) {
  let stop = start();
  const lost = (e: Event) => {
    e.preventDefault();
    stop();
  };
  const back = () => void (stop = start());
  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("webglcontextrestored", back);
  return () => {
    canvas.removeEventListener("webglcontextlost", lost);
    canvas.removeEventListener("webglcontextrestored", back);
    stop();
  };
}

function pool(host: HTMLElement, canvas: HTMLCanvasElement, look: () => string[], word: string) {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false });
  if (!gl || !gl.getExtension("EXT_color_buffer_float")) return () => {};
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  const wave = program(gl, WAVE), scene = program(gl, POOL), words = gl.createTexture();
  const sheets = [0, 1].map(() => ({ tex: gl.createTexture(), fbo: gl.createFramebuffer() }));
  let W = 0, H = 0, gw = 1, gh = 1, box = [0, 0, 1, 1], tile = 12, time = 8, gone = false, turn = 0.4;
  const buoy = { x: -1, y: 0, vx: 0, vy: 0, r: 60 }, aim = { x: 0, y: 0, px: 0, py: 0, push: 0 };

  const smooth = (tex: WebGLTexture | null) => {
    gl.bindTexture(gl.TEXTURE_2D, tex);
    for (const s of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, s, gl.LINEAR);
    for (const s of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, s, gl.CLAMP_TO_EDGE);
  };
  const letter = () => {
    const c = document.createElement("canvas"), g = c.getContext("2d")!, css = getComputedStyle(host);
    g.font = `800 100px ${css.fontFamily}`;
    const m = g.measureText(word), up = m.actualBoundingBoxAscent, tall = up + m.actualBoundingBoxDescent;
    const px = Math.min(((W * 0.92) / m.width) * 100, ((H * 0.42) / tall) * 100);
    const w = (c.width = Math.ceil((m.width * px) / 100)), h = (c.height = Math.ceil((tall * px) / 100));
    g.font = `800 ${px}px ${css.fontFamily}`;
    g.fillText(word, 0, (up * px) / 100);
    smooth(words);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    // Tiles stay small next to the strokes, so any word can be read.
    tile = Math.max(5, Math.min(13, h / 19));
    box = [(W - w) / 2, W < 640 ? 34 : 44, w, h];
  };
  const fit = () => {
    const w = host.clientWidth, h = host.clientHeight, dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    if (w === W && h === H) return;
    [W, H] = [w, h];
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    gw = Math.round(W / 3.4);
    gh = Math.round(H / 3.4);
    for (const s of sheets) {
      smooth(s.tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, gw, gh, 0, gl.RGBA, gl.HALF_FLOAT, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, s.fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, s.tex, 0);
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
    buoy.r = W < 640 ? 38 : Math.min(74, W * 0.052);
    if (buoy.x < 0) Object.assign(buoy, { x: W * (W < 640 ? 0.8 : 0.56), y: H * (W < 640 ? 0.42 : 0.6), vx: 9, vy: -4 });
    letter();
  };
  const step = (fx: number, fy: number, tx: number, ty: number, push: number, wide: number) => {
    const s = gw / W;
    gl.bindFramebuffer(gl.FRAMEBUFFER, sheets[1].fbo);
    gl.viewport(0, 0, gw, gh);
    wave.use();
    wave.image("uWas", 0, sheets[0].tex);
    wave.set("uGrid", gw, gh);
    wave.set("uFrom", fx * s, fy * s);
    wave.set("uTo", tx * s, ty * s);
    wave.set("uPush", push);
    wave.set("uWide", wide * s);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    sheets.reverse();
  };

  const run = runner(host, (dt) => {
    if (gone || gl.isContextLost()) return;
    fit();
    if (!still.matches) {
      time += dt;
      // The ring drifts, is pushed by the pointer and bumps softly into the edge of the pool.
      const dx = buoy.x - aim.x, dy = buoy.y - aim.y, far = Math.hypot(dx, dy), hit = aim.push > 0 && far < buoy.r * 1.5;
      if (hit) {
        buoy.vx += (dx / (far || 1)) * 420 * dt + (aim.x - aim.px) * 0.5;
        buoy.vy += (dy / (far || 1)) * 420 * dt + (aim.y - aim.py) * 0.5;
      }
      buoy.vx += Math.sin(time * 0.31) * 3 * dt;
      buoy.vy += Math.cos(time * 0.27) * 3 * dt;
      const slow = Math.exp(-dt * (Math.hypot(buoy.vx, buoy.vy) > 14 ? 1.1 : 0));
      buoy.vx *= slow;
      buoy.vy *= slow;
      buoy.x += buoy.vx * dt;
      buoy.y += buoy.vy * dt;
      turn += (buoy.vx * 0.004 + 0.05) * dt;
      if (buoy.x < buoy.r || buoy.x > W - buoy.r) buoy.vx = Math.abs(buoy.vx) * (buoy.x < buoy.r ? 0.6 : -0.6);
      if (buoy.y < buoy.r || buoy.y > H - buoy.r) buoy.vy = Math.abs(buoy.vy) * (buoy.y < buoy.r ? 0.6 : -0.6);
      buoy.x = Math.max(buoy.r, Math.min(W - buoy.r, buoy.x));
      buoy.y = Math.max(buoy.r, Math.min(H - buoy.r, buoy.y));
      step(aim.px, aim.py, aim.x, aim.y, aim.push * 0.05, 20);
      const v = Math.hypot(buoy.vx, buoy.vy);
      step(buoy.x, buoy.y, buoy.x, buoy.y, Math.min(0.03, v * 0.0003) * Math.sin(time * 7), buoy.r * 0.9);
      Object.assign(aim, { px: aim.x, py: aim.y, push: aim.push * 0.6 });
      if (aim.push < 0.02) aim.push = 0;
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    scene.use();
    scene.image("uWater", 0, sheets[0].tex);
    scene.image("uWord", 1, words);
    scene.set("uSize", W, H);
    scene.set("uDpr", canvas.width / W);
    scene.set("uTime", time);
    scene.set("uTile", tile);
    scene.set("uTurn", turn);
    scene.set("uRing", buoy.x, buoy.y, buoy.r);
    scene.set("uBox", box[0], box[1], box[2], box[3]);
    look().forEach((c, i) => scene.set(`uC[${i}]`, ...linear(c)));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    canvas.style.opacity = "1";
    return !still.matches;
  });

  const spot = (e: PointerEvent) => {
    const b = host.getBoundingClientRect(), k = host.clientWidth / b.width;
    return { x: (e.clientX - b.left) * k, y: (b.bottom - e.clientY) * k };
  };
  const move = (e: PointerEvent) => {
    const { x, y } = spot(e);
    if (!aim.push) Object.assign(aim, { px: x, py: y });
    Object.assign(aim, { x, y, push: Math.min(1, 0.35 + Math.hypot(x - aim.px, y - aim.py) / 60) });
  };
  const press = (e: PointerEvent) => {
    const p = spot(e);
    Object.assign(aim, { ...p, px: p.x, py: p.y, push: 5 });
  };
  host.addEventListener("pointermove", move);
  host.addEventListener("pointerdown", press);
  canvas.addEventListener("redraw", run.poke);
  document.fonts.ready.then(() => {
    if (gone || !W) return;
    letter();
    run.poke();
  });
  return () => {
    gone = true;
    run.stop();
    host.removeEventListener("pointermove", move);
    host.removeEventListener("pointerdown", press);
    canvas.removeEventListener("redraw", run.poke);
  };
}

/**
 * A footer at the bottom of a swimming pool. Your name is laid in mosaic on the floor, the water over it is
 * simulated, so the pointer leaves a wake, and a ring floats about for people to push.
 */
export function PoolFooter({
  brand = "Lido",
  text = "Heated to 28 degrees and open until the last person gets out.",
  groups = GROUPS,
  note = "© 2026 Lido Swimming Club",
  look = "lido",
  colors,
  children,
  className,
}: {
  /** The word on the floor of the pool. Short ones are easiest to read. */
  brand?: string;
  text?: string;
  groups?: Group[];
  note?: string;
  look?: keyof typeof LOOKS;
  /** Deep end, shallow end, tiles of the word and light. Use it to match your brand. */
  colors?: string[];
  /** Goes under the text, for example a sign up form. */
  children?: ReactNode;
  className?: string;
}) {
  const host = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const ink = colors?.length === 4 ? colors : LOOKS[look] ?? LOOKS.lido;
  const live = useRef(ink);

  useEffect(() => {
    live.current = ink;
    canvas.current?.dispatchEvent(new Event("redraw"));
  });
  useEffect(() => {
    const el = host.current, c = canvas.current;
    if (el && c) return keep(c, () => pool(el, c, () => live.current, brand));
  }, [brand]);

  const link = "rounded-sm outline-none decoration-1 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white";

  return (
    <footer
      ref={host}
      className={cn("@container relative isolate w-full overflow-hidden text-white", className)}
      style={{ background: `linear-gradient(${ink[0]} 40%, ${ink[1]})` }}
    >
      <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 -z-10 size-full opacity-0 transition-opacity duration-700" />
      <div className="mx-auto flex min-h-[46rem] max-w-[90rem] flex-col p-6 @3xl:min-h-[44rem] @3xl:p-12">
        <div className="flex flex-col justify-between gap-12 @3xl:flex-row">
          <div className="max-w-xs">
            <p className="text-pretty text-xl leading-snug">{text}</p>
            {children}
          </div>
          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-12 gap-y-8 @xl:grid-cols-3 @3xl:gap-x-16">
            {groups.map((g) => (
              <div key={g.title}>
                <h2 className="font-medium">{g.title}</h2>
                <ul className="mt-3 space-y-2 text-[0.9375rem]">
                  {g.links.map((l) => <li key={l.label}><a href={l.href} className={cn(link, "py-0.5 text-white/90")}>{l.label}</a></li>)}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <p className="mt-10 text-sm text-white/90 @3xl:mt-14">{note}</p>
      </div>
      {/* The same word as plain text, lying under the water for browsers that cannot draw it. */}
      <p className="absolute inset-x-0 bottom-0 -z-20 select-none text-center font-bold leading-none tracking-tight" style={{ color: ink[2], fontSize: `min(24rem, ${Math.round(150 / Math.max(3, brand.length))}cqw)` }}>{brand}</p>
    </footer>
  );
}
