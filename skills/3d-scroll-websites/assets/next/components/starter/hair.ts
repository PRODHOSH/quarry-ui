import * as THREE from "three";

/** One look: how the hair falls, and its colour from root to tip. */
export type Look = { wave: number; curl: number; root: string; tip: string; shine: string };

const VERTEX = /* glsl */ `
  attribute vec4 clump;   // where the lock hangs (x, z), its phase and its own random number
  attribute vec4 strand;  // place inside the lock (radius, angle) and two random numbers
  uniform float uTime, uWidth, uWave, uCurl, uPart, uPixel, uAspect, uPull;
  uniform vec3 uPointer;  // x, y in the scene, strength
  varying float vT, vRand, vDeep, vSide; varying vec3 vTangent, vPos;

  vec3 fall(float t) {
    float y = 2.35 - t * 4.7;
    float cx = clump.x * uWidth, ph = clump.z, id = clump.w;
    float r = strand.x, a = strand.y;

    // The whole curtain leans in one long slow curve.
    vec3 p = vec3(cx, y, clump.y);
    p.x += 0.26 * sin(y * 0.75 + cx * 0.35 + uTime * 0.22) * (0.35 + t) * (1.0 - uCurl * 0.55);
    p.z += 0.10 * sin(y * 0.9 + cx * 1.1 + uTime * 0.18);

    // Waves: neighbours move together, so the bends line up across the room.
    float w = y * 3.5 + cx * 1.15 + ph * 0.55 + sin(y * 1.3 + id * 9.0) * 0.5;
    float grow = smoothstep(0.02, 0.38, t);
    p.x += uWave * grow * 0.135 * sin(w);
    p.z += uWave * grow * 0.120 * cos(w);

    // Curls: every lock winds round its own centre.
    float turn = (id > 0.5 ? 1.0 : -1.0) * (y * (5.6 + id * 1.9)) + ph;
    float ring = uCurl * smoothstep(0.0, 0.22, t) * (0.098 + 0.06 * fract(id * 7.3));
    p.x += ring * cos(turn);
    p.z += ring * sin(turn);
    p.y += uCurl * 0.03 * sin(turn * 0.5 + ph);

    // Inside the lock. Waves and curls pinch it together.
    float size = mix(mix(0.135, 0.105, uWave), 0.046, uCurl) * (1.0 + 0.25 * sin(y * 2.0 + ph));
    float twist = a + y * (0.35 + uWave * 0.6 + uCurl * 1.4);
    p.x += r * cos(twist) * size * 1.25;
    p.z += r * sin(twist) * size;

    // A few hairs never do what they are told.
    float stray = pow(strand.z, 26.0);
    p.x += (sin(y * 2.2 + strand.w * 40.0) * 0.012 + sin(y * 5.3 + strand.z * 70.0) * 0.005) * (1.0 + stray * 10.0 + uCurl * 1.2);
    p.z += stray * 0.10 + cos(y * 3.1 + strand.w * 60.0) * 0.008;

    // The pointer runs through it like a hand.
    vec2 d = p.xy - uPointer.xy;
    float touch = exp(-dot(d, d) * 2.6) * uPointer.z;
    p.x += sign(d.x + 0.001) * touch * 0.20;
    p.z -= touch * 0.12;

    // The curtain opens from the middle, and the lower half follows late.
    float side = cx + strand.w * 0.02 > 0.0 ? 1.0 : -1.0;
    float open = clamp(uPart * 1.55 - t * 0.38 - abs(clump.x) * 0.12, 0.0, 1.0);
    open = open * open * (3.0 - 2.0 * open);
    float gather = side * (uWidth * 1.16 + 0.3 + abs(cx) * 0.22) + (p.x - cx) * 0.6;
    p.x = mix(p.x, gather, open);
    p.z += open * (1.0 - open) * 0.7;
    return p;
  }

  void main() {
    float t = position.x;
    vec3 p = fall(t), q = fall(t + 0.006);
    vec3 tangent = normalize(q - p);
    vec4 a = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    vec4 b = projectionMatrix * modelViewMatrix * vec4(q, 1.0);
    vec2 dir = normalize((b.xy / b.w - a.xy / a.w) * vec2(uAspect, 1.0) + 1e-6);
    float width = max(0.0040 * (0.75 + 0.6 * strand.z) * projectionMatrix[1][1] / a.w, uPixel * 1.15);
    a.xy += vec2(-dir.y / uAspect, dir.x) * position.y * width * 0.5 * a.w * smoothstep(1.0, 0.96, t);
    vT = t; vRand = strand.w; vTangent = tangent; vPos = p; vSide = position.y;
    // How deep this hair sits: inside its lock, and behind other locks.
    vDeep = clamp(0.5 + 0.5 * (strand.x * sin(strand.y + (2.35 - t * 4.7) * (0.35 + uWave * 0.6 + uCurl * 1.4))), 0.0, 1.0) * smoothstep(-0.75, 0.30, p.z);
    gl_Position = a;
  }`;

