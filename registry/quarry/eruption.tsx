"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Night sky, haze, ash, lava, white heat. */
const LOOKS = {
  night: ["#070b16", "#24304a", "#8a8790", "#ff4a12", "#ffe2a0"],
  dusk: ["#1c2444", "#b0605a", "#a08a8c", "#ff5a1c", "#fff0c0"],
  crimson: ["#0d0406", "#4a1216", "#7d6a6c", "#ff2f12", "#ffc98a"],
  blue: ["#030a18", "#123a63", "#8094a8", "#2f8dff", "#e4f6ff"],
};

type Options = { colors: string[]; speed: number; power: number; smoke: number };

/** A small block of tiling noise, soft in the middle and lumpy at the edges, like cloud. */
function puff(gl: WebGL2RenderingContext) {
  const N = 48, data = new Uint8Array(N * N * N);
  const hash = (x: number, y: number, z: number, s: number) => { const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + s * 19.3) * 43758.5453; return v - Math.floor(v); };
  const grids = [4, 8, 16].map((g) => {
    const pts = new Float32Array(g * g * g * 3);
    for (let i = 0; i < g * g * g; i++) for (let k = 0; k < 3; k++) pts[i * 3 + k] = hash(i % g, Math.floor(i / g) % g, Math.floor(i / g / g), g + k);
    return { g, pts };
  });
  /** Distance to the nearest scattered point, turned upside down: round lumps. */
  const lumps = ({ g, pts }: { g: number; pts: Float32Array }, x: number, y: number, z: number) => {
    const cx = Math.floor(x * g), cy = Math.floor(y * g), cz = Math.floor(z * g);
    let best = 9;
    for (let k = -1; k < 2; k++) for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
      const at = ((((cz + k + g) % g) * g + ((cy + j + g) % g)) * g + ((cx + i + g) % g)) * 3;
      const dx = cx + i + pts[at] - x * g, dy = cy + j + pts[at + 1] - y * g, dz = cz + k + pts[at + 2] - z * g;
      best = Math.min(best, dx * dx + dy * dy + dz * dz);
    }
    return 1 - Math.min(1, Math.sqrt(best));
  };
  for (let z = 0, i = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, i++) {
    const u = (x + 0.5) / N, v = (y + 0.5) / N, w = (z + 0.5) / N;
    data[i] = 255 * (0.58 * lumps(grids[0], u, v, w) + 0.28 * lumps(grids[1], u, v, w) + 0.14 * lumps(grids[2], u, v, w));
  }
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_3D, t);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage3D(gl.TEXTURE_3D, 0, gl.R8, N, N, N, 0, gl.RED, gl.UNSIGNED_BYTE, data);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
}
const SPARKS = 3600;
const GROUND = `
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float h1(float n){return fract(sin(n*91.345)*47453.5);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
const float RIM=1.16,WIDE=3.4;
float cone(float r){return 1.62*exp(-r*1.28)-.30*r*.32;}`;
/** The mountain, drawn once: height, lava, and how old the lava is. */
const MAP = `${GROUND}
uniform vec2 uR; out vec4 o;
float ridged(vec2 p){float v=0.,a=.5;for(int i=0;i<6;i++){float r=1.-abs(n(p)*2.-1.);v+=r*r*a;p=mat2(1.6,1.2,-1.2,1.6)*p+3.7;a*=.5;}return v;}
void main(){
  vec2 p=(gl_FragCoord.xy/uR*2.-1.)*WIDE; float r=length(p),a=atan(p.x,-p.y);
  // Gullies run downhill and widen as they go.
  vec2 g=vec2(a*3.6+.5*n(p*1.4),log(r+.12)*1.5);
  float cut=ridged(g*vec2(1.6,.9)),fine=ridged(p*3.1);
  float y=cone(r)+(cut-.45)*.20*smoothstep(.10,.9,r)+(fine-.45)*.10*smoothstep(.05,.7,r);
  y=min(y,RIM+.035*n(vec2(a*3.,2.))-.02);
  y-=.17*smoothstep(.155,.06,r);
  y-=smoothstep(2.3,3.4,r)*.35;
  float lava=0.;
  for(int i=0;i<6;i++){
    float f=float(i),len=.55+1.25*h1(f+3.),at=(f-2.5)*.44+.25*(h1(f+9.)-.5);
    float path=at+.30*(n(vec2(r*3.4+f*7.,f))-.5)+.10*(n(vec2(r*11.+f*3.,f+4.))-.5);
    float d=abs(a-path)*max(r,.10),w=mix(.034,.010,smoothstep(.1,len,r))*(.7+.7*n(vec2(r*9.,f)));
    float run=smoothstep(w*1.6,w*.25,d)*smoothstep(len,len*.62,r)*smoothstep(.09,.13,r);
    lava=max(lava,run); y-=run*.012;
  }
  lava=max(lava,smoothstep(.125,.08,r));
  o=vec4(y,lava,r,1.);
}`;
const VIEW = `${GROUND}
uniform sampler2D uS; uniform sampler3D uV; uniform vec2 uR; uniform float uT,uP,uK,uWind,uFire; uniform vec3 uC[5]; out vec4 o;
vec4 map(vec2 q){return texture(uS,q/WIDE*.5+.5);}
float smoke(vec3 p,bool fine){
  float up=p.y-RIM+.05;if(up<0.)return 0.;
  float b=(.26+uWind*.5)*pow(up,1.55);vec2 c=vec2(p.x-b,p.z);
  float wd=.085+.46*pow(up,.92),l=length(c)/wd;if(l>1.5)return 0.;
  // It boils upward and rolls outward at the edge.
  vec3 q=vec3(c.x,p.y-uT*.16,c.y)*.62;q.y+=l*.10;
  float v=texture(uV,q).r;
  if(fine)v=v*.58+.28*texture(uV,q*2.7+vec3(0.,-uT*.02,.3)).r+.14*texture(uV,q*6.3+.6).r;
  return smoothstep(.0,.42,(1.-l)*.95+(v-.47)*2.5)*uK*exp(-up*.16);
}
vec3 fire(float k){return mix(uC[3]*k,uC[4]*k,smoothstep(.55,1.7,k));}
void main(){
  vec2 p=(gl_FragCoord.xy-.5*uR)/uR.y;float asp=uR.x/uR.y;
  p.x-=asp>1.?asp*.17:.0; float zoom=asp>1.?1.:1.5; p*=zoom; if(asp<1.)p.y-=.12;
  vec3 ro=vec3(0.,.52,-4.4),rd=normalize(vec3(p.x,p.y+.115,1.52));
  vec3 vent=vec3(0.,RIM+.10,0.);
  float y=max(0.,rd.y);
  vec3 c=mix(uC[1],uC[0],smoothstep(-.02,.42,y));
  vec2 sg=gl_FragCoord.xy/(uR.y/210.),si=floor(sg);float sr=h(si);
  c+=step(.972,sr)*smoothstep(.24,.0,length(fract(sg)-.5+.3*(vec2(h(si+3.),h(si+5.))-.5)))*pow(h(si+9.),3.)*(.8+.2*sin(uT*.7+sr*90.))*smoothstep(.04,.35,y)*1.3;
  // Light in the air around the fire.
  float dv=length(cross(vent-ro,rd));
  c+=uC[3]*uFire*(.16*exp(-dv*2.1)+.30*exp(-dv*7.));
  // The ground.
  float t=1.2,graze=9.,gz=9.;bool hit=false;
  for(int i=0;i<110;i++){vec3 q=ro+rd*t;if(abs(q.z)>WIDE&&q.z>0.)break;float d=q.y-map(q.xz).x;if(d<.0012*t){hit=true;break;}if(d/t<graze){graze=d/t;gz=t;}t+=max(.004*t,d*.42);if(t>8.5)break;}
  float end=hit?t:9.;
  if(hit){
    vec3 q=ro+rd*t;vec4 m=map(q.xz);float e=.010;
    vec3 N=normalize(vec3(map(q.xz-vec2(e,0)).x-map(q.xz+vec2(e,0)).x,2.*e,map(q.xz-vec2(0,e)).x-map(q.xz+vec2(0,e)).x));
    vec3 L=vent+vec3(0.,.28,-.10)-q;float l=length(L);L/=l;
    float grain=.7+.6*n(q.xz*42.);
    vec3 rock=uC[2]*.10*grain;
    vec3 moon=normalize(vec3(-.75,.55,-.45));
    vec3 g=rock*(uC[1]*1.1*(.5+.5*N.y)+mix(uC[1],vec3(.8),.4)*max(0.,dot(N,moon))*.95);
    g+=rock*uC[3]*uFire*max(0.,dot(N,L)*.85+.15)*2.6/(.12+l*l);
    // Lava: a dark crust that cracks open as it moves.
    float a=atan(q.x,-q.z),flow=n(vec2(a*34.,m.z*26.-uT*.55))*.6+n(vec2(a*80.,m.z*60.-uT*.9))*.4;
    float near=exp(-m.z*1.15),k=m.y*(.45+1.5*smoothstep(.30,.72,flow))*(.45+1.5*near)*(.85+.25*uFire);
    g=mix(g,fire(k),smoothstep(.02,.35,m.y));
    // Red light spilling from the streams onto the rock beside them.
    float sp=map(q.xz+vec2(.05,0.)).y+map(q.xz-vec2(.05,0.)).y+map(q.xz+vec2(.02,.05)).y+map(q.xz-vec2(.02,.05)).y;
    g+=uC[3]*rock*sp*2.4;
    // Air between us and the mountain, thicker near the foot.
    float air=1.-exp(-max(0.,t-2.4)*.12*exp(-q.y*1.3)*1.6);
    c=mix(g,uC[1]*.55+uC[3]*uFire*.05*exp(-dv*1.6),air);
  }
  // Soften the skyline where the view just misses the ground.
  if(!hit){float px=1.4/(1.52*uR.y);c=mix(c,uC[2]*uC[1]*.05,.85*smoothstep(px*1.6,px*.2,graze-.0012));}
  // The ash column, front to back.
  vec3 acc=vec3(0.);float tra=1.;
  if(uK>0.&&rd.y>-.2){
    float dither=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    float s=2.95+dither*.055;
    for(int i=0;i<56;i++){
      if(tra<.03||s>end)break;vec3 q=ro+rd*s;float d=smoke(q,true);
      if(d>.01){
        float a=1.-exp(-d*.055*13.);
        vec3 L=vent-q;float l=length(L);
        float th=smoke(q+L*.25,false)+smoke(q+L*.55,false);
        float sh=smoke(q+vec3(-.13,.10,-.09),false)+smoke(q+vec3(-.30,.22,-.18),false);
        vec3 k=uC[2]*(uC[1]*.30+mix(uC[1],vec3(.8),.45)*.42*exp(-sh*1.5));
        k+=mix(uC[3],uC[4],.25*exp(-l*4.))*uFire*(.10+.9*exp(-th*l*2.6))*1.05/(.10+l*l*3.2)*mix(vec3(1.),uC[2],.5);
        acc+=tra*a*k;tra*=1.-a;
      }
      s+=.055;
    }
  }
  c=acc+c*tra;
  c*=1.-.16*dot(p,p);
  o=vec4(c,1.);
}`;
/** Thrown rocks. Each is a short streak: where it is now, and where it was a moment ago. */
const SPARK = `${GROUND}
uniform vec2 uR; uniform float uT,uP,uWind,uFire; out float vA; out vec2 vC; out float vH;
vec3 fly(vec3 v,float t){return vec3(0.,RIM-.02,0.)+v*t+vec3(uWind*.12*t*t,-.82*t*t,0.);}
vec4 look(vec3 q){float asp=uR.x/uR.y;vec3 d=q-vec3(0.,.52,-4.4);vec2 s=d.xy*1.52/d.z;s.y-=.115;if(asp<1.)s.y+=.12;s/=asp>1.?1.:1.5;s.x+=asp>1.?asp*.17:0.;return vec4(s.x*2./asp,s.y*2.,0.,d.z);}
void main(){
  int i=gl_VertexID/6,k=gl_VertexID%6;float f=float(i);
  float life=1.5+1.5*h1(f+.5),kk=uT/life+h1(f*1.37),id=floor(kk),t=fract(kk)*life;
  float r=h1(f*3.1+id*7.7),r2=h1(f*5.3+id*3.1),r3=h1(f*2.3+id*5.9);
  // Bursts: the fountain breathes.
  float burst=.62+.38*sin(id*2.4+floor(f/60.)*1.9);
  float an=r*6.2831,sp=.42*pow(r2,.8)*(.5+.5*r3);
  vec3 v=vec3(cos(an)*sp,(.70+.75*pow(r3,1.4))*burst*sqrt(uP)+.18,sin(an)*sp);
  vec3 a=fly(v,t),b=fly(v,max(0.,t-.035));
  float r0=length(a.xz),gy=min(cone(r0),RIM);bool land=t>.25&&a.y<gy+.01;
  if(land){
    // It hits the slope, stays there, and cools.
    float s0=t;for(int j=0;j<7;j++){s0-=.05;vec3 q=fly(v,s0);if(q.y>min(cone(length(q.xz)),RIM)+.01)break;}
    a=fly(v,s0);a.y=min(cone(length(a.xz)),RIM)+.015;b=a+vec3(.004,.004,0.);
  }
  vec4 A=look(a),B=look(b);vec2 px=uR*.5;
  vec2 pa=A.xy*px,pb=B.xy*px,d=pa-pb;float L=length(d);d=L>.001?d/L:vec2(1.,0.);vec2 nn=vec2(-d.y,d.x);
  float big=.55+1.5*pow(h1(f+8.),6.),wd=uR.y*.00125*big+.55;
  float e=(k==1||k==2||k==4)?1.:0.,s=(k==2||k==4||k==5)?1.:-1.;
  vec2 q=mix(pb-d*wd,pa+d*wd,e)+nn*s*wd;
  gl_Position=vec4(q/px,0.,1.);
  vC=vec2(e*2.-1.,s);
  float age=t/life;vH=1.55*exp(-age*2.6)*(.75+.5*r2);
  vA=(land?.55:1.)*smoothstep(1.,.55,age)*smoothstep(.0,.03,t)*min(1.,.4+big*.5);
}`;
const SPARK_FRAG = `in float vA,vH;in vec2 vC;uniform vec3 uC[5];out vec4 o;void main(){float a=smoothstep(1.,.15,abs(vC.y))*smoothstep(1.,.6,abs(vC.x))*vA;vec3 c=mix(uC[3]*(.35+vH),uC[4]*1.6,smoothstep(.55,1.35,vH));o=vec4(c*a*1.5,1.);}`;
const GRADE = `
uniform sampler2D uS;uniform vec2 uR;uniform float uT;uniform vec3 uC[5];out vec4 o;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){
  vec2 u=gl_FragCoord.xy/uR;vec3 c=texture(uS,u).rgb;
  // Glow of the bright parts, as a lens gives.
  vec3 g=textureLod(uS,u,3.).rgb*.45+textureLod(uS,u,4.5).rgb*.35+textureLod(uS,u,6.).rgb*.25;
  c+=max(g-.10,0.)*.55;
  c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);
  o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2))+(h(gl_FragCoord.xy+fract(uT)*31.)-.5)/90.,1.);
}`;

