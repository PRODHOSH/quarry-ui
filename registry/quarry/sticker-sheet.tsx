"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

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

const PLACE = `#version 300 es
uniform vec2 uSize,uAt;uniform float uReach;out vec2 p;void main(){p=(vec2(float(gl_VertexID&1),float(gl_VertexID>>1))*2.-1.)*uReach;gl_Position=vec4((p+uAt)/uSize*2.-1.,0.,1.);}`;

// The sticker bends round an invisible roller. uFold is where the roller touches the table, uDir the way it is pulled.
const VINYL = `in vec2 p;uniform sampler2D uArt;uniform vec2 uHalf,uDir,uSun;uniform float uTurn,uFold,uRoll,uLift,uBlur;out vec4 o;const float PI=3.14159265;
vec2 uv(float t,vec2 s){vec2 m=uDir*t+s;float c=cos(uTurn),k=sin(uTurn);m=vec2(c*m.x+k*m.y,-k*m.x+c*m.y)/uHalf;return vec2(m.x,-m.y)*.5+.5;}
float inside(vec2 u){return step(0.,min(min(u.x,u.y),min(1.-u.x,1.-u.y)));}
vec4 art(float t,vec2 s){vec2 u=uv(t,s);return textureLod(uArt,u,uBlur)*inside(u);}
float soft(float t,vec2 s,float l){vec2 u=uv(t,s);return textureLod(uArt,clamp(u,0.,1.),l).a*smoothstep(-.09,.05,min(min(u.x,u.y),min(1.-u.x,1.-u.y)));}
// How dark the ground is under the lifted part, and under the part still lying down.
float flapShade(vec2 q,float l){float t=dot(q,uDir);vec2 s=q-t*uDir;return t<uFold-uRoll?0.:soft(2.*uFold-t-PI*uRoll,s,l)*smoothstep(uFold-uRoll,uFold,t);}
void main(){float t=dot(p,uDir);vec2 s=p-t*uDir;float d=(uFold-t)/uRoll;vec4 low=vec4(0.),up=vec4(0.);
  if(d<=0.){low=art(t,s);}
  else if(d<1.){float l=asin(d);low=art(uFold-l*uRoll,s);low.rgb*=1.-.35*d;}
  if(d<=0.){up=art(2.*uFold-t-PI*uRoll,s);}
  else if(d<1.){up=art(uFold-(PI-asin(d))*uRoll,s);}
  // The underside: white paper with a ghost of the picture, lit along the bend.
  float a=clamp(d,0.,1.),n=cos(asin(a));vec3 back=mix(vec3(.955,.945,.92),up.rgb/max(up.a,.01),.05);back*=mix(.60,1.,pow(n,.7));back+=.10*smoothstep(.75,.2,abs(d-.32))*step(0.,d);
  back*=1.-.07*smoothstep(0.,uRoll*5.,max(0.,t-uFold));up=vec4(back*up.a,up.a);
  if(low.a>0.){float dark=flapShade(p+vec2(-5.,8.)*(.5+uRoll*.05),4.6);low.rgb*=1.-.42*dark;
    vec2 g=(p-uSun)/max(uHalf.x,uHalf.y);low.rgb+=low.a*.10*exp(-dot(g,g)*1.3);}
  vec2 off=vec2(-3.,9.)*(.25+uLift*3.);float under=max(soft(dot(p+off,uDir),p+off-dot(p+off,uDir)*uDir,mix(1.6,5.,uLift))*step(uFold,dot(p+off,uDir)),flapShade(p+vec2(-6.,12.)*(.8+uLift*2.),4.8)*.8);
  vec4 c=low*(1.-up.a)+up;float w=under*mix(.30,.27,uLift);o=vec4(c.rgb,c.a+w*(1.-c.a));}`;

type Sticker = { src: string; alt: string; /** Centre, from 0 to 100 across and down. */ x: number; y: number; /** Width in pixels when the sheet is 1200 wide. */ size?: number; turn?: number };
type Piece = { tex: WebGLTexture; alpha: Uint8ClampedArray; aw: number; ah: number; tw: number; hw: number; hh: number; x: number; y: number; turn: number; dx: number; dy: number; fold: number; vf: number; lift: number; loose: boolean; wait: number; gx: number; gy: number; goal: number; button: HTMLElement; id: number };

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

