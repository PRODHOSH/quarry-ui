"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/* Stone, fresh cut, vein and the colour of the words. */
const LOOKS = {
  basalt: ["#2b2c2f", "#6d6f74", "#e8b04b", "#f4f3f0"],
  limestone: ["#d9d2c3", "#f4efe4", "#b0532c", "#1f1b15"],
  rose: ["#c98f7d", "#ecc4b4", "#3f7d6d", "#2a1410"],
  slate: ["#41525c", "#8fa6ae", "#ff7d4f", "#f1f6f6"],
};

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

const NOISE = `
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}`;

// The face of the stone, worked once: its height, its speckle and the vein running through it.
const FACE = `uniform vec2 uSize;uniform float uK;out vec4 o;${NOISE}
void main(){vec2 p=gl_FragCoord.xy*uK;
  // Broad saw marks, then pits, then grain.
  float saw=sin((p.y+fbm(p*.004)*90.)*.13)*.5+.5,big=fbm(p*.006)*7.,pit=smoothstep(.70,.88,n(p*.09))*2.6*smoothstep(.45,.7,n(p*.013+4.)),grain=n(p*.55)*.75+n(p*1.1)*.5;
  float vein=1.-smoothstep(.0,.035,abs(fbm(p*.0042+vec2(2.,9.))-.5));
  o=vec4(big+saw*.5+grain-pit,n(p*.35)*.5+fbm(p*.02)*.5,vein,1.);}`;

// Everything that has been cut away, taken off the face.
const CUT = `uniform sampler2D uFace,uChips,uWord;uniform vec2 uSize;uniform float uGrow;uniform vec4 uBox;out vec4 o;${NOISE}
void main(){vec2 uv=gl_FragCoord.xy/uSize;vec4 f=texture(uFace,uv);float c=texture(uChips,uv).r;
  vec2 q=(uv*uSize-uBox.xy)/uBox.zw;float w=(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.)?texture(uWord,vec2(q.x,1.-q.y)).r:0.;
  // The word is cut from left to right, in blows.
  float k=smoothstep(0.,.16,uGrow*1.4-uv.x-.22*floor(n(uv*uSize*.03)*5.)/5.);
  o=vec4(f.r-max(c,w*k),max(c,w*k),f.g,f.b);}`;

const CHIP_V = `#version 300 es
uniform vec2 uSize;uniform vec4 uHit;out vec2 q;void main(){q=vec2(float(gl_VertexID&1),float(gl_VertexID>>1))*2.-1.;vec2 p=(uHit.xy+q*uHit.z)/uSize;gl_Position=vec4(p*2.-1.,0.,1.);}`;
// One blow leaves a pit with flat sides, never a round hole.
const CHIP = `in vec2 q;uniform vec4 uHit;uniform float uSeed;out vec4 o;${NOISE}
void main(){float m=0.;for(int i=0;i<7;i++){float a=(float(i)+h(vec2(uSeed,float(i)))*.9)*.8976;m=max(m,dot(q,vec2(cos(a),sin(a)))*(1.12+.9*h(vec2(float(i),uSeed+3.))));}
  o=vec4(max(0.,uHit.w*(1.-m+.05*n(q*9.+uSeed))),0.,0.,1.);}`;

