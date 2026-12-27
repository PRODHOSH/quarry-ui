"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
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

const FRAG = `
uniform vec2 size;uniform float hour,clock,wide;uniform sampler2D text;out vec4 o;
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n1(float x){float i=floor(x),f=x-i;f=f*f*(3.-2.*f);return mix(h1(i),h1(i+1.),f);}
float n2(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
float rough(float x,float s){return n1(x*2.3+s)*.5+n1(x*5.1+s*3.)*.26+n1(x*11.7+s*7.)*.13+n1(x*27.+s)*.06;}
// Colours of the day. Each one is a print block: sky top, sky low, far hills, near hills.
void tone(float h,out vec3 a,out vec3 b,out vec3 far,out vec3 near,out vec3 snow){
  float day=smoothstep(5.4,8.2,h)*(1.-smoothstep(16.4,19.,h));
  float dawn=exp(-pow((h-6.3)/1.15,2.)),dusk=exp(-pow((h-18.1)/1.2,2.));
  a=mix(vec3(.028,.047,.13),vec3(.16,.42,.66),day);b=mix(vec3(.10,.15,.30),vec3(.74,.85,.86),day);
  a=mix(a,vec3(.23,.25,.46),dawn*.8);b=mix(b,vec3(.98,.68,.52),dawn*.92);
  a=mix(a,vec3(.22,.13,.34),dusk*.85);b=mix(b,vec3(.99,.47,.25),dusk*.95);
  far=mix(vec3(.10,.13,.27),vec3(.20,.37,.55),day);far=mix(far,vec3(.33,.20,.36),max(dawn*.7,dusk*.8));
  near=mix(vec3(.022,.032,.075),vec3(.075,.20,.22),day);near=mix(near,vec3(.12,.06,.13),max(dawn*.6,dusk*.8));
  snow=mix(vec3(.42,.49,.70),vec3(.97,.98,.97),day);snow=mix(snow,vec3(1.,.77,.68),dawn*.85);snow=mix(snow,vec3(1.,.66,.52),dusk*.9);}
vec3 view(vec2 p){
  // p.x runs from the middle in units of height, p.y goes up from the water.
  vec3 a,b,far,near,snow;tone(hour,a,b,far,near,snow);
  float px=1.6/size.y;vec3 c=mix(b,a,pow(clamp(p.y/.78,0.,1.),.8));
  float turn=(hour-6.)/12.*3.14159,night=smoothstep(.12,-.16,sin(turn));
  vec2 g=floor(p*90.),q=fract(p*90.)-.5;float s=h2(g);
  if(s>.985)c+=night*smoothstep(.2,.0,length(q-(vec2(h2(g+3.),h2(g+7.))-.5)*.5))*(.45+.55*sin(clock*(1.+s*2.)+s*900.))*smoothstep(.2,.55,p.y);
  float reach=min(wide*.42,.8);vec2 sun=vec2(-cos(turn)*reach,sin(turn)*.68-.02),moon=vec2(cos(turn)*reach,-sin(turn)*.62+.03);
  float low=1.-smoothstep(.0,.5,sun.y);float ds=length(p-sun);
  vec3 disc=mix(vec3(1.,.96,.80),vec3(.96,.24,.12),low);
  c+=(disc*vec3(1.,.8,.6))*exp(-ds*5.)*.22*(1.-night);c=mix(c,disc,smoothstep(px,-px,ds-.074));
  float dm=length(p-moon);c+=vec3(.35,.42,.6)*exp(-dm*7.)*.25*night;c=mix(c,vec3(.95,.94,.85)-.07*step(.52,n2((p-moon)*38.)),smoothstep(px,-px,dm-.05)*night);
  // The time stands here, behind every hill.
  vec2 t=vec2(p.x/wide+.5,(p.y-.10)/.62);
  if(t.y>0.&&t.y<1.&&t.x>0.&&t.x<1.){float k=texture(text,vec2(t.x,1.-t.y)).a;vec3 ink=mix(vec3(1.,.985,.94),snow,.35*night);c=mix(c,ink,k*mix(.97,.93,night));}
  float drift=clock*.006;
  // Long flat bands of cloud, the way a printer cuts them.
  for(int i=0;i<3;i++){float f=float(i),y=.26+f*.085,w=n1(p.x*1.7+drift*(3.-f)*3.+f*9.)-.42;float th=.019*smoothstep(0.,.3,w);
    c=mix(c,mix(b,vec3(1.),.35*(1.-night)),smoothstep(px*2.,-px,abs(p.y-y-.012*n1(p.x*3.+f))-th)*step(.001,th)*.82);}
  // The mountain. Steep at the top and long at the foot, with its peak between the hours and the minutes.
  // On a narrow screen it is a smaller mountain, so it still fits between the digits.
  float fit=clamp(wide/1.15,.34,1.),x=abs(p.x)/fit,lean=n1(p.x*14.)*.012,peak=(.485*exp(-x*2.75)+.045*exp(-x*.8)-.02)*mix(.4,1.,fit)+.05*(1.-fit)+lean*smoothstep(0.,.08,x)-.022*exp(-pow(p.x/.028,2.))*(.7+.3*n1(p.x*90.));
  if(p.y<peak+px){float k=smoothstep(px,-px,p.y-peak);vec3 m=mix(b,far,.62+.38*smoothstep(.02,.4,p.y));
    float line=.315*mix(.55,1.,fit)-.05*(n1(p.x*34.+2.)-.5)-.11*fit*abs(fract(p.x*13.+n1(p.x*8.)*.7)-.5)-.03*n1(p.x*80.);
    float cap=smoothstep(-px,px,p.y-line);m=mix(m,snow,cap);
    float side=smoothstep(.0,.012,p.x-(.018*(n1(p.y*26.)-.5)));float lit=hour<12.?side:1.-side;m=mix(m,mix(far*.86,snow*vec3(.72,.78,.9),cap),lit*.42);
    c=mix(c,m,k);}
  for(int i=0;i<3;i++){float f=float(i),top=(.155-f*.047)+rough(p.x*(1.1+f*.5),f*17.+4.)*(.13-f*.026)*(.45+.55*smoothstep(.0,.6,x));
    float tooth=(i==0?.0:.016+.008*f)*(abs(fract(p.x*(46.-f*9.)+n1(p.x*9.))-.5)*-2.+1.)*(.4+n1(p.x*31.+f*5.));top+=tooth;
    vec3 m=mix(far,near,.25+f*.36);m=mix(mix(m,b,.55-f*.1),m,smoothstep(.0,.16-f*.03,p.y+.03));
    c=mix(c,m,smoothstep(px,-px,p.y-top));}
  return c;}
void main(){
  vec2 uv=gl_FragCoord.xy/size;float shore=.17;vec2 p=vec2((uv.x-.5)*size.x/size.y,uv.y-shore)/(1.-shore);vec3 c;
  if(p.y>0.)c=view(p);
  else{float d=-p.y;float r=(n2(vec2(p.x*5.,d*95.+clock*.55))-.5)*(.012+d*.17)+(n2(vec2(p.x*16.,d*230.-clock*.9))-.5)*.05*d;
    vec3 a,b,f,n,s;tone(hour,a,b,f,n,s);c=mix(view(vec2(p.x+r,d*3.1+abs(r)*.6+.004)),a,.26+d*.6)*.93;
    c=mix(c,s,.32*step(.93,n2(vec2(p.x*3.+clock*.03,d*170.)))*smoothstep(.0,.05,d));c*=.75+.25*smoothstep(0.,.008,d);}
  // Paper.
  float fibre=n2(gl_FragCoord.xy*vec2(.7,.12))*.5+n2(gl_FragCoord.xy*.45)*.5;c*=.965+.06*fibre;c+=(h2(gl_FragCoord.xy)-.5)/200.;
  o=vec4(c,1.);}`;

