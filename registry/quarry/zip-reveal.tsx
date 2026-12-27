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

/* Shell, lining, tape and teeth. */
const LOOKS = {
  rescue: ["#ff5a1f", "#1b2430", "#23262b", "#d9dde2"],
  glacier: ["#9ecbe6", "#f2542d", "#e9eef2", "#f0b429"],
  moss: ["#50663a", "#f0a63a", "#2b2a26", "#d8a24a"],
  ink: ["#1d1f26", "#d8ff3e", "#111215", "#c9ccd2"],
};

// A quilted jacket in two halves. uZip is how far down the slider is, uOpen how wide the top has parted.
const COAT = `uniform vec2 uSize,uSun;uniform float uDpr,uZip,uOpen,uUnit,uAway;uniform vec3 uInk[4];out vec4 o;
float h(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float gap(float y){float d=max(0.,uZip-y);return uAway+uOpen*(1.-exp(-d*d/(uSize.y*uSize.y*.16+d*uSize.y*.3)));}
// Height of the padding: a fat roll between each pair of seams, pinched into small folds where the thread pulls.
float pad(vec2 p,float side){float row=p.y/uUnit,i=floor(row),f=fract(row),x=p.x/uUnit+side*17.;float roll=pow(max(0.,sin(f*3.14159)),.55);
  // Folds start at the thread and die out towards the top of the roll. Each one leans its own way.
  float edge=min(f,1.-f),lean=(n(vec2(x*.7,i*3.+step(.5,f)*9.))-.5)*1.6,u=x+lean*edge;float tight=exp(-edge*5.)*smoothstep(.48,.26,edge);
  float fold=n(vec2(u*3.1,i*7.3+step(.5,f)*4.))*.60+n(vec2(u*6.7+3.,i*5.1+step(.5,f)*8.))*.40;
  float soft_=n(vec2(x*1.1+i*2.3,row*1.3)),dimple=n(vec2(x*2.3+i*1.7,f*2.2+i*4.));
  return roll*(.74+.34*soft_)+(fold-.5)*.46*tight*smoothstep(0.,.10,edge)+(dimple-.5)*.13*roll;}
void main(){vec2 p=vec2(gl_FragCoord.x,uSize.y*uDpr-gl_FragCoord.y)/uDpr;float mid=uSize.x*.5,g=gap(p.y),side=p.x<mid?-1.:1.,x=abs(p.x-mid)-g;
  float slope=(gap(p.y+1.)-gap(p.y-1.))*.5,px=1./uDpr,t=uUnit*.052,tooth=uUnit*.13;
  // Teeth take turns: one from the left, one from the right.
  float row=p.y/tooth+(side>0.?.5:0.),f=abs(fract(row)-.5)*tooth,reach=g<.6?-t*.62:-t*.95;vec2 q=vec2(x-(reach+t*1.15)*.5,f);vec2 b=abs(q)-vec2((t*1.15-reach)*.5,tooth*.235)+t*.16;float bite=length(max(b,0.))+min(max(b.x,b.y),0.)-t*.16;
  float teeth=smoothstep(px,-px,bite),cloth=smoothstep(-px,px,x);
  // Past the edge there is only the shadow the coat throws on what is underneath.
  float gx=gap(p.y-14.)-(abs(p.x-mid)),drop=exp(-max(0.,g-abs(p.x-mid)+0.)/22.)*.5*step(.5,g);
  if(cloth<.003&&teeth<.003){float deep=smoothstep(0.,30.,g);o=vec4(vec3(.015,.012,.02)*drop*deep,drop*deep);return;}
  float tape=smoothstep(t*3.3,t*3.3-1.5,x),welt=smoothstep(t*3.3,t*4.6,x);
  vec2 w=vec2(x,p.y);float e=2.2;
  float a=pad(w,side);vec2 d=vec2(pad(w+vec2(e,0.),side)-pad(w-vec2(e,0.),side),pad(w+vec2(0.,e),side)-pad(w-vec2(0.,e),side))*uUnit*.50/(2.*e);
  // The coat turns away from you as it falls open.
  float curl=exp(-max(0.,x)/(uUnit*.55));vec3 N=normalize(vec3(-d.x*side,d.y,1.));N.x-=side*(curl*.55*smoothstep(0.,uUnit,g)+slope*.35);
  N.x+=side*exp(-max(0.,x-t*3.3)/(t*2.4))*-.55*welt;N=normalize(N);
  vec3 L=normalize(vec3((uSun-p)*vec2(1.,-1.)/uSize.y,1.05)),V=vec3(0.,0.,1.),H=normalize(L+V);
  float dif=max(0.,dot(N,L)),wrap=max(0.,dot(N,L)*.6+.4),nh=max(0.,dot(N,H));
  float sheen=pow(nh,60.)*.50+pow(nh,12.)*.20,rim=pow(1.-max(0.,N.z),2.2);
  float seam=smoothstep(.1,.0,min(fract(p.y/uUnit),1.-fract(p.y/uUnit)));
  vec3 c=uInk[0]*(.07+1.02*wrap*wrap+.10*dif)*mix(.42,1.,smoothstep(-.05,.62,a))+sheen*(uInk[0]*.35+.65)+rim*uInk[0]*uInk[0]*.35;
  c*=.94+.1*n(p*.9);c*=1.-.4*seam;
  // Stitches along each seam.
  float sy=abs(fract(p.y/uUnit+.5)-.5)*uUnit,st=smoothstep(1.5,.7,sy)*smoothstep(.3,.36,abs(fract(p.x/9.)-.5));c=mix(c,uInk[0]*.42+.03,st*.55*step(t*5.,x));
  // The tape: a tight weave with a lip where it meets the shell.
  float weave=.5+.5*sin(p.y*2.1+x*2.6);vec3 k=uInk[2]*(.55+.5*wrap+.22*weave);k*=mix(.45,1.,smoothstep(t*3.3,t*2.3,x));c=mix(c,k,tape);
  c*=mix(1.,.55,smoothstep(t*5.6,t*3.3,x)*(1.-tape));
  float lit=smoothstep(tooth*.24,-tooth*.24,(fract(row)-.5)*tooth),edge=smoothstep(-t*.35,0.,bite);
  vec3 m=uInk[3]*(.3+.8*lit)+.55*pow(lit,5.)*(1.-edge)-.18*edge;m*=.75+.25*smoothstep(reach,t,x);
  float al=max(cloth*step(0.,x+px),teeth);c=mix(c,m,teeth);
  float open=smoothstep(0.,uUnit*.7,g);c*=mix(1.,mix(.55,1.,smoothstep(-t,uUnit*.42,x)),open*.55);
  o=vec4(sqrt(max(c,0.))*al,al);}`;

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