const LIGHT = `uniform sampler2D uCut;uniform vec2 uSize,uTexel;uniform vec3 uLamp,uC[3];uniform float uK;out vec4 o;
float H(vec2 p){return textureLod(uCut,p/uSize,0.).r;}
void main(){vec2 p=gl_FragCoord.xy*uK;vec4 t=texture(uCut,p/uSize);float z=t.r,e=max(1.,uK);
  vec3 nn=normalize(vec3(H(p-vec2(e,0.))-H(p+vec2(e,0.)),H(p-vec2(0.,e))-H(p+vec2(0.,e)),e*1.7));
  vec3 L=vec3(uLamp.xy-p,uLamp.z);float far=length(L);L/=far;
  // Walk towards the lamp and see what stands in the way.
  vec2 dir=normalize(L.xy+1e-4);float climb=L.z/max(.02,length(L.xy)),block=0.,j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));
  for(int i=0;i<22;i++){float s=(float(i)+j+.4);s=s*1.6+s*s*.16;block=max(block,(H(p+dir*s)-z-s*climb)/(1.5+s*.07));}
  float lit=max(0.,dot(nn,L))*(1.-smoothstep(0.,1.,block)),hollow=exp(-max(0.,textureLod(uCut,p/uSize,5.).r-z)*.055)*exp(-max(0.,textureLod(uCut,p/uSize,3.).r-z)*.05);
  float fresh=smoothstep(.6,5.,t.g),deep=smoothstep(20.,30.,t.g)*smoothstep(.15,.9,t.a);
  vec3 base=mix(uC[0],uC[1],fresh*.62+(t.b-.5)*.30);base=mix(base,uC[2],max(deep,t.a*.035*(1.-fresh)));
  float fall=1./(1.+pow(far/(uSize.x*.42+260.),2.));
  vec3 R=reflect(-L,nn);float shine=pow(max(0.,R.z),24.)*lit*(.10+1.1*deep);
  vec3 c=base*(hollow*(.20+.14*nn.y)+lit*fall*2.5)+shine*mix(vec3(1.),uC[2],deep);
  c=c/(1.+c*.28);o=vec4(pow(max(c,0.),vec3(.4545)),1.);}`;

const linear = (hex: string) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);