/** Cuts the picture out with a white border, as a sticker printer would. */
function cut(img: HTMLImageElement, border: number) {
  const k = Math.min(1, 520 / Math.max(img.naturalWidth, img.naturalHeight)), w = Math.round(img.naturalWidth * k), h = Math.round(img.naturalHeight * k), b = Math.max(w, h) * border, pad = Math.ceil(b) + 3;
  const c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true })!;
  c.width = w + pad * 2;
  c.height = h + pad * 2;
  for (const r of [b, b * 0.6]) for (let i = 0; i < 40; i++) g.drawImage(img, pad + Math.cos((i / 40) * Math.PI * 2) * r, pad + Math.sin((i / 40) * Math.PI * 2) * r, w, h);
  g.globalCompositeOperation = "source-in";
  g.fillStyle = "#fdfcf8";
  g.fillRect(0, 0, c.width, c.height);
  g.globalCompositeOperation = "source-over";
  g.drawImage(img, pad, pad, w, h);
  return { c, grow: c.width / w, tall: c.height / c.width };
}

function sheet(host: HTMLElement, canvas: HTMLCanvasElement, buttons: HTMLElement[], border: number) {
  const gl = canvas.getContext("webgl2", { antialias: false, premultipliedAlpha: true });
  if (!gl) return () => {};
  const still = window.matchMedia("(prefers-reduced-motion: reduce)"), draw = program(gl, VINYL, PLACE);
  let W = 0, H = 0, gone = false, pile: Piece[] = [], held: Piece | null = null, near: Piece | null = null, dpr = 1;
  const at = { x: 0, y: 0, vx: 0, vy: 0 };
  const span = (s: Piece) => {
    // How far the sticker reaches in the direction it is being pulled.
    const c = Math.cos(s.turn), k = Math.sin(s.turn);
    return Math.abs(s.dx * c + s.dy * k) * s.hw + Math.abs(-s.dx * k + s.dy * c) * s.hh;
  };
  const roller = (s: Piece) => Math.max(7, Math.min(s.hw, s.hh) * 0.17);
  // Where a point of the sticker ends up once it has gone round the roller.
  const bent = (t: number, fold: number, r: number) => {
    const l = fold - t;
    return l <= 0 ? t : l < Math.PI * r ? fold - r * Math.sin(l / r) : fold + l - Math.PI * r;
  };

  const fit = () => {
    for (const s of pile) {
      const e = s.button, old = s.hw;
      s.hw = (e.offsetWidth / 2) * Number(e.dataset.grow);
      s.hh = s.hw * Number(e.dataset.tall);
      if (!old || !e.dataset.moved) Object.assign(s, { x: e.offsetLeft, y: H - e.offsetTop });
      s.x = Math.max(s.hw * 0.4, Math.min(W - s.hw * 0.4, s.x));
      s.y = Math.max(s.hh * 0.4, Math.min(H - s.hh * 0.4, s.y));
      if (!old) s.fold = still.matches ? -span(s) : span(s) * 0.1;
    }
  };

  const run = runner(host, (dt) => {
    if (gone || gl.isContextLost()) return;
    const w = host.clientWidth, h = host.clientHeight;
    if (w !== W || h !== H) {
      [W, H] = [w, h];
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      fit();
    }
    const drag = Math.exp(-dt * 9), speed = Math.hypot(at.vx, at.vy);
    let busy = !!held;
    at.vx *= drag;
    at.vy *= drag;
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    draw.use();
    draw.set("uSize", W, H);
    for (const s of pile) {
      const r = roller(s), reach = span(s);
      if (s.wait > 0) {
        s.wait -= dt;
        busy = true;
        if (!still.matches) continue;
      }
      if (held === s) {
        if (!s.loose) {
          // Still stuck: the point under the finger goes where the finger goes, and the fold follows from that.
          const px = at.x - s.gx, py = at.y - s.gy, d = Math.hypot(px, py);
          if (d > 2) {
            const k = d < 30 && s.fold > -reach ? 0.35 : 1, nx = s.dx + (px / d - s.dx) * k, ny = s.dy + (py / d - s.dy) * k, l = Math.hypot(nx, ny) || 1;
            s.dx = nx / l;
            s.dy = ny / l;
            const t = (s.gx - s.x) * s.dx + (s.gy - s.y) * s.dy, ease = Math.min(1, d / 60);
            s.goal = t + (d + Math.PI * r * ease * ease * (3 - 2 * ease)) / 2;
          }
          s.fold += (Math.max(-reach, s.goal) - s.fold) * (1 - Math.exp(-dt * 34));
          if (s.fold > reach * 0.62) {
            s.loose = true;
            // From now on remember the finger by its place on the sticker.
            Object.assign(s, { gx: s.gx - s.x, gy: s.gy - s.y });
          }
        } else {
          // In the hand: the front edge flutters back with the speed.
          const want = -reach + Math.min(reach * 0.8, r * 1.1 + speed * 0.05);
          if (speed > 120) {
            const k = Math.min(1, dt * 5), nx = s.dx + (-at.vx / speed - s.dx) * k, ny = s.dy + (-at.vy / speed - s.dy) * k, l = Math.hypot(nx, ny) || 1;
            s.dx = nx / l;
            s.dy = ny / l;
          }
          s.vf = (s.vf + (want - s.fold) * 190 * dt) * Math.exp(-dt * 15);
          s.fold += s.vf * dt;
          const t = s.gx * s.dx + s.gy * s.dy, move = bent(t, s.fold, r) - t;
          s.x = at.x - s.gx - s.dx * move;
          s.y = at.y - s.gy - s.dy * move;
        }
        s.lift += ((s.loose ? 1 : 0) - s.lift) * (1 - Math.exp(-dt * 12));
      } else {
        // Let go: it drops, then smooths itself down from one side to the other.
        s.lift += (0 - s.lift) * (1 - Math.exp(-dt * 20));
        const tease = near === s && !still.matches ? r * 1.5 : 0, want = -reach + tease;
        if (still.matches) s.fold = want;
        else if (s.lift < 0.25) {
          s.vf = (s.vf + (want - s.fold) * 150 * dt) * Math.exp(-dt * 21);
          s.fold += s.vf * dt;
        }
        if (s.lift > 0.004 || Math.abs(want - s.fold) > 0.3 || Math.abs(s.vf) > 1) busy = true;
        else Object.assign(s, { fold: want, lift: 0, vf: 0 });
      }
      const size = 1 + s.lift * 0.05;
      draw.image("uArt", 0, s.tex);
      draw.set("uAt", s.x, s.y);
      draw.set("uReach", Math.hypot(s.hw, s.hh) * (s.fold > -reach + 1 ? 2.6 : 1.12) + 50 * s.lift + 14);
      draw.set("uHalf", s.hw * size, s.hh * size);
      draw.set("uTurn", s.turn);
      draw.set("uDir", s.dx, s.dy);
      draw.set("uFold", s.fold);
      draw.set("uRoll", r);
      draw.set("uLift", s.lift);
      draw.set("uSun", W * 0.35 - s.x, H * 0.9 - s.y);
      draw.set("uBlur", Math.max(0, Math.log2(s.tw / (s.hw * 2 * dpr))));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      s.button.style.translate = `calc(-50% + ${s.x - s.button.offsetLeft}px) calc(-50% + ${H - s.y - s.button.offsetTop}px)`;
    }
    host.toggleAttribute("data-drawn", pile.length > 0);
    return busy;
  });

  Promise.all(
    buttons.map(async (button, i) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.src = button.querySelector("img")!.src;
      await img.decode();
      const { c, grow, tall } = cut(img, border), tex = gl.createTexture()!, small = document.createElement("canvas");
      Object.assign(button.dataset, { grow, tall });
      small.width = 64;
      small.height = Math.round(64 * tall);
      const g = small.getContext("2d", { willReadFrequently: true })!;
      g.drawImage(c, 0, 0, small.width, small.height);
      if (gone) return null;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      for (const t of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, t, gl.CLAMP_TO_EDGE);
      const a = 0.7 + i * 1.9;
      return { tex, alpha: g.getImageData(0, 0, small.width, small.height).data, aw: small.width, ah: small.height, tw: c.width, hw: 0, hh: 0, x: 0, y: 0, turn: (-Number(button.dataset.turn) * Math.PI) / 180, dx: Math.cos(a), dy: Math.sin(a), fold: 0, vf: 0, lift: still.matches ? 0 : 1, loose: false, wait: 0.15 + i * 0.13, gx: 0, gy: 0, goal: 0, button, id: i } as Piece;
    }),
  )
    .then((made) => {
      if (gone) return;
      pile = made.filter((s) => s !== null);
      W = 0;
      run.poke();
    })
    .catch(() => {});

  const spot = (e: { clientX: number; clientY: number }) => {
    const b = host.getBoundingClientRect(), k = host.clientWidth / b.width;
    return [(e.clientX - b.left) * k, (b.bottom - e.clientY) * k] as const;
  };
  const under = (x: number, y: number) => {
    for (let i = pile.length - 1; i >= 0; i--) {
      const s = pile[i], dx = x - s.x, dy = y - s.y, c = Math.cos(s.turn), k = Math.sin(s.turn), u = ((c * dx + k * dy) / s.hw) * 0.5 + 0.5, v = 0.5 - ((-k * dx + c * dy) / s.hh) * 0.5;
      if (u > 0 && u < 1 && v > 0 && v < 1 && s.alpha[(Math.floor(v * s.ah) * s.aw + Math.floor(u * s.aw)) * 4 + 3] > 90) return s;
    }
    return null;
  };
  const grab = (s: Piece) => {
    pile = [...pile.filter((o) => o !== s), s];
    s.button.dataset.moved = "1";
  };
  const down = (e: PointerEvent) => {
    if (e.button) return;
    const [x, y] = spot(e), s = under(x, y);
    if (!s) return;
    e.preventDefault();
    host.setPointerCapture(e.pointerId);
    grab(s);
    Object.assign(at, { x, y, vx: 0, vy: 0 });
    Object.assign(s, { gx: x, gy: y, loose: false, goal: -span(s), vf: 0 });
    held = s;
    host.style.cursor = "grabbing";
    run.poke();
  };
  let then = 0;
  const move = (e: PointerEvent) => {
    const [x, y] = spot(e);
    if (held) {
      const dt = Math.max(8, e.timeStamp - then) / 1000;
      Object.assign(at, { vx: at.vx * 0.6 + ((x - at.x) / dt) * 0.4, vy: at.vy * 0.6 + ((y - at.y) / dt) * 0.4, x, y });
    } else {
      // The nearest edge lifts a little to say it can be peeled.
      const s = e.pointerType === "mouse" ? under(x, y) : null;
      if (s && s !== near && s.fold < -span(s) + 2) {
        const d = Math.hypot(x - s.x, y - s.y) || 1;
        s.dx = (s.x - x) / d;
        s.dy = (s.y - y) / d;
        s.fold = -span(s);
      }
      near = s;
      host.style.cursor = s ? "grab" : "";
    }
    then = e.timeStamp;
    run.poke();
  };
  const up = () => {
    if (held?.loose) {
      const s = held;
      s.x = Math.max(s.hw * 0.4, Math.min(W - s.hw * 0.4, s.x));
      s.y = Math.max(s.hh * 0.4, Math.min(H - s.hh * 0.4, s.y));
    }
    held = near = null;
    host.style.cursor = "";
    run.poke();
  };
  const leave = () => {
    if (!held) near = null;
    run.poke();
  };
  // A finger on a sticker peels it. A finger anywhere else scrolls the page.
  const touch = (e: TouchEvent) => {
    const [x, y] = spot(e.touches[0]);
    if (under(x, y)) e.preventDefault();
  };
  const key = (e: KeyboardEvent) => {
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key], s = pile.find((o) => o.button === e.target);
    if (!step || !s) return;
    e.preventDefault();
    grab(s);
    s.x = Math.max(s.hw * 0.4, Math.min(W - s.hw * 0.4, s.x + step[0] * 16));
    s.y = Math.max(s.hh * 0.4, Math.min(H - s.hh * 0.4, s.y + step[1] * 16));
    s.lift = still.matches ? 0 : 0.6;
    run.poke();
  };
  const on: [string, EventListener, AddEventListenerOptions?][] = [["pointerdown", down as EventListener], ["pointermove", move as EventListener], ["pointerup", up], ["pointercancel", up], ["pointerleave", leave], ["touchstart", touch as EventListener, { passive: false }], ["keydown", key as EventListener]];
  for (const [n, f, o] of on) host.addEventListener(n, f, o);
  return () => {
    gone = true;
    run.stop();
    for (const [n, f] of on) host.removeEventListener(n, f);
  };
}

