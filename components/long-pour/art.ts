/**
 * Latte art as maths. Every pour is a drop that pushes everything around it outwards without losing any of it, the way
 * paint moves in marbled paper. To colour a point, the shader walks back through the pours, newest first, and asks
 * where that point came from. Nothing is stored, so the same picture can run forwards, backwards or jump.
 */

/** One step: x, y, size, kind. Kind 0 is milk, 1 is coffee, 2 is a stick drawn through the foam. `way` is the direction of the stick. */
export type Step = { x: number; y: number; r: number; kind: 0 | 1 | 2; wx?: number; wy?: number };

export const marble = (n: number) => /* glsl */ `
  uniform vec4 uStep[${n}]; uniform vec2 uWay[${n}];
  float milk(vec2 p, float soft) { float col = 0., seen = 0.;
    for (int i = ${n - 1}; i >= 0; i--) { vec4 o = uStep[i]; if (o.z <= 0.) continue;
      vec2 d = p - o.xy; float l = max(length(d), 1e-4);
      if (o.w > 1.5) { float side = abs(dot(d, vec2(-uWay[i].y, uWay[i].x))), along = dot(d, uWay[i]); p -= uWay[i] * o.z * exp(-side * 11.) * smoothstep(-.5, -.1, along + .3) * smoothstep(1.7, 1.2, along); continue; }
      if (o.w > 1.1) { continue; }
      float a = smoothstep(o.z + soft, o.z - soft, l); col += (1. - seen) * a * (o.w < .5 ? 1. : 0.); seen += (1. - seen) * a; if (seen > .995) break;
      float m = max(l, o.z * 1.0005); p = o.xy + d / l * sqrt(m * m - o.z * o.z); }
    return col; }`;

const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** The leaf, step by step. `at` says when each step happens, from 0 to 1. */
export const LEAF: (Step & { at: number; long: number })[] = [];
{
  const n = 12;
  LEAF.push({ x: 0, y: -0.12, r: 0.3, kind: 0, at: 0, long: 0.1 });
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1), y = -0.2 + u * 0.72, t = 0.1 + u * 0.62, s = i % 2 ? 1 : -1;
    LEAF.push({ x: s * 0.035, y, r: 0.112 - u * 0.03, kind: 1, at: t, long: 0.035 }, { x: -s * 0.03, y: y + 0.012, r: 0.19 - u * 0.055, kind: 0, at: t + 0.026, long: 0.04 });
  }
  LEAF.push({ x: 0, y: 0.6, r: 0.13, kind: 0, at: 0.78, long: 0.06 }, { x: 0, y: 0.1, r: 0.62, kind: 2, wx: 0, wy: -1, at: 0.86, long: 0.14 });
}

/** Writes the leaf at time `t` into the uniform arrays, and tells where the milk is falling right now. */
export function leafAt(t: number, steps: Float32Array, ways: Float32Array) {
  let x = 0, y = -0.12, w = 1, sum = 0;
  LEAF.forEach((s, i) => { const k = clamp((t - s.at) / s.long), e = k * k * (3 - 2 * k); steps.set([s.x, s.y, s.kind === 2 ? s.r * e : s.r * Math.sqrt(e), s.kind], i * 4); ways.set([s.wx ?? 0, s.wy ?? 0], i * 2); if (s.kind !== 2) { const g = clamp((t - s.at + 0.04) / 0.08); x = x * (1 - g) + s.x * g; y = y * (1 - g) + s.y * g; } else { w = 1 - k; sum = k; } });
  if (sum > 0) y = 0.6 - sum * 1.35;
  return { x, y, thick: w };
}

/** A tiny renderer for the pour-it-yourself cup on the page. No library needed. */
export function createCup(canvas: HTMLCanvasElement, most: number) {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: true, premultipliedAlpha: true });
  if (!gl) return null;
  const make = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); return s; }, prog = gl.createProgram()!;
  gl.attachShader(prog, make(gl.VERTEX_SHADER, "#version 300 es\nout vec2 p; void main() { vec2 v = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2) * 2. - 1.; p = v; gl_Position = vec4(v, 0., 1.); }"));
  gl.attachShader(prog, make(gl.FRAGMENT_SHADER, `#version 300 es
    precision highp float; in vec2 p; out vec4 c; uniform float uPx;
    ${marble(most)}
    float h(vec2 q) { return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5); } float n(vec2 q) { vec2 i = floor(q), f = fract(q); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
    void main() { float r = length(p); vec2 q = p * 1.09; float m = milk(q, uPx * 1.6); float foam = n(q * 26.) * .5 + n(q * 70.) * .5;
      vec3 dark = mix(vec3(.36, .15, .045), vec3(.56, .28, .10), foam * .7 + smoothstep(.55, 1., r) * .35), col = mix(dark, vec3(.975, .915, .80) - foam * .035, m);
      float bubble = smoothstep(.12, .0, length(fract(q * 19. + n(q * 7.) * 2.) - .5)) * step(.86, h(floor(q * 19.))) * (1. - m); col -= bubble * .1;
      col *= 1. - smoothstep(.80, .915, r) * .45; vec2 l = p - vec2(-.42, .5); col += smoothstep(.34, .0, length(l * vec2(1., 1.9))) * .07;
      vec3 cup = mix(vec3(.93, .92, .86), vec3(1.), smoothstep(-.7, .7, dot(p, vec2(-.5, .7)) * (r > .955 ? 1. : -1.))) * (r > .955 ? .98 : .9);
      col = mix(col, cup, smoothstep(.913, .913 + uPx * 2., r)); float a = smoothstep(1., 1. - uPx * 2.2, r); c = vec4(col * a, a); }`));
  gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog); const at = (k: string) => gl.getUniformLocation(prog, k), a = new Float32Array(most * 4), b = new Float32Array(most * 2), uStep = at("uStep"), uWay = at("uWay"), uPx = at("uPx");
  return {
    draw(steps: Step[]) {
      const size = Math.round(canvas.clientWidth * Math.min(2, window.devicePixelRatio || 1)); if (size && canvas.width !== size) canvas.width = canvas.height = size;
      a.fill(0); b.fill(0); steps.forEach((s, i) => { a.set([s.x, s.y, s.r, s.kind], i * 4); b.set([s.wx ?? 0, s.wy ?? 0], i * 2); });
      gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform4fv(uStep, a); gl.uniform2fv(uWay, b); gl.uniform1f(uPx, 2 / Math.max(1, canvas.width)); gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    // The canvas keeps its context, because React may mount the same canvas twice.
    dispose() { gl.deleteProgram(prog); },
  };
}