/** How far each pixel inside the shape is from its edge, in pixels. `ink` is 0 to 255, one byte a pixel. */
function depthOf(ink: Uint8ClampedArray, w: number, h: number) {
  const far = 1e9, d = new Float32Array(w * h), n = Math.max(w, h), f = new Float32Array(n), v = new Int32Array(n), z = new Float32Array(n + 1);
  for (let i = 0; i < d.length; i++) d[i] = ink[i] > 127 ? far : 0;
  const line = (start: number, step: number, len: number) => {
    for (let i = 0; i < len; i++) f[i] = d[start + i * step];
    let k = 0;
    v[0] = 0;
    z[0] = -far;
    z[1] = far;
    for (let q = 1; q < len; q++) {
      let s = 0;
      do s = (f[q] + q * q - f[v[k]] - v[k] * v[k]) / (2 * q - 2 * v[k]);
      while (s <= z[k] && --k > -1);
      v[++k] = q;
      z[k] = s;
      z[k + 1] = far;
    }
    for (let q = 0, j = 0; q < len; q++) {
      while (z[j + 1] < q) j++;
      d[start + q * step] = (q - v[j]) ** 2 + f[v[j]];
    }
  };
  for (let x = 0; x < w; x++) line(x, w, h);
  for (let y = 0; y < h; y++) line(y * w, 1, w);
  // The soft edge of the drawn letters gives the part of a pixel that is left, so slopes come out smooth.
  for (let i = 0; i < d.length; i++) d[i] = Math.max(0, Math.sqrt(Math.min(d[i], 1e6)) - 1 + ink[i] / 255);
  return d;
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

type Bit = { x: number; y: number; vx: number; vy: number; a: number; va: number; r: number; tone: number; life: number; sides: number };

function quarry(host: HTMLElement, canvas: HTMLCanvasElement, bitsOn: HTMLCanvasElement, look: () => string[], word: string) {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false });
  const pen = bitsOn.getContext("2d");
  if (!gl || !pen || !gl.getExtension("EXT_color_buffer_float")) return () => {};
  gl.getExtension("OES_texture_float_linear");
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  const face = program(gl, FACE), cut = program(gl, CUT), chip = program(gl, CHIP, CHIP_V), light = program(gl, LIGHT);
  const sheet = (deep = false) => {
    const tex = gl.createTexture(), fbo = gl.createFramebuffer();
    return {
      tex,
      into: () => gl.bindFramebuffer(gl.FRAMEBUFFER, fbo),
      size(w: number, h: number) {
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, deep ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
        for (const s of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, s, gl.CLAMP_TO_EDGE);
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
        gl.clearColor(0, 0, 0, 1);
        gl.clear(gl.COLOR_BUFFER_BIT);
      },
    };
  };
  const skin = sheet(), chips = sheet(), all = sheet(true), words = gl.createTexture();
  let W = 0, H = 0, tw = 0, th = 0, box = [0, 0, 1, 1], grow = still.matches ? 1 : 0, dirty = true, time = 0, seed = 1, down = false, gone = false;
  let bits: Bit[] = [], dug = new Map<string, number>(), from = [0, 0];
  const aim = { x: 0, y: 0, on: 0 }, lamp = { x: 0, y: 0 };

  // The word is drawn as letters, then turned into a V shaped groove: deepest in the middle of every stroke.
  const engrave = () => {
    const c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true })!, css = getComputedStyle(host);
    const room = [W * 0.9, H * (W < 640 ? 0.42 : 0.6)];
    const font = (px: number) => `${css.fontWeight === "400" ? 800 : css.fontWeight} ${px}px ${css.fontFamily}`;
    g.font = font(100);
    const m = g.measureText(word), tall = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
    const px = Math.min((room[0] / m.width) * 100, (room[1] / tall) * 100), pad = 8;
    const w = (c.width = Math.ceil((m.width * px) / 100) + pad * 2), h = (c.height = Math.ceil((tall * px) / 100) + pad * 2);
    g.font = font(px);
    g.fillText(word, pad, pad + (m.actualBoundingBoxAscent * px) / 100);
    const raw = g.getImageData(0, 0, w, h).data, ink = new Uint8ClampedArray(w * h);
    for (let i = 0; i < ink.length; i++) ink[i] = raw[i * 4 + 3];
    const deep = depthOf(ink, w, h);
    for (let i = 0; i < deep.length; i++) deep[i] = Math.min(deep[i] * 0.95, 46);
    gl.bindTexture(gl.TEXTURE_2D, words);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, w, h, 0, gl.RED, gl.FLOAT, deep);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    for (const s of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, s, gl.CLAMP_TO_EDGE);
    box = [(W - w) / 2, H - h - (W < 640 ? H * 0.14 : H * 0.12), w, h];
    dirty = true;
  };
  const fit = () => {
    const w = host.clientWidth, h = host.clientHeight, dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    if (w === W && h === H) return;
    [W, H] = [w, h];
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    bitsOn.width = Math.round(W * dpr);
    bitsOn.height = Math.round(H * dpr);
    [tw, th] = [W, H];
    for (const s of [skin, chips, all]) s.size(tw, th);
    dug = new Map();
    skin.into();
    gl.viewport(0, 0, tw, th);
    face.use();
    face.set("uSize", W, H);
    face.set("uK", 1);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    Object.assign(lamp, { x: W * 0.12, y: H * 0.95 });
    engrave();
  };
  const strike = (x: number, y: number, force: number) => {
    const key = `${Math.round(x / 22)},${Math.round(y / 22)}`, was = dug.get(key) ?? 0, deep = Math.min(44, was * 0.86 + 7 + force * 7), r = 17 + force * 15 + deep * 0.35;
    dug.set(key, deep);
    chips.into();
    gl.viewport(0, 0, tw, th);
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.MAX);
    chip.use();
    chip.set("uSize", W, H);
    chip.set("uHit", x, H - y, r, deep);
    chip.set("uSeed", (seed = (seed * 16.7 + 3.1) % 97));
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.disable(gl.BLEND);
    dirty = true;
    if (still.matches) return;
    for (let i = 0; i < 9 + force * 9; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.6, v = 90 + Math.random() * 330 * (0.5 + force);
      bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, a: Math.random() * 6, va: (Math.random() - 0.5) * 16, r: 1.4 + Math.random() ** 2 * 8, tone: Math.random(), life: 1, sides: 3 + Math.floor(Math.random() * 3) });
    }
  };

  const run = runner(host, (dt) => {
    if (gone || gl.isContextLost()) return;
    fit();
    time += dt;
    if (grow < 1) {
      grow = Math.min(1, grow + dt / 1.7);
      dirty = true;
      // Dust and splinters fly where the word is being cut.
      if (Math.random() < 0.75) {
        const x = box[0] + box[2] * Math.min(1, grow * 1.25 - 0.1 + Math.random() * 0.1), y = H - box[1] - box[3] * Math.random();
        if (x > box[0]) for (let i = 0; i < 3; i++) bits.push({ x, y, vx: (Math.random() - 0.3) * 260, vy: -Math.random() * 260, a: 0, va: (Math.random() - 0.5) * 16, r: 1 + Math.random() ** 2 * 7, tone: Math.random(), life: 1, sides: 3 + Math.floor(Math.random() * 3) });
      }
    }
    // The lamp wanders until there is a pointer to follow.
    const tx = aim.on ? aim.x : W * (0.5 + 0.42 * Math.sin(time * 0.35 - 1.2)), ty = aim.on ? aim.y : H * (0.94 + 0.05 * Math.cos(time * 0.5));
    lamp.x += (tx - lamp.x) * (still.matches ? 1 : 1 - Math.exp(-dt * 6));
    lamp.y += (ty - lamp.y) * (still.matches ? 1 : 1 - Math.exp(-dt * 6));
    if (dirty) {
      all.into();
      gl.viewport(0, 0, tw, th);
      cut.use();
      cut.image("uFace", 0, skin.tex);
      cut.image("uChips", 1, chips.tex);
      cut.image("uWord", 2, words);
      cut.set("uSize", W, H);
      cut.set("uGrow", grow);
      cut.set("uBox", box[0], box[1], box[2], box[3]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindTexture(gl.TEXTURE_2D, all.tex);
      gl.generateMipmap(gl.TEXTURE_2D);
      dirty = false;
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    light.use();
    light.image("uCut", 0, all.tex);
    light.set("uSize", W, H);
    light.set("uK", W / canvas.width);
    light.set("uLamp", lamp.x, lamp.y, 150);
    const [stone, fresh, vein] = look();
    [stone, fresh, vein].forEach((c, i) => light.set(`uC[${i}]`, ...linear(c)));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    canvas.style.opacity = "1";

    const s = bitsOn.width / W, tone = [linear(stone), linear(fresh)];
    pen.setTransform(s, 0, 0, s, 0, 0);
    pen.clearRect(0, 0, W, H);
    bits = bits.filter((b) => {
      b.vy += 1150 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.a += b.va * dt;
      b.life -= dt * 0.55;
      if (b.y > H + 12 || b.life <= 0) return false;
      // Each splinter catches the light as it turns.
      const k = 0.55 + 0.75 * Math.abs(Math.sin(b.a * 1.3)), rgb = tone[0].map((v, i) => Math.round(255 * Math.min(1, (v + (tone[1][i] - v) * b.tone) * k) ** 0.4545));
      pen.globalAlpha = Math.min(1, b.life * 3);
      pen.fillStyle = `rgb(${rgb})`;
      pen.beginPath();
      for (let i = 0; i < b.sides; i++) pen.lineTo(b.x + Math.cos(b.a + (i * 6.283) / b.sides) * b.r, b.y + Math.sin(b.a + (i * 6.283) / b.sides + i) * b.r * 0.8);
      pen.fill();
      return true;
    });
    return !still.matches || bits.length > 0;
  });

  const spot = (e: PointerEvent) => {
    const b = host.getBoundingClientRect(), k = host.clientWidth / b.width;
    return [(e.clientX - b.left) * k, (e.clientY - b.top) * k];
  };
  const move = (e: PointerEvent) => {
    const [x, y] = spot(e);
    Object.assign(aim, { x, y: H - y, on: 1 });
    if (down && Math.hypot(x - from[0], y - from[1]) > 15) {
      from = [x, y];
      strike(x, y, 0.25);
    }
    run.poke();
  };
  const press = (e: PointerEvent) => {
    if (e.button || (e.target as Element).closest("a,button")) return;
    down = e.pointerType !== "touch";
    from = spot(e);
    Object.assign(aim, { x: from[0], y: H - from[1], on: 1 });
    strike(from[0], from[1], 0.6 + Math.random() * 0.4);
    run.poke();
  };
  const lift = () => void (down = false);
  const leave = () => void (aim.on = 0);
  host.addEventListener("pointermove", move);
  host.addEventListener("pointerdown", press);
  host.addEventListener("pointerleave", leave);
  window.addEventListener("pointerup", lift);
  canvas.addEventListener("redraw", run.poke);
  // The word is cut again once the real font is here.
  document.fonts.ready.then(() => {
    if (gone || !W) return;
    engrave();
    run.poke();
  });
  return () => {
    gone = true;
    run.stop();
    host.removeEventListener("pointermove", move);
    host.removeEventListener("pointerdown", press);
    host.removeEventListener("pointerleave", leave);
    window.removeEventListener("pointerup", lift);
    canvas.removeEventListener("redraw", run.poke);
  };
}

const CHISEL = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="34" height="34" viewBox="0 0 34 34"><g stroke="#111" stroke-width="1.2" stroke-linejoin="round"><path d="M3 31 8 20l6 6z" fill="#dfe3e6"/><path d="m8 20 9-9 6 6-9 9z" fill="#b7bdc2"/><path d="m17 11 7-8 7 7-8 7z" fill="#d9883b"/></g></svg>')}") 3 31, crosshair`;

/**
 * A 404 page cut into a slab of stone. A lamp follows the pointer, so every groove throws a real shadow, and each
 * click knocks a chip out of the face. Dig deep enough and you reach the vein.
 */
export function NotFoundStone({
  code = "404",
  title = "You have dug too far",
  message = "There is nothing at this address but rock. Chip away at it if you like, or head back up.",
  homeHref = "/",
  homeLabel = "Back to the surface",
  children,
  look = "basalt",
  colors,
  className,
}: {
  /** What is carved. A few letters work best. */
  code?: string;
  title?: string;
  message?: string;
  homeHref?: string;
  homeLabel?: string;
  /** More links, shown next to the button. */
  children?: ReactNode;
  look?: keyof typeof LOOKS;
  /** Stone, fresh cut, vein and words. Use it to match your brand. */
  colors?: string[];
  className?: string;
}) {
  const host = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const bits = useRef<HTMLCanvasElement>(null);
  const ink = colors?.length === 4 ? colors : LOOKS[look] ?? LOOKS.basalt;
  const live = useRef(ink);

  useEffect(() => {
    live.current = ink;
    canvas.current?.dispatchEvent(new Event("redraw"));
  });
  useEffect(() => {
    const el = host.current, c = canvas.current, b = bits.current;
    if (el && c && b) return keep(c, () => quarry(el, c, b, () => live.current, code));
  }, [code]);

  return (
    <section
      ref={host}
      className={cn("@container relative isolate flex min-h-[min(46rem,100svh)] w-full select-none flex-col justify-end overflow-hidden bg-(--stone) font-extrabold text-(--ink)", className)}
      style={{ "--stone": ink[0], "--ink": ink[3], cursor: CHISEL } as React.CSSProperties}
    >
      {/* Shown until the stone is ready, and in browsers that cannot draw it. */}
      <p aria-hidden className="absolute inset-x-0 top-[14%] -z-20 text-center text-[36cqw] leading-none opacity-25">{code}</p>
      <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 -z-10 size-full opacity-0 transition-opacity duration-300" />
      <canvas ref={bits} aria-hidden className="pointer-events-none absolute inset-0 size-full" />
      <div className="relative flex flex-col gap-6 p-6 @3xl:flex-row @3xl:items-end @3xl:justify-between @3xl:p-12">
        <div className="max-w-md font-normal">
          <h1 className="text-balance text-3xl font-semibold tracking-tight @3xl:text-4xl"><span className="sr-only">{code}. </span>{title}</h1>
          <p className="mt-3 text-pretty leading-relaxed opacity-85">{message}</p>
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 font-normal">
          {children}
          <a href={homeHref} className="inline-flex h-12 items-center rounded-full bg-(--ink) px-6 font-medium text-(--stone) outline-none transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--ink) active:scale-[.97]">{homeLabel}</a>
        </div>
      </div>
    </section>
  );
}