function scene(gl: WebGL2RenderingContext, get: () => Options): Scene {
  gl.getExtension("EXT_color_buffer_float");
  gl.getExtension("OES_texture_float_linear");
  const map = program(gl, FULL, MAP), view = program(gl, FULL, VIEW), spark = program(gl, SPARK, SPARK_FRAG), grade = program(gl, FULL, GRADE);
  const W = 1024, land = gl.createTexture()!, fbo = gl.createFramebuffer();
  let film: WebGLTexture | null = null;
  const target = (t: WebGLTexture, w: number, h: number, levels: number) => {
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texStorage2D(gl.TEXTURE_2D, levels, gl.RGBA16F, w, h);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, levels > 1 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
  };
  gl.activeTexture(gl.TEXTURE1);
  puff(gl);
  gl.activeTexture(gl.TEXTURE0);
  target(land, W, W, 1);
  gl.viewport(0, 0, W, W);
  gl.bindTexture(gl.TEXTURE_2D, null);
  map({ uR: [W, W] });
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.blendFunc(gl.ONE, gl.ONE);
  return {
    size(w, h) {
      gl.deleteTexture(film);
      film = gl.createTexture();
      target(film!, w, h, Math.floor(Math.log2(Math.max(w, h))) + 1);
    },
    draw({ time, w, h, mx, on }) {
      const o = get(), t = time;
      const uFire = (0.82 + 0.13 * Math.sin(t * 1.9) + 0.08 * Math.sin(t * 5.3 + 1) + 0.05 * Math.sin(t * 11.7)) * (0.6 + 0.4 * o.power);
      const all = { uR: [w, h], uT: t, uP: o.power, uK: o.smoke, uWind: (mx - 0.5) * 2 * on, uFire, uC: o.colors.flatMap(rgb) };
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, film, 0);
      gl.viewport(0, 0, w, h);
      gl.bindTexture(gl.TEXTURE_2D, land);
      view(all);
      gl.uniform1i(gl.getUniformLocation(gl.getParameter(gl.CURRENT_PROGRAM), "uV"), 1);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.BLEND);
      spark(all);
      gl.drawArrays(gl.TRIANGLES, 0, SPARKS * 6);
      gl.disable(gl.BLEND);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.bindTexture(gl.TEXTURE_2D, film);
      gl.generateMipmap(gl.TEXTURE_2D);
      grade(all);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}

