import * as THREE from "three";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";

type RealOptions = {
  fov?: number; near?: number; far?: number;
  /** Brightness of the whole picture, like the exposure of a camera. */
  exposure?: number;
  /** Size in scene units and strength of the soft dark where things touch. */
  ao?: { radius: number; strength: number };
  bloom?: { strength: number; radius: number; threshold: number };
  vignette?: number; grain?: number;
  /** Turns on soft shadow maps. */
  shadows?: boolean;
  onResize?: (width: number, height: number) => void;
};

const VERT = "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }";
const DEPTH = /* glsl */ `precision highp float; varying vec2 vUv; uniform sampler2D tDepth; uniform mat4 uUnproject;
  vec3 place(vec2 q, float z) { vec4 p = uUnproject * vec4(vec3(q, z) * 2. - 1., 1.); return p.xyz / p.w; }
  float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }`;

/**
 * A stage that finishes the picture like a film camera would: soft dark where things touch (ambient occlusion),
 * shafts of light around the sun, haze in the distance, motion blur when the camera is fast, focus, glow, grain and
 * a film curve. Everything happens in linear light and is only turned into screen colours at the very end.
 */
export function createRealStage(canvas: HTMLCanvasElement, o: RealOptions = {}) {
  const small = Math.min(window.innerWidth, window.innerHeight) < 700;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = o.shadows ?? true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(o.fov ?? 35, 1, o.near ?? 0.2, o.far ?? 200);

  const half = { type: THREE.HalfFloatType } as const;
  const main = new THREE.WebGLRenderTarget(2, 2, { ...half, samples: small ? 2 : 4, depthTexture: new THREE.DepthTexture(2, 2, THREE.UnsignedIntType) });
  const aoA = new THREE.WebGLRenderTarget(2, 2, { depthBuffer: false }), aoB = aoA.clone();
  const rays = new THREE.WebGLRenderTarget(2, 2, { ...half, depthBuffer: false });
  const bloom = o.bloom ? new UnrealBloomPass(new THREE.Vector2(256, 256), o.bloom.strength, o.bloom.radius, o.bloom.threshold) : null;

  const unproject = { value: new THREE.Matrix4() };
  const depth = { value: main.depthTexture };
  const pass = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false });
  const occlude = pass(`${DEPTH} uniform float uRadius, uProj; uniform vec2 uPx;
    void main() { float z = texture2D(tDepth, vUv).r; if (z > .99999) { gl_FragColor = vec4(1.); return; }
      vec3 p = place(vUv, z);
      vec3 r = place(vUv + vec2(uPx.x, 0.), texture2D(tDepth, vUv + vec2(uPx.x, 0.)).r) - p, l = p - place(vUv - vec2(uPx.x, 0.), texture2D(tDepth, vUv - vec2(uPx.x, 0.)).r);
      vec3 t = place(vUv + vec2(0., uPx.y), texture2D(tDepth, vUv + vec2(0., uPx.y)).r) - p, b = p - place(vUv - vec2(0., uPx.y), texture2D(tDepth, vUv - vec2(0., uPx.y)).r);
      vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(t.z) < abs(b.z) ? t : b));
      float a = ign(gl_FragCoord.xy) * 6.283, s = 0.; float rad = min(uRadius * uProj / -p.z, .12);
      for (int i = 0; i < 12; i++) { float k = (float(i) + .5) / 12.; a += 2.39996; vec2 q = vUv + vec2(cos(a) * uPx.x / uPx.y, sin(a)) * rad * k; vec3 v = place(q, texture2D(tDepth, q).r) - p; float d = dot(v, v); s += max(dot(v, n) - .012 * -p.z * .12, 0.) / (d + uRadius * uRadius * .02) * smoothstep(uRadius * uRadius * 1.6, 0., d) * uRadius * .5; }
      gl_FragColor = vec4(clamp(1. - s / 12. * 2.6, 0., 1.), 0., 0., 1.); }`,
    { tDepth: depth, uUnproject: unproject, uRadius: { value: o.ao?.radius ?? 0.5 }, uProj: { value: 1 }, uPx: { value: new THREE.Vector2() } });
  const soften = pass(`${DEPTH} uniform sampler2D tAo; uniform vec2 uPx;
    void main() { float z = place(vUv, texture2D(tDepth, vUv).r).z, s = 0., w = 0.; for (int y = -2; y <= 1; y++) for (int x = -2; x <= 1; x++) { vec2 q = vUv + (vec2(x, y) + .5) * uPx; float k = exp(-abs(place(q, texture2D(tDepth, q).r).z - z) * 9. / (1. + abs(z) * .1)) + .0001; s += texture2D(tAo, q).r * k; w += k; } gl_FragColor = vec4(s / w); }`,
    { tDepth: depth, tAo: { value: aoA.texture }, uUnproject: unproject, uPx: { value: new THREE.Vector2() } });
  const shafts = pass(`precision highp float; varying vec2 vUv; uniform sampler2D tDepth, tImage; uniform vec2 uSun; float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
    void main() { vec2 st = (uSun - vUv) / 34.; vec2 q = vUv + st * ign(gl_FragCoord.xy); vec3 s = vec3(0.); float w = 1.; for (int i = 0; i < 34; i++) { float sky = step(.99999, texture2D(tDepth, q).r); s += min(texture2D(tImage, q).rgb, vec3(4.)) * sky * w * smoothstep(.75, 0., length((q - uSun) * vec2(1.6, 1.))); w *= .968; q += st; } gl_FragColor = vec4(s / 34., 1.); }`,
    { tDepth: depth, tImage: { value: main.texture }, uSun: { value: new THREE.Vector2(0.5, 0.5) } });
  const look = {
    uExposure: { value: o.exposure ?? 1 }, uAo: { value: o.ao?.strength ?? 0 }, uRays: { value: 0 }, uHaze: { value: new THREE.Color(0) }, uHazeAmount: { value: 0 }, uHazeStart: { value: 0 },
    uVignette: { value: o.vignette ?? 0.25 }, uGrain: { value: o.grain ?? 0.03 }, uBlur: { value: 0.5 }, uFocus: { value: 5 }, uAperture: { value: 0 },
    /** Colour of the shadows and of the lights in the final grade. */
    uShade: { value: new THREE.Color(0.97, 1.0, 1.05) }, uShine: { value: new THREE.Color(1.03, 1.0, 0.96) }, uContrast: { value: 1.06 }, uColour: { value: 1.08 },
  };
  const finish = pass(`${DEPTH} uniform sampler2D tImage, tAo, tRays; uniform mat4 uBefore; uniform float uExposure, uAo, uRays, uHazeAmount, uHazeStart, uVignette, uGrain, uBlur, uFocus, uAperture, uTime, uContrast, uColour, uAspect; uniform vec3 uHaze, uShade, uShine;
    vec3 curve(vec3 x) { x = mat3(.59719, .076, .0284, .35458, .90834, .13383, .04823, .01566, .83777) * x; x = (x * (x + .0245786) - .000090537) / (x * (.983729 * x + .432951) + .238081); return clamp(mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602) * x, 0., 1.); }
    void main() { float z = texture2D(tDepth, vUv).r; vec3 p = place(vUv, z); vec3 c;
      if (uAperture > 0.) { float coc = clamp(abs(1. / uFocus - 1. / max(-p.z, .01)) * uAperture, 0., .016); vec3 s = texture2D(tImage, vUv).rgb; float w = 1., a = ign(gl_FragCoord.xy) * 6.283; for (int i = 1; i < 30; i++) { a += 2.39996; float r = sqrt(float(i) / 30.); vec2 q = vUv + vec2(cos(a) / uAspect, sin(a)) * r * .016; float qz = -place(q, texture2D(tDepth, q).r).z; float qc = clamp(abs(1. / uFocus - 1. / qz) * uAperture, 0., .016); if (qz > -p.z) qc = min(qc, coc * 1.3); float k = smoothstep(r * .016 - .002, r * .016 + .001, qc); s += min(texture2D(tImage, q).rgb, vec3(9.)) * k; w += k; } c = s / w; }
      else { vec4 b = uBefore * vec4(p, 1.); vec2 v = (vUv - (b.xy / b.w * .5 + .5)) * uBlur; float l = length(v); v *= min(1., .05 / max(l, .0001)); if (l > .0015) { c = vec3(0.); float j = ign(gl_FragCoord.xy) - .5; for (int i = 0; i < 9; i++) c += texture2D(tImage, vUv - v * ((float(i) + j) / 8. - .5)).rgb; c /= 9.; } else c = texture2D(tImage, vUv).rgb; }
      float far = z > .99999 ? 0. : 1. - exp(-max(length(p) - uHazeStart, 0.) * uHazeAmount);
      c *= mix(1., texture2D(tAo, vUv).r, uAo * (1. - far)); c = mix(c, uHaze, far); c += texture2D(tRays, vUv).rgb * uRays;
      c = curve(c * uExposure); float g = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(g), c, uColour); c = pow(max(c, 0.), vec3(1. / 2.2)); c = (c - .5) * uContrast + .5; c *= mix(uShade, uShine, smoothstep(.12, .85, g));
      vec2 e = vUv - .5; c *= 1. - uVignette * smoothstep(.12, .62, dot(e, e) * 1.5); c += (fract(sin(dot(gl_FragCoord.xy + fract(uTime) * 91., vec2(12.9898, 78.233))) * 43758.5453) - .5) * uGrain; gl_FragColor = vec4(clamp(c, 0., 1.), 1.); }`,
    { tDepth: depth, tImage: { value: main.texture }, tAo: { value: aoB.texture }, tRays: { value: rays.texture }, uUnproject: unproject, uBefore: { value: new THREE.Matrix4() }, uTime: { value: 0 }, uAspect: { value: 1 }, ...look });

  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), finish);
  quad.frustumCulled = false;
  const flat = new THREE.Scene().add(quad);
  const eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const draw = (m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(flat, eye); };

  let ratio = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.6);
  let slow = 0, frames = 0, width = 0, height = 0;
  const seen = new THREE.Matrix4(), now = new THREE.Matrix4(), v = new THREE.Vector3();
  let first = true;
  const resize = () => {
    width = canvas.clientWidth || window.innerWidth;
    height = canvas.clientHeight || window.innerHeight;
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    const w = Math.round(width * ratio), h = Math.round(height * ratio);
    main.setSize(w, h);
    for (const t of [aoA, aoB]) t.setSize(w >> 1, h >> 1);
    rays.setSize(w >> 2, h >> 2);
    bloom?.setSize(w, h);
    for (const m of [occlude, soften]) m.uniforms.uPx.value.set(2 / w, 2 / h);
    finish.uniforms.uAspect.value = width / height;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    first = true;
    o.onResize?.(width, height);
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);

  return {
    renderer, scene, camera, small, resize, look,
    get width() { return width; },
    get height() { return height; },
    /** `sun` is the direction to the sun. With `rays` above zero, light shafts show whenever it is in the picture. */
    render(time: number, dt: number, sun?: THREE.Vector3, power = 0) {
      renderer.setRenderTarget(main);
      renderer.render(scene, camera);
      if (bloom) bloom.render(renderer, null as never, main, dt, false);
      unproject.value.copy(camera.projectionMatrixInverse);
      if (look.uAo.value > 0) { occlude.uniforms.uProj.value = camera.projectionMatrix.elements[5] * 0.5; draw(occlude, aoA); draw(soften, aoB); }
      let on = 0;
      if (sun && power > 0) {
        v.copy(sun).transformDirection(camera.matrixWorldInverse);
        if (v.z < -0.05) {
          v.copy(camera.position).addScaledVector(sun, 100).project(camera);
          shafts.uniforms.uSun.value.set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5);
          on = power * THREE.MathUtils.smoothstep(1.9 - Math.max(Math.abs(v.x), Math.abs(v.y)), 0, 0.8);
          if (on > 0.001) draw(shafts, rays);
        }
      }
      look.uRays.value = on;
      now.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      finish.uniforms.uBefore.value.multiplyMatrices(first ? now : seen, camera.matrixWorld);
      seen.copy(now);
      first = false;
      finish.uniforms.uTime.value = time;
      draw(finish, null);
      frames++;
      if (dt > 0.026) slow++;
      if (frames >= 90) {
        if (slow > 40 && ratio > 0.9) { ratio = Math.max(0.9, ratio - 0.3); resize(); }
        frames = slow = 0;
      }
    },
    dispose() {
      ro.disconnect();
      scene.traverse((x) => {
        const mesh = x as THREE.Mesh;
        mesh.geometry?.dispose();
        for (const m of Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : []) {
          for (const value of Object.values(m)) if (value instanceof THREE.Texture) value.dispose();
          m.dispose();
        }
        if ((x as THREE.Light).isLight) (x as THREE.DirectionalLight).shadow?.dispose?.();
      });
      for (const t of [main, aoA, aoB, rays]) t.dispose();
      for (const m of [occlude, soften, shafts, finish]) m.dispose();
      quad.geometry.dispose();
      bloom?.dispose();
      renderer.dispose();
    },
  };
}
export type RealStage = ReturnType<typeof createRealStage>;