const FRAGMENT = /* glsl */ `
  uniform vec3 uRootA, uTipA, uShineA, uRootB, uTipB, uShineB, uLight, uEye;
  uniform float uMix, uGain, uCurl;
  varying float vT, vRand, vDeep, vSide; varying vec3 vTangent, vPos;
  float lobe(vec3 t, vec3 h, float power, float shift) {
    // Shiny along a line, not at a point: the light a hair throws back forms a cone round it.
    float d = dot(normalize(t + vec3(0.0, 0.0, 1.0) * shift), h);
    return pow(sqrt(max(0.0, 1.0 - d * d)), power) * smoothstep(-1.0, 0.0, d);
  }
  void main() {
    // New colour runs down from the root, a little unevenly.
    float dye = smoothstep(0.0, 0.32, uMix * 1.5 - vT * 1.0 - vRand * 0.16);
    vec3 root = mix(uRootA, uRootB, dye), tip = mix(uTipA, uTipB, dye), shine = mix(uShineA, uShineB, dye);
    vec3 base = mix(root, tip, smoothstep(0.0, 0.9, vT + (vRand - 0.5) * 0.5));
    base *= 0.72 + 0.56 * fract(vRand * 13.7);

    vec3 t = normalize(vTangent), v = normalize(uEye - vPos), l = normalize(uLight - vPos), h = normalize(l + v);
    float diffuse = sqrt(max(0.0, 1.0 - pow(dot(t, l), 2.0)));
    float jitter = (vRand - 0.5) * 0.20;
    float first = lobe(t, h, 190.0, 0.10 + jitter), second = lobe(t, h, 26.0, -0.16 + jitter * 1.6);
    vec3 l2 = normalize(vec3(-3.4, -1.0, 2.0) - vPos);
    float rim = lobe(t, normalize(l2 + v), 60.0, jitter);
    float hollow = mix(0.10, 1.0, smoothstep(0.02, 0.85, vDeep));
    vec3 c = base * (0.22 + 0.80 * diffuse) * hollow;
    // Light that has passed through a hair comes out more saturated than it went in.
    c += base * base * 0.55 * diffuse * hollow;
    c += (shine * first * 0.42 + tip * second * 0.70 + shine * rim * 0.08) * hollow * hollow * (0.55 + 0.6 * fract(vRand * 5.1));
    c *= 1.0 - 0.28 * vSide * vSide;
    c *= uGain;
    c = mix(c, 1.0 - exp(-(c - 0.6) / 0.4) * 0.4, step(0.6, c));
    gl_FragColor = vec4(c, 1.0);
  }`;

const linear = (hex: string) => new THREE.Color(hex);

/** A curtain of real strands. Every hair is one thin ribbon, bent in the vertex shader. */
export function createHair(strands: number, segments: number) {
  const g = new THREE.InstancedBufferGeometry();
  const position = new Float32Array((segments + 1) * 6);
  const index: number[] = [];
  for (let i = 0; i <= segments; i++) {
    position.set([i / segments, -1, 0, i / segments, 1, 0], i * 6);
    if (i < segments) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  g.setAttribute("position", new THREE.BufferAttribute(position, 3));
  g.setIndex(index);
  // A small fixed random sequence, so the hair falls the same way on every visit.
  let seed = 7;
  const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const locks = 230;
  const lock = Array.from({ length: locks }, (_, i) => {
    const layer = i % 4;
    return [((Math.floor(i / 4) + 0.5 + (layer * 0.25) + (random() - 0.5) * 0.35) / (locks / 4)) * 2 - 1, -0.62 + layer * 0.24 + (random() - 0.5) * 0.12, random() * 6.283, random()];
  });
  const clump = new Float32Array(strands * 4);
  const strand = new Float32Array(strands * 4);
  for (let i = 0; i < strands; i++) {
    clump.set(lock[i % locks], i * 4);
    strand.set([Math.sqrt(random()), random() * 6.283, random(), random()], i * 4);
  }
  g.setAttribute("clump", new THREE.InstancedBufferAttribute(clump, 4));
  g.setAttribute("strand", new THREE.InstancedBufferAttribute(strand, 4));
  g.instanceCount = strands;

  const c = () => ({ value: new THREE.Color() });
  const n = (value: number) => ({ value });
  const material = new THREE.ShaderMaterial({
    vertexShader: VERTEX, fragmentShader: FRAGMENT, side: THREE.DoubleSide,
    uniforms: {
      uTime: n(0), uWidth: n(2.6), uWave: n(0), uCurl: n(0), uPart: n(0), uPixel: n(0.002), uAspect: n(1.6), uPull: n(0), uMix: n(0), uGain: n(1),
      uPointer: { value: new THREE.Vector3() }, uLight: { value: new THREE.Vector3(1.6, 2.6, 4) }, uEye: { value: new THREE.Vector3(0, 0, 6) },
      uRootA: c(), uTipA: c(), uShineA: c(), uRootB: c(), uTipB: c(), uShineB: c(),
    },
  });
  const mesh = new THREE.Mesh(g, material);
  mesh.frustumCulled = false;
  const u = material.uniforms;
  return {
    mesh, u,
    /** Goes from one look to the next. The style changes first, the colour runs down after it. */
    between(a: Look, b: Look, amount: number) {
      const s = amount * amount * (3 - 2 * amount);
      u.uWave.value = a.wave + (b.wave - a.wave) * s;
      u.uCurl.value = a.curl + (b.curl - a.curl) * s;
      u.uMix.value = amount;
      u.uRootA.value.copy(linear(a.root)); u.uTipA.value.copy(linear(a.tip)); u.uShineA.value.copy(linear(a.shine));
      u.uRootB.value.copy(linear(b.root)); u.uTipB.value.copy(linear(b.tip)); u.uShineB.value.copy(linear(b.shine));
    },
  };
}