/* The stage: sizes the canvas, follows the pointer, rests off screen, and draws fewer pixels on slow devices. */
type Frame = { time: number; dt: number; w: number; h: number; mx: number; my: number; on: number };
type Scene = { draw: (f: Frame) => void; size?: (w: number, h: number) => void };
type Value = number | number[];

const FULL = "void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.-1.,0.,1.);}";

/** "#rrggbb" to linear light, which is what the shaders mix in. */
const rgb = (hex: string) => [1, 3, 5].map((i) => Math.pow(parseInt(hex.slice(i, i + 2), 16) / 255, 2.2));

function program(gl: WebGL2RenderingContext, vert: string, frag: string) {
  const p = gl.createProgram()!;
  const add = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, `#version 300 es\nprecision highp float;precision highp int;precision highp sampler3D;\n${src}`);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
    gl.attachShader(p, s);
  };
  add(gl.VERTEX_SHADER, vert);
  add(gl.FRAGMENT_SHADER, frag);
  gl.linkProgram(p);
  const at: Record<string, WebGLUniformLocation | null> = {};
  return (values: Record<string, Value>) => {
    gl.useProgram(p);
    for (const [name, v] of Object.entries(values)) {
      const l = (at[name] ??= gl.getUniformLocation(p, name));
      if (typeof v === "number") gl.uniform1f(l, v);
      else if (v.length === 2) gl.uniform2fv(l, v);
      else if (v.length === 4) gl.uniform4fv(l, v);
      else gl.uniform3fv(l, v);
    }
  };
}

