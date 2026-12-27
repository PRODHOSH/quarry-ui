"use client";

import { useEffect, useRef, useState } from "react";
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

/* Case, flap, letter, accent letter. */
const LOOKS = {
  night: ["#101113", "#1d1e21", "#f4efe3", "#ffb52e"],
  harbour: ["#0c2340", "#16365c", "#f6f1e4", "#ff7a59"],
  signal: ["#1a1a18", "#f2bd1d", "#1a1a18", "#c3271b"],
  chalk: ["#cfc8ba", "#f5f1e8", "#23211e", "#d6402b"],
};

// Every cell is drawn from three pieces: the half behind, the half in front, and the flap on its way down.
const FLAP_V = `#version 300 es
layout(location=0) in vec4 aCell;layout(location=1) in vec4 aText;uniform vec2 uSize;out vec2 vAt;out vec2 vIn;flat out vec3 vWhat;out float vLight;flat out float vFall;
void main(){int k=gl_VertexID/6,c=gl_VertexID%6;vec2 q=vec2(c==1||c==2||c==4?1.:0.,c==2||c==4||c==5?1.:0.);float t=aText.z,ang=t*3.14159265;vec2 half_=aCell.zw;
  float glyph=k==0?aText.y:aText.x,up=k==0?1.:0.;vec2 p=vec2(q.x*2.-1.,k==0?q.y:q.y-1.);float light=1.,z=0.;
  if(k==2){float back=step(.5,t);glyph=mix(aText.x,aText.y,back);float r=q.y,y=r*cos(ang);z=r*sin(ang);p=vec2((q.x*2.-1.)*(1.+z*.16),y*(1.+z*.10)-z*.02);up=1.-back;q.y=mix(q.y,1.-q.y,back);light=mix(1.-.62*sin(ang),1.+.30*sin(ang),back);if(t<=0.||t>=1.)p=vec2(9.);}
  vIn=vec2(q.x*2.-1.,up>.5?q.y:q.y-1.);vAt=q;vWhat=vec3(glyph,aText.w,float(k));vLight=light;vFall=t;
  gl_Position=vec4((aCell.xy+p*half_)/uSize*2.-1.,0.,1.);}`;
const FLAP = `in vec2 vAt;in vec2 vIn;flat in vec3 vWhat;in float vLight;flat in float vFall;uniform sampler2D uFont;uniform vec3 uInk[4];uniform vec2 uGrid;uniform float uPx;out vec4 o;
void main(){vec2 e=vec2(1.-abs(vIn.x),1.-abs(vIn.y));float r=.14;vec2 c=max(vec2(r)-vec2(e.x,e.y*1.42),0.);if(length(c)>r)discard;
  float g=vWhat.x;vec2 cell=vec2(mod(g,uGrid.x),floor(g/uGrid.x)),u=(cell+vec2(vIn.x,-vIn.y)*.5+.5)/uGrid;float ink=texture(uFont,u).a;
  vec3 k=uInk[1];k*=1.+.10*vIn.y+.05*smoothstep(.0,.9,abs(vIn.y));k=mix(k,vWhat.y>.5?uInk[3]:uInk[2],ink);
  // The crack across the middle, the pins at its ends, and a thin bright lip.
  float y=abs(vIn.y);k*=mix(.16,1.,smoothstep(uPx*.6,uPx*1.7,y));k+=.05*smoothstep(uPx*1.2,uPx*2.,y)*smoothstep(uPx*4.,uPx*2.4,y)*step(vIn.y,0.);
  k*=mix(1.,.45,step(.93,abs(vIn.x))*step(y,.085));
  if(vWhat.z>.5&&vWhat.z<1.5)k*=1.-.55*smoothstep(0.,.5,vFall)*(1.-smoothstep(.5,1.,vFall))*smoothstep(-1.,-.0,vIn.y);
  if(vWhat.z<.5)k*=mix(1.,.62,step(.001,vFall)*(1.-smoothstep(0.,.6,vFall)));
  k*=vLight;o=vec4(sqrt(k),1.);}`;

const DRUM = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,:;-+/&'!?#%()•→";
const GRID = [8, 7], CELL = [104, 148];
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

/** Splits a line into letters. Words between stars are drawn in the accent colour. */
function letters(line = "", cols: number) {
  const out: [number, number][] = [];
  let bright = 0;
  for (const c of line.toUpperCase()) {
    if (c === "*") bright = 1 - bright;
    else out.push([Math.max(0, DRUM.indexOf(c)), bright]);
  }
  while (out.length < cols) out.push([0, 0]);
  return out.slice(0, cols);
}