/**
 * Vinyl stickers you can really peel. Pull one and it curls round your finger, shows its paper back, comes away and
 * sticks down wherever you let go. The white border is cut for you from any picture with a clear background.
 */
export function StickerSheet({
  stickers,
  border = 0.032,
  children,
  className,
}: {
  stickers: Sticker[];
  /** Width of the white border, as a share of the sticker. */
  border?: number;
  /** Whatever the stickers are stuck on. */
  children?: ReactNode;
  className?: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const key = stickers.map((s) => s.src).join(" ");

  useEffect(() => {
    const el = host.current, c = canvas.current;
    if (el && c) return keep(c, () => sheet(el, c, Array.from(el.querySelectorAll<HTMLElement>("[data-sticker]")), border));
  }, [key, border]);

  return (
    <div ref={host} className={cn("group/sheet @container relative isolate w-full select-none overflow-hidden", className)}>
      {children}
      {stickers.map((s, i) => (
        <button
          key={s.src + i}
          type="button"
          data-sticker
          data-turn={s.turn ?? 0}
          aria-label={`${s.alt} sticker. Move it with the arrow keys.`}
          className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-1/2 rounded-2xl outline-offset-8 outline-current focus-visible:outline-2"
          style={{ left: `${s.x}%`, top: `${s.y}%`, width: `clamp(${(s.size ?? 220) * 0.5}px, ${(s.size ?? 220) / 12}cqw, ${(s.size ?? 220) * 1.25}px)` }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={s.src} alt="" draggable={false} className="block h-auto w-full group-data-drawn/sheet:opacity-0" style={{ rotate: `${s.turn ?? 0}deg` }} />
        </button>
      ))}
      <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 z-10 size-full" />
    </div>
  );
}