function runStage(host: HTMLElement, canvas: HTMLCanvasElement, speed: () => number, detail: number, make: (gl: WebGL2RenderingContext, poke: () => void) => Scene) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: true, powerPreference: "high-performance" });
  if (!gl) return { stop: () => {}, poke: () => {} };
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  const f: Frame = { time: 20, dt: 0, w: 0, h: 0, mx: 0.5, my: 0.5, on: 0 };
  const aim = { x: 0.5, y: 0.5, on: 0 };
  let scene: Scene | null = null;
  let raf = 0, last = 0, seen = true, scale = detail, slow = 0;

  const poke = () => {
    if (raf) return;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  };
  const start = () => {
    try {
      scene = make(gl, poke);
    } catch (e) {
      console.warn("Background could not start:", e);
      scene = null;
      canvas.style.display = "none";
    }
  };
  const fit = () => {
    const k = Math.min(window.devicePixelRatio || 1, 2) * scale;
    const w = Math.max(2, Math.round(host.clientWidth * k)), h = Math.max(2, Math.round(host.clientHeight * k));
    if (w === f.w && h === f.h) return;
    canvas.width = f.w = w;
    canvas.height = f.h = h;
    scene?.size?.(w, h);
  };
  function tick(now: number) {
    raf = 0;
    const gap = now - last;
    last = now;
    f.dt = still.matches ? 0 : Math.min(0.05, gap / 1000) * speed();
    f.time += f.dt;
    f.mx += (aim.x - f.mx) * 0.07;
    f.my += (aim.y - f.my) * 0.07;
    f.on += (aim.on - f.on) * 0.05;
    // A run of slow frames lowers the resolution one step. One slow frame does not.
    slow = gap > 24 && gap < 200 ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow > 40 && scale > 0.3) {
      scale *= 0.8;
      slow = 0;
    }
    fit();
    scene?.draw(f);
    if (seen && !still.matches && !document.hidden) raf = requestAnimationFrame(tick);
  }
  const move = (e: PointerEvent) => {
    const b = host.getBoundingClientRect();
    aim.x = (e.clientX - b.left) / b.width;
    aim.y = 1 - (e.clientY - b.top) / b.height;
    aim.on = 1;
  };
  const leave = () => {
    aim.on = 0;
  };
  const lost = (e: Event) => {
    e.preventDefault();
    scene = null;
  };
  const back = () => {
    start();
    f.w = 0;
    poke();
  };
  start();
  const ro = new ResizeObserver(poke);
  const io = new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    if (seen) poke();
  });
  ro.observe(host);
  io.observe(host);
  host.addEventListener("pointermove", move);
  host.addEventListener("pointerleave", leave);
  document.addEventListener("visibilitychange", poke);
  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("webglcontextrestored", back);
  poke();
  return {
    poke,
    stop: () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerleave", leave);
      document.removeEventListener("visibilitychange", poke);
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", back);
    },
  };
}