function board(host: HTMLElement, canvas: HTMLCanvasElement, rows: number, cols: number, now: () => { colors: string[]; lines: string[]; speed: number }) {
  const gl = canvas.getContext("webgl2", { antialias: true, alpha: false });
  if (!gl) return () => {};
  const still = window.matchMedia("(prefers-reduced-motion: reduce)"), draw = program(gl, FLAP, FLAP_V), vao = gl.createVertexArray(), spots = gl.createBuffer(), text = gl.createBuffer(), font = gl.createTexture();
  const n = rows * cols, data = new Float32Array(n * 4), want = new Uint8Array(n), wantInk = new Uint8Array(n), wait = new Float32Array(n), pace = new Float32Array(n).map(() => 0.86 + Math.random() * 0.28), extra = new Uint8Array(n);
  let W = 0, H = 0, gone = false, shown = "", px = 0.02;
  const print = () => {
    const c = document.createElement("canvas"), g = c.getContext("2d")!, css = getComputedStyle(host);
    c.width = GRID[0] * CELL[0];
    c.height = GRID[1] * CELL[1];
    g.fillStyle = "#fff";
    g.textAlign = "center";
    g.textBaseline = "alphabetic";
    let size = 118;
    g.font = `${css.fontWeight} ${size}px ${css.fontFamily}`;
    const wide = Math.max(g.measureText("W").width, g.measureText("M").width), m = g.measureText("H"), tall = m.actualBoundingBoxAscent;
    size *= Math.min((CELL[0] * 0.86) / wide, (CELL[1] * 0.66) / tall);
    g.font = `${css.fontWeight} ${size}px ${css.fontFamily}`;
    const up = g.measureText("H").actualBoundingBoxAscent;
    Array.from(DRUM).forEach((ch, i) => g.fillText(ch, ((i % GRID[0]) + 0.5) * CELL[0], (Math.floor(i / GRID[0]) + 0.5) * CELL[1] + up / 2));
    gl.bindTexture(gl.TEXTURE_2D, font);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    for (const t of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, t, gl.CLAMP_TO_EDGE);
  };
  gl.bindVertexArray(vao);
  for (const [i, b] of [spots, text].entries()) {
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    if (i) gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(i, 1);
  }
  gl.bindVertexArray(null);
  print();

  const run = runner(host, (dt) => {
    if (gone || gl.isContextLost()) return;
    const w = canvas.clientWidth, h = canvas.clientHeight, dpr = Math.min(window.devicePixelRatio || 1, 2), { colors, lines, speed } = now();
    if (w !== W || h !== H) {
      [W, H] = [w, h];
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      const cw = W / cols, ch = H / rows, at = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) at.set([((i % cols) + 0.5) * cw, H - (Math.floor(i / cols) + 0.5) * ch, cw * 0.465, ch * 0.455], i * 4);
      px = 2 / (ch * 0.91 * dpr);
      gl.bindBuffer(gl.ARRAY_BUFFER, spots);
      gl.bufferData(gl.ARRAY_BUFFER, at, gl.STATIC_DRAW);
    }
    const key = lines.join("\n");
    if (key !== shown) {
      shown = key;
      const top = Math.max(0, Math.floor((rows - lines.length) / 2));
      for (let r = 0; r < rows; r++)
        letters(lines[r - top], cols).forEach(([c, a], i) => {
          const j = r * cols + i;
          want[j] = c;
          wantInk[j] = a;
          wait[j] = i * 0.022 + r * 0.05 + Math.random() * 0.08;
        });
    }
    let busy = false;
    for (let i = 0; i < n; i++) {
      const j = i * 4;
      if (still.matches) {
        data.set([want[i], want[i], 0, wantInk[i]], j);
        continue;
      }
      if (data[j + 2] <= 0 && data[j] === want[i] && !extra[i]) {
        data[j + 3] = wantInk[i];
        continue;
      }
      busy = true;
      if ((wait[i] -= dt) > 0) continue;
      if (data[j + 2] <= 0) {
        // One letter further round the drum.
        data[j + 1] = (data[j] + 1) % DRUM.length;
        extra[i] = 0;
        data[j + 3] = data[j + 1] === want[i] ? wantInk[i] : data[j + 3];
      }
      // Slow to let go, quick to land.
      data[j + 2] += dt * speed * pace[i] * (0.55 + data[j + 2] * 1.3);
      if (data[j + 2] >= 1) {
        data[j] = data[j + 1];
        data[j + 2] = 0;
      }
    }
    gl.clearColor(...(linear(colors[0]).map(Math.sqrt) as [number, number, number]), 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    draw.use();
    draw.image("uFont", 0, font);
    draw.set("uSize", W, H);
    draw.set("uGrid", GRID[0], GRID[1]);
    draw.set("uPx", px);
    colors.forEach((c, i) => draw.set(`uInk[${i}]`, ...linear(c)));
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, text);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, data);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 18, n);
    gl.bindVertexArray(null);
    canvas.style.opacity = "1";
    return busy;
  });
  // Brush the flaps and they riffle all the way round before they settle again.
  let last = -1;
  const brush = (e: PointerEvent) => {
    const b = canvas.getBoundingClientRect(), x = Math.floor(((e.clientX - b.left) / b.width) * cols), y = Math.floor(((e.clientY - b.top) / b.height) * rows), i = y * cols + x;
    if (still.matches || x < 0 || y < 0 || x >= cols || y >= rows || i === last) return;
    last = i;
    extra[i] = 1;
    wait[i] = 0;
    run.poke();
  };
  canvas.addEventListener("pointermove", brush);
  canvas.addEventListener("redraw", run.poke);
  document.fonts.ready.then(() => {
    if (gone) return;
    print();
    run.poke();
  });
  return () => {
    gone = true;
    run.stop();
    canvas.removeEventListener("pointermove", brush);
    canvas.removeEventListener("redraw", run.poke);
  };
}