type Read = { left: string; right: string; words: string; hour: number };
const two = (n: number) => String(n).padStart(2, "0");
const some = (n: number, what: string) => `${n} ${what}${n === 1 ? "" : "s"}`;

/** Reads the hour in any time zone, and turns it into the two pairs of digits either side of the mountain. */
function read(now: number, zone?: string, hour12?: boolean, until?: number): Read {
  const part = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: zone, hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }).formatToParts(now).map((p) => [p.type, Number(p.value)]));
  const { hour: h, minute: m, second: s } = part, hour = h + m / 60 + s / 3600;
  if (until !== undefined) {
    const left = Math.max(0, Math.ceil((until - now) / 1000)), d = Math.floor(left / 86400), hh = Math.floor(left / 3600) % 24, mm = Math.floor(left / 60) % 60;
    const [a, b, words] = d ? [d, hh, `${some(d, "day")} and ${some(hh, "hour")} to go`] : hh ? [hh, mm, `${some(hh, "hour")} and ${some(mm, "minute")} to go`] : [mm, left % 60, left ? "Nearly there" : "It is time"];
    return { left: two(a), right: two(b), words, hour };
  }
  const show = hour12 ? h % 12 || 12 : h;
  return { left: hour12 ? String(show) : two(show), right: two(m), words: `${show}:${two(m)}${hour12 ? (h < 12 ? " am" : " pm") : ""}`, hour };
}