/**
 * A volcano at night, as a long lens would see it. The mountain is real ground with gullies that carry lava, the
 * ash is a volume lit from below by the fire, and thousands of glowing rocks fly true arcs and cool as they fall.
 * The pointer pushes the smoke like wind.
 */
export function Eruption({
  look = "night",
  colors,
  speed = 1,
  power = 1,
  smoke = 1,
  children,
  className,
}: {
  /** A ready made set of colours. */
  look?: keyof typeof LOOKS;
  /** Your own colours as "#rrggbb", in the same order as the looks above. */
  colors?: string[];
  /** 1 is the natural pace. 0 holds still. */
  speed?: number;
  /** How high the lava is thrown. */
  power?: number;
  /** How thick the ash column is. */
  smoke?: number;
  children?: ReactNode;
  className?: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<ReturnType<typeof runStage> | null>(null);
  const palette = colors?.length === LOOKS[look].length ? colors : LOOKS[look];
  const live = useRef<Options>({ colors: palette, speed, power, smoke });

  useEffect(() => {
    live.current = { colors: palette, speed, power, smoke };
    stage.current?.poke();
  });

  useEffect(() => {
    const s = runStage(host.current!, canvas.current!, () => live.current.speed, 0.8, (gl) => scene(gl, () => live.current));
    stage.current = s;
    return s.stop;
  }, []);

  return (
    <div ref={host} style={{ backgroundColor: palette[0] }} className={cn("relative isolate h-full min-h-[24rem] w-full overflow-hidden", className)}>
      <canvas ref={canvas} aria-hidden className="absolute inset-0 size-full" />
      {children && <div className="pointer-events-none relative z-10 h-full min-h-[inherit]">{children}</div>}
    </div>
  );
}