function zipper(host: HTMLElement, canvas: HTMLCanvasElement, slider: HTMLElement, pull: SVGGElement, now: () => { colors: string[]; scroll: boolean; done?: (open: boolean) => void }) {
  const gl = canvas.getContext("webgl2", { antialias: false, premultipliedAlpha: true });
  if (!gl) return () => {};
  const still = window.matchMedia("(prefers-reduced-motion: reduce)"), draw = program(gl, COAT);
  let W = 0, H = 0, gone = false, at = 0, v = 0, goal = 0.1, held = false, swing = 0, vs = 0, away = 0, was = false, offset = 0, touched = false;
  const sun = { x: 0.3, y: -0.1, tx: 0.3, ty: -0.1 };

  const run = runner(host, (dt) => {
    if (gone || gl.isContextLost()) return;
    const w = host.clientWidth, h = host.clientHeight, dpr = Math.min(window.devicePixelRatio || 1, 1.75), calm = still.matches, { colors, scroll, done } = now();
    if (w !== W || h !== H) {
      [W, H] = [w, h];
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
    }
    if (scroll && !held && !touched) {
      // The zip follows the page: closed as the section arrives, open once it fills the screen.
      const b = host.getBoundingClientRect(), room = Math.max(1, (host.parentElement?.offsetHeight ?? H) - innerHeight);
      goal = room > 40 ? Math.max(0.08, Math.min(1, -host.parentElement!.getBoundingClientRect().top / room + 0.08)) : Math.max(0.08, Math.min(1, 1.1 - b.top / innerHeight));
    }
    const old = at;
    if (calm) at = goal;
    else if (held) at += (goal - at) * (1 - Math.exp(-dt * 26));
    else {
      v = (v + (goal - at) * 70 * dt) * Math.exp(-dt * 13);
      at += v * dt;
    }
    const speed = (at - old) / Math.max(dt, 0.001);
    // The pull swings from the slider like a small weight.
    vs = (vs - (swing * 90 + speed * 26 * (held ? 0.4 : 1)) * dt) * Math.exp(-dt * 3.2);
    swing += vs * dt;
    const full = at > 0.97, gapTo = full ? W * 0.62 : 0;
    away += (gapTo - away) * (calm ? 1 : 1 - Math.exp(-dt * (full ? 3.2 : 6)));
    if (full !== was) {
      was = full;
      done?.(full);
      host.toggleAttribute("data-open", full);
    }
    const k = calm ? 1 : 1 - Math.exp(-dt * 5);
    sun.x += (sun.tx - sun.x) * k;
    sun.y += (sun.ty - sun.y) * k;
    const unit = Math.max(74, Math.min(132, H / 5.2)), zip = at * (H + 30) - 6, open = W * 0.4 * Math.min(1, at * 1.5) ** 1.25;
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    draw.use();
    draw.set("uSize", W, H);
    draw.set("uDpr", dpr);
    draw.set("uSun", sun.x * W, sun.y * H);
    draw.set("uZip", zip);
    draw.set("uOpen", open);
    draw.set("uUnit", unit);
    draw.set("uAway", away);
    colors.forEach((c, i) => draw.set(`uInk[${i}]`, ...linear(c)));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    slider.style.transform = `translate(${W / 2}px, ${zip}px) scale(${unit / 110})`;
    slider.style.opacity = String(Math.max(0, 1 - away / 60));
    pull.style.transform = `rotate(${Math.max(-70, Math.min(70, swing * 20))}deg)`;
    host.toggleAttribute("data-drawn", true);
    slider.setAttribute("aria-valuenow", String(Math.round(at * 100)));
    return held || Math.abs(goal - at) > 0.0004 || Math.abs(v) > 0.001 || Math.abs(vs) + Math.abs(swing) > 0.004 || Math.abs(gapTo - away) > 0.3 || Math.hypot(sun.tx - sun.x, sun.ty - sun.y) > 0.002;
  });
  const y = (e: PointerEvent) => {
    const b = host.getBoundingClientRect();
    return ((e.clientY - b.top) / b.height) * (H / (H + 30));
  };
  const down = (e: PointerEvent) => {
    if (e.button) return;
    e.preventDefault();
    slider.setPointerCapture(e.pointerId);
    held = touched = true;
    offset = goal - y(e);
    vs += (Math.random() - 0.5) * 4;
    run.poke();
  };
  const move = (e: PointerEvent) => {
    const b = host.getBoundingClientRect();
    Object.assign(sun, { tx: (e.clientX - b.left) / b.width, ty: (e.clientY - b.top) / b.height - 0.25 });
    if (held) goal = Math.max(0.06, Math.min(1, y(e) + offset));
    run.poke();
  };
  const up = () => {
    if (!held) return;
    held = false;
    // Past the middle it runs the rest of the way by itself.
    v = 0;
    goal = goal > 0.62 ? 1 : goal < 0.2 ? 0.1 : goal;
    run.poke();
  };
  const key = (e: KeyboardEvent) => {
    const step = { ArrowDown: 0.1, ArrowUp: -0.1, PageDown: 0.3, PageUp: -0.3, Home: -1, End: 1 }[e.key];
    if (!step) return;
    e.preventDefault();
    touched = true;
    goal = Math.max(0.1, Math.min(1, goal + step));
    run.poke();
  };
  const flip = () => {
    touched = true;
    goal = goal > 0.6 ? 0.1 : 1;
    run.poke();
  };
  slider.addEventListener("pointerdown", down);
  slider.addEventListener("keydown", key);
  host.addEventListener("pointermove", move);
  host.addEventListener("pointerup", up);
  host.addEventListener("pointercancel", up);
  host.addEventListener("dblclick", flip);
  host.addEventListener("flip", flip);
  canvas.addEventListener("redraw", run.poke);
  window.addEventListener("scroll", run.poke, { passive: true });
  return () => {
    gone = true;
    run.stop();
    slider.removeEventListener("pointerdown", down);
    slider.removeEventListener("keydown", key);
    host.removeEventListener("pointermove", move);
    host.removeEventListener("pointerup", up);
    host.removeEventListener("pointercancel", up);
    host.removeEventListener("dblclick", flip);
    host.removeEventListener("flip", flip);
    canvas.removeEventListener("redraw", run.poke);
    window.removeEventListener("scroll", run.poke);
  };
}