/**
 * A clock behind a mountain. The digits stand in the sky, the peak is the colon, and the light is whatever the light
 * really is at that hour. Drag across it to see the rest of the day. Give it a date and it counts down instead.
 */
export function RidgeClock({
  zone,
  hour12 = false,
  until,
  at,
  children,
  className,
}: {
  /** A time zone, like Asia/Tokyo. Left out, it is the time where the reader is. */
  zone?: string;
  hour12?: boolean;
  /** Count down to this moment instead of telling the time. */
  until?: Date | string | number;
  /** Stop the clock at this moment. Handy for pictures. */
  at?: Date | string | number;
  /** Anything to put over the scene, like the name of the place. */
  children?: ReactNode;
  className?: string;
}) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [words, setWords] = useState("");
  const [flat, setFlat] = useState(false);
  const goal = until === undefined ? undefined : +new Date(until), fixed = at === undefined ? undefined : +new Date(at);

  useEffect(() => {
    const el = root.current!, view = canvas.current!, still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const gl = view.getContext("webgl2", { antialias: false, alpha: false });
    const now = () => read(fixed ?? Date.now(), zone, hour12, goal);
    const tell = () => setWords(now().words);
    const first = requestAnimationFrame(tell), each = setInterval(tell, 1000);
    const quit = () => {
      cancelAnimationFrame(first);
      clearInterval(each);
    };
    if (!gl) {
      const f = requestAnimationFrame(() => setFlat(true));
      return () => {
        cancelAnimationFrame(f);
        quit();
      };
    }
    const stop = keep(view, () => {
      const p = program(gl, FRAG), tex = gl.createTexture(), pen = document.createElement("canvas"), g = pen.getContext("2d")!;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
      for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      // One slot for each digit: what it shows, what it showed before and how far the change has got.
      const slots = Array.from({ length: 6 }, () => ({ now: "", old: "", t: 1 }));
      let clock = 20, was = "", W = 0, H = 0, away = 0, held = false, x0 = 0, from = 0, fresh = true;

      const letters = (a: string, b: string) => {
        const mid = pen.width / 2, room = pen.width / 2, family = getComputedStyle(el).fontFamily, face = (px: number) => `600 ${px}px ${family}`;
        g.clearRect(0, 0, pen.width, pen.height);
        g.font = face(100);
        // As tall as the sky allows, unless a phone makes it narrow first.
        const digit = Math.max(...Array.from("0123456789", (d) => g.measureText(d).width)) / 100, gap = Math.min(pen.height * 0.13, pen.width * 0.075), long = Math.max(a.length, b.length, 2), px = Math.min(pen.height * 1.13, ((room - gap) * 0.93) / (digit * long * 0.97)), step = px * digit * 0.97;
        g.font = face(px);
        g.textAlign = "center";
        g.fillStyle = "#fff";
        const cap = g.measureText("0").actualBoundingBoxAscent, base = Math.min(pen.height * 0.94, pen.height * 0.52 + cap * 0.62);
        const draw = (text: string, off: number, x0: number) => Array.from(text).forEach((_, i) => {
          const s = slots[off + i], x = x0 + (i + 0.5) * step, e = 1 - (1 - s.t) ** 3;
          if (s.t < 1 && s.old) g.fillText(s.old, x, base + e * cap * 1.25);
          g.fillText(s.now, x, base + (1 - e) * cap * 1.25);
        });
        draw(a, 0, mid - gap - step * a.length);
        draw(b, 3, mid + gap);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pen);
      };

      const run = runner(el, (dt) => {
        if (!still.matches) clock += dt;
        const r = Math.min(devicePixelRatio, 1.5), w = Math.round(el.clientWidth * r), h = Math.round(el.clientHeight * r);
        if (!w || !h) return;
        if (w !== W || h !== H) {
          W = view.width = w;
          H = view.height = h;
          pen.width = w;
          pen.height = Math.round(h * 0.83 * 0.62);
          gl.viewport(0, 0, w, h);
          fresh = true;
        }
        if (!held && away) away = still.matches || Math.abs(away) < 0.004 ? 0 : away * Math.exp(-dt * 3.2);
        const t = away ? read((fixed ?? Date.now()) + away * 36e5, zone, hour12) : now(), key = `${t.left}|${t.right}`;
        if (key !== was) {
          const set = (text: string, off: number) => Array.from(text).forEach((d, i) => {
            const s = slots[off + i];
            if (s.now === d) return;
            const quick = !was || away || still.matches;
            slots[off + i] = { now: d, old: quick ? "" : s.now, t: quick ? 1 : 0 };
          });
          set(t.left, 0);
          set(t.right, 3);
          was = key;
          fresh = true;
        }
        for (const s of slots) if (s.t < 1) {
          s.t = Math.min(1, s.t + dt / 1.1);
          fresh = true;
        }
        if (fresh) letters(t.left, t.right);
        fresh = false;
        p.use();
        p.set("size", w, h);
        p.set("wide", w / (h * 0.83));
        p.set("hour", t.hour);
        p.set("clock", clock);
        p.image("text", 0, tex);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        return !still.matches || held;
      });
      const down = (e: PointerEvent) => {
        if (e.button || (e.target as Element).closest("a,button,input")) return;
        [held, x0, from] = [true, e.clientX, away];
        run.poke();
      };
      const move = (e: PointerEvent) => {
        if (!held) return;
        away = Math.max(-24, Math.min(24, from + ((e.clientX - x0) / el.clientWidth) * 20));
        run.poke();
      };
      const up = () => {
        held = false;
        run.poke();
      };
      const slow = setInterval(() => still.matches && run.poke(), 1000);
      document.fonts?.ready.then(() => {
        fresh = true;
        run.poke();
      });
      el.addEventListener("pointerdown", down);
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
      window.addEventListener("pointercancel", up);
      return () => {
        run.stop();
        clearInterval(slow);
        el.removeEventListener("pointerdown", down);
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", up);
        window.removeEventListener("pointercancel", up);
      };
    });
    return () => {
      quit();
      stop();
    };
  }, [zone, hour12, goal, fixed]);

  return (
    <div ref={root} className={cn("relative isolate w-full cursor-ew-resize touch-pan-y select-none overflow-hidden bg-[linear-gradient(#1c4f7a,#a9c9d0_70%,#17383c_82%)] text-white", className)}>
      <canvas ref={canvas} aria-hidden className={cn("absolute inset-0 -z-10 size-full", flat && "hidden")} />
      <time role={until === undefined ? undefined : "timer"} className={flat ? "absolute inset-x-0 top-[22%] text-center text-[clamp(3rem,18cqw,12rem)] font-semibold leading-none tracking-tight tabular-nums" : "sr-only"}>{words}</time>
      {children}
    </div>
  );
}