/**
 * A departure board. Every letter clatters round its drum, one flap at a time, until it finds its place. Put words
 * between *stars* to light them up, and run the cursor along a row to riffle it.
 */
export function FlapBoard({
  pages,
  cols = 24,
  rows,
  hold = 5,
  speed = 17,
  look = "night",
  colors,
  className,
}: {
  /** Each page is a list of lines. More than one page and the board keeps turning. */
  pages: string[][];
  cols?: number;
  /** Rows on the board. Set by the longest page if you leave it out. */
  rows?: number;
  /** Seconds each page stays up. */
  hold?: number;
  /** Flaps a second. */
  speed?: number;
  look?: keyof typeof LOOKS;
  /** Case, flap, letter and accent letter. */
  colors?: string[];
  /** Set the font here too. A narrow, heavy one works best. */
  className?: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [page, turn] = useState(0);
  const ink = colors?.length === 4 ? colors : LOOKS[look] ?? LOOKS.night;
  const tall = rows ?? Math.max(...pages.map((p) => p.length)), lines = pages[page % pages.length];
  const live = useRef({ colors: ink, lines, speed });

  useEffect(() => {
    live.current = { colors: ink, lines, speed };
    canvas.current?.dispatchEvent(new Event("redraw"));
  });
  useEffect(() => {
    if (pages.length < 2) return;
    const id = setInterval(() => !document.hidden && turn((p) => (p + 1) % pages.length), (hold + 60 / speed) * 1000);
    return () => clearInterval(id);
  }, [pages.length, hold, speed]);
  useEffect(() => {
    const el = host.current, c = canvas.current;
    if (el && c) return keep(c, () => board(el, c, tall, cols, () => live.current));
  }, [tall, cols]);

  return (
    <div ref={host} className={cn("relative w-full rounded-[clamp(6px,1.4cqw,16px)] p-[1.6%] shadow-[inset_0_1px_0_rgb(255_255_255/14%),inset_0_-10px_24px_rgb(0_0_0/28%),0_30px_60px_-24px_rgb(0_0_0/55%)]", className)} style={{ background: ink[0], color: ink[2] }}>
      <div className="relative [container-type:inline-size]" style={{ aspectRatio: `${cols * 0.7} / ${tall}` }}>
        {/* Plain letters on plain flaps. The canvas covers them as soon as it has something to show. */}
        <div aria-hidden className="absolute inset-0 grid select-none text-center" style={{ gridTemplateRows: `repeat(${tall}, 1fr)`, fontSize: `${70 / cols}cqw` }}>
          {Array.from({ length: tall }, (_, r) => (
            <div key={r} className="grid items-center" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
              {letters(lines[r - Math.max(0, Math.floor((tall - lines.length) / 2))], cols).map(([c, bright], i) => (
                <span key={i} className="mx-[4%] grid h-[91%] place-items-center rounded-[8%] leading-none" style={{ background: ink[1], color: ink[bright ? 3 : 2] }}>{DRUM[c]}</span>
              ))}
            </div>
          ))}
        </div>
        <canvas ref={canvas} aria-hidden className="absolute inset-0 size-full opacity-0 transition-opacity duration-300" />
      </div>
      <div className="sr-only">
        {pages.map((p, i) => (
          <p key={i}>{p.join(". ").replaceAll("*", "")}</p>
        ))}
      </div>
    </div>
  );
}
