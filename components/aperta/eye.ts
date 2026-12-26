import * as THREE from "three";
import { ASSETS } from "@/lib/aperta/assets";
import { loadTexture } from "@/lib/cinema/stage";

const NOISE = /* glsl */ `
  float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }`;

/**
 * An iris with real relief. The photo is unrolled into a strip (angle by distance from the pupil), so the
 * pupil can open and close and the fibres stretch with it, the way they do in life.
 */
export async function createEye(renderer: THREE.WebGLRenderer) {
  const map = await loadTexture(`${ASSETS}/iris.webp`, renderer);
  map.wrapS = THREE.RepeatWrapping;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  const scene = new THREE.Scene();
  const uniforms = {
    uMap: { value: map }, uPupil: { value: 0.3 }, uTime: { value: 0 }, uLight: { value: new THREE.Vector3(-1.4, 1.5, 1.6) }, uGain: { value: 1 }, uInside: { value: 0 }, uEye: { value: new THREE.Vector3() },
    uRelief: { value: 0.085 }, uWindow: { value: 1 },
  };
  const rings = 150, around = 900;
  const position = new Float32Array((rings + 1) * (around + 1) * 3);
  const index: number[] = [];
  for (let r = 0; r <= rings; r++) for (let a = 0; a <= around; a++) {
    position.set([r / rings, a / around, 0], (r * (around + 1) + a) * 3);
    if (r < rings && a < around) { const k = r * (around + 1) + a; index.push(k, k + around + 1, k + 1, k + 1, k + around + 1, k + around + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(position, 3));
  g.setIndex(index);
  const height = /* glsl */ `
    uniform sampler2D uMap; uniform float uPupil, uRelief;
    float tall(vec2 q, float lod) {
      vec3 c = textureLod(uMap, q, lod).rgb;
      float fibre = pow(dot(c, vec3(0.35, 0.5, 0.15)), 0.6);
      float s = q.y;
      // A ridge a third of the way out, then a slope down to the edge.
      return fibre * smoothstep(1.0, 0.86, s) * smoothstep(-0.02, 0.05, s) + 0.55 * exp(-pow((s - 0.30) / 0.17, 2.0)) - 0.35 * smoothstep(0.12, 0.0, s);
    }`;
  const iris = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms, side: THREE.DoubleSide,
    vertexShader: `${height}
      varying vec2 vQ; varying vec3 vP;
      void main(){ vec2 q = vec2(position.y, position.x); float r = mix(uPupil, 1.0, position.x), a = position.y * 6.2831853;
        vec3 p = vec3(cos(a) * r, sin(a) * r, tall(q, 2.4) * uRelief - 0.05); vQ = q; vP = p; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `${height}${NOISE}
      uniform vec3 uLight, uEye; uniform float uGain, uTime; varying vec2 vQ; varying vec3 vP;
      void main(){
        float r = length(vP.xy), a = vQ.x * 6.2831853;
        vec2 out2 = vec2(cos(a), sin(a)), round2 = vec2(-out2.y, out2.x);
        vec2 e = vec2(1.0 / 4096.0, 1.0 / 1024.0) * 1.6;
        float hx = tall(vQ + vec2(e.x, 0.0), 0.0) - tall(vQ - vec2(e.x, 0.0), 0.0);
        float hy = tall(vQ + vec2(0.0, e.y), 0.0) - tall(vQ - vec2(0.0, e.y), 0.0);
        // Finer threads than the photo holds, for when the camera is right on top of it.
        float close = smoothstep(1.3, 0.35, distance(uEye, vP));
        float thread = noise(vec2(vQ.x * 2600.0 + noise(vQ * vec2(300.0, 9.0)) * 5.0, vQ.y * 26.0));
        float d1 = hx / (2.0 * e.x * 6.2831853 * max(r, 0.2)), d2 = hy / (2.0 * e.y * (1.0 - uPupil));
        vec3 n = normalize(vec3(-(round2 * d1 + out2 * d2) * uRelief * 0.62, 1.0));
        n = normalize(n + vec3(round2 * (thread - 0.5) * 0.7 * close, 0.0));
        vec3 c = texture2D(uMap, vQ).rgb;
        c = pow(c, vec3(1.06)) * 1.35;
        c *= 1.0 + (thread - 0.5) * 0.5 * close;
        vec3 l = normalize(uLight - vP), v = normalize(uEye - vP), h = normalize(l + v);
        float diffuse = max(0.0, dot(n, l));
        // Light comes in through the clear dome and pools on the far side.
        float pool = pow(max(0.0, dot(normalize(vP.xy + 1e-4), -normalize(uLight.xy + 1e-4))), 2.0) * smoothstep(uPupil, 0.85, r);
        vec3 col = c * (0.16 + 1.15 * diffuse + 0.55 * pool);
        col += (0.12 + 0.5 * c) * pow(max(0.0, dot(n, h)), 42.0) * 0.55;
        col *= mix(0.25, 1.0, smoothstep(0.0, 0.05, vQ.y)) * mix(1.0, 0.0, smoothstep(0.90, 1.0, vQ.y));
        gl_FragColor = vec4(col * uGain, 1.0);
      }`,
  }));
  const flat = `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
  // The dark around the eye. It hides the view, which may only be seen through the pupil.
  const dark = new THREE.Mesh(new THREE.RingGeometry(0.985, 30, 160, 1), new THREE.ShaderMaterial({
    uniforms, vertexShader: flat,
    fragmentShader: `uniform float uGain; varying vec3 vP; void main(){ float r = length(vP.xy); vec3 c = mix(vec3(0.0020, 0.0125, 0.0140), vec3(0.004, 0.030, 0.032), exp(-(r - 1.0) * 1.7)); c *= smoothstep(0.98, 1.10, r) * 0.9 + 0.1; gl_FragColor = vec4(c, 1.0); }`,
  }));
  dark.position.z = -0.055;
  const pupil = new THREE.Mesh(new THREE.CircleGeometry(1, 128), new THREE.ShaderMaterial({
    uniforms, vertexShader: flat, transparent: true, depthWrite: false,
    fragmentShader: `uniform float uInside; varying vec3 vP; void main(){ float r = length(vP.xy); float a = 1.0 - uInside * smoothstep(1.0, 0.55 - uInside * 0.4, r); gl_FragColor = vec4(vec3(0.001, 0.003, 0.003), a); }`,
  }));
  pupil.position.z = -0.075;
  pupil.renderOrder = 1;
  // The clear dome in front. All it shows is a window, bent by the curve.
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.28, 96, 48, 0, Math.PI * 2, 0, 0.90).rotateX(Math.PI / 2), new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec3 vN, vP; void main(){ vP = position + vec3(0.0, 0.0, -0.80); vN = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(vP, 1.0); }`,
    fragmentShader: `${NOISE} uniform vec3 uEye, uLight; uniform float uGain, uWindow; varying vec3 vN, vP;
      float box(vec2 p, vec2 b, float s){ vec2 d = abs(p) - b; return smoothstep(s, -s, max(d.x, d.y)); }
      void main(){ vec3 n = normalize(vN), v = normalize(uEye - vP), r = reflect(-v, n), l = normalize(uLight);
        vec3 x = normalize(cross(vec3(0.0, 1.0, 0.0), l)), y = cross(l, x);
        vec2 q = vec2(dot(r, x), dot(r, y)) / max(0.15, dot(r, l));
        float pane = box(q, vec2(0.37, 0.54), 0.03) * step(0.0, dot(r, l));
        pane *= 1.0 - box(q, vec2(0.022, 2.0), 0.012); pane *= 1.0 - box(q - vec2(0.0, 0.12), vec2(2.0, 0.022), 0.012);
        pane *= 0.62 + 0.38 * smoothstep(-0.7, 0.7, q.y);
        float edge = pow(1.0 - max(0.0, dot(n, v)), 3.0);
        float near = smoothstep(0.25, 0.9, distance(uEye, vP));
        gl_FragColor = vec4((vec3(0.80, 0.93, 1.0) * pane * 0.50 * uWindow + vec3(0.10, 0.30, 0.32) * edge * 0.22) * uGain * near, 1.0); }`,
  }));
  dome.renderOrder = 3;
  scene.add(dark, iris, pupil, dome);
  return {
    scene, uniforms,
    update(size: number) { uniforms.uPupil.value = size; pupil.scale.setScalar(size * 1.01); },
  };
}

/** Draws the view the way an eye with the wrong focus sees it: every bright point becomes a disc. Test lenses put it right. */
export function createSight() {
  const material = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: {
      uView: { value: null as THREE.Texture | null }, uAspect: { value: 1.6 }, uHeight: { value: 900 }, uBlur: { value: 1 }, uDim: { value: 1 },
      // x, y, radius (all in screen heights, from the middle) and the blur left inside.
      uLensA: { value: new THREE.Vector4(9, 0, 0, 0) }, uLensB: { value: new THREE.Vector4(9, 0, 0, 0) },
    },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: `uniform sampler2D uView; uniform float uAspect, uHeight, uBlur, uDim; uniform vec4 uLensA, uLensB; varying vec2 vUv;
      vec3 sight(vec2 uv, float blur){
        float radius = blur * 0.050;
        if (radius < 0.0006) return texture2D(uView, uv).rgb;
        vec3 sum = vec3(0.0); float total = 0.0; float lod = max(0.0, log2(radius * uHeight * 0.30));
        for (int i = 0; i < 54; i++) {
          float k = (float(i) + 0.5) / 54.0, a = float(i) * 2.3999632;
          vec2 o = vec2(cos(a), sin(a)) * sqrt(k) * radius;
          vec3 c = textureLod(uView, uv + o / vec2(uAspect, 1.0), lod).rgb;
          // Bright points win, which is what makes discs of light instead of fog.
          float w = 0.35 + pow(max(c.r, max(c.g, c.b)), 5.0) * 5.0 + k * 0.35;
          sum += c * w; total += w;
        }
        return sum / total;
      }
      void lens(vec4 L, vec2 p, inout vec2 at, inout float blur, inout float rim, inout float glint){
        if (L.z < 0.001) return;
        vec2 d = p - L.xy; float r = length(d) / L.z;
        float px = 1.5 / uHeight / L.z;
        if (r < 1.0) { blur = L.w; at = L.xy + d * mix(0.93, 1.0, pow(r, 5.0) * 0.8); glint += smoothstep(0.94, 1.0, r) * 0.20; 
          float s = smoothstep(0.86, 0.90, r) * smoothstep(0.965, 0.93, r) * smoothstep(0.82, 0.99, dot(normalize(d + 1e-5), normalize(vec2(-0.7, 0.7)))); glint += s * 0.65; }
        float width = 0.040;
        rim = max(rim, smoothstep(1.0 - px, 1.0 + px, r) * smoothstep(1.0 + width + px, 1.0 + width - px, r));
        // The little handle and the notch every trial lens has.
        float tab = step(L.y, 9.0) * smoothstep(px, -px, abs(d.x / L.z) - 0.045) * smoothstep(1.02, 1.03, -d.y / L.z) * smoothstep(1.24, 1.23, -d.y / L.z);
        rim = max(rim, tab);
      }
      void main(){
        vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0), at = p; float blur = uBlur, rim = 0.0, glint = 0.0;
        lens(uLensA, p, at, blur, rim, glint); lens(uLensB, p, at, blur, rim, glint);
        vec3 c = sight(at / vec2(uAspect, 1.0) + 0.5, blur);
        c = mix(c, vec3(1.0), clamp(glint, 0.0, 1.0) * 0.55);
        c = mix(c, vec3(0.012, 0.030, 0.032), rim);
        gl_FragColor = vec4(c * uDim, 1.0);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  mesh.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(mesh);
  return { scene, u: material.uniforms };
}