/**
 * A quilted jacket zipped over your content. Drag the zip down and the halves fall apart, or let the page's scroll do
 * it. Past the middle it runs open by itself. Double click to zip it up again.
 */
export function ZipReveal({
  children,
  look = "rescue",
  colors,
  scroll = false,
  onOpen,
  className,
}: {
  /** What is inside the jacket. */
  children: ReactNode;
  look?: keyof typeof LOOKS;
  /** Shell, lining, tape and teeth. */
  colors?: string[];
  /** Follow the page's scroll until someone takes hold of the zip. */
  scroll?: boolean;
  onOpen?: (open: boolean) => void;
  className?: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const slider = useRef<HTMLDivElement>(null);
  const pull = useRef<SVGGElement>(null);
  const ink = colors?.length === 4 ? colors : LOOKS[look] ?? LOOKS.rescue;
  const live = useRef({ colors: ink, scroll, done: onOpen });

  useEffect(() => {
    live.current = { colors: ink, scroll, done: onOpen };
    canvas.current?.dispatchEvent(new Event("redraw"));
  });
  useEffect(() => {
    const el = host.current, c = canvas.current, s = slider.current, p = pull.current;
    if (el && c && s && p) return keep(c, () => zipper(el, c, s, p, () => live.current));
  }, []);

  return (
    <div ref={host} className={cn("group/zip relative isolate w-full select-none overflow-hidden", className)} style={{ background: ink[1] }}>
      {children}
      <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 z-10 size-full" />
      <div
        ref={slider}
        role="slider"
        tabIndex={0}
        aria-label="Zip"
        aria-orientation="vertical"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={10}
        className="absolute left-0 top-0 z-20 -ml-10 -mt-6 h-40 w-20 origin-[40px_24px] cursor-grab touch-none opacity-0 outline-none group-data-[open]/zip:pointer-events-none active:cursor-grabbing"
      >
        <svg viewBox="0 0 80 160" className="size-full overflow-visible drop-shadow-[0_6px_6px_rgb(0_0_0/45%)]">
          <defs>
            <linearGradient id="zip-metal" x2="1"><stop stopColor="#8d949c" /><stop offset=".28" stopColor="#fbfcfd" /><stop offset=".6" stopColor="#c3c8ce" /><stop offset="1" stopColor="#747b84" /></linearGradient>
            <linearGradient id="zip-cord" x2="1"><stop stopColor={ink[1]} /><stop offset=".45" stopColor={`color-mix(in oklab, ${ink[1]} 72%, #fff)`} /><stop offset="1" stopColor={ink[1]} /></linearGradient>
          </defs>
          <path d="M26 2Q40-6 54 2L58 22Q58 42 46 50H34Q22 42 22 22Z" fill="url(#zip-metal)" stroke="#4d545c" strokeWidth=".8" />
          <path d="M34 9h12v27a6 6 0 0 1-12 0Z" fill="#59616a" /><path d="M36.500 8h7v25a3.500 3.5 0 0 1-7 0Z" fill="url(#zip-metal)" />
          <g ref={pull} style={{ transformOrigin: "40px 30px", transformBox: "view-box" }}>
            <path d="M33 30a7 7 0 0 1 14 0v14H33Z" fill="none" stroke="url(#zip-metal)" strokeWidth="4.5" />
            <path d="M33 46h14l3 62q0 14-10 14t-10-14Z" fill="url(#zip-cord)" stroke="#000" strokeOpacity=".25" />
            <path d="M36 58h8M35.500 66h9M35 74h10M34.500 82h11M34 90h12M34 98h12" stroke="#fff" strokeOpacity=".32" strokeWidth="2.2" strokeLinecap="round" />
          </g>
          <rect x="14" y="-8" width="52" height="138" rx="16" fill="none" stroke="#fff" strokeWidth="3" className="opacity-0 [div:focus-visible>svg>&]:opacity-100" />
        </svg>
      </div>
      <button type="button" onClick={() => host.current?.dispatchEvent(new Event("flip"))} className="absolute bottom-4 right-4 z-20 rounded-full bg-black/75 px-4 py-2.5 text-sm font-medium text-white opacity-0 transition-[opacity,scale] duration-200 active:scale-[.97] group-data-[open]/zip:opacity-100 [&:not(:focus-visible)]:pointer-events-none group-data-[open]/zip:!pointer-events-auto">
        Zip it up
      </button>
    </div>
  );
}
