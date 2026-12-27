import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { Pass } from "three/examples/jsm/postprocessing/Pass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";

/** The last step of every frame: speed blur towards a point, a soft vignette and a little film grain. */
const FilmShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uSpeed: { value: 0 },
    uCentre: { value: new THREE.Vector2(0.5, 0.5) },
    uVignette: { value: 0.35 },
    uGrain: { value: 0.035 },
    uFringe: { value: 0 },
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float uTime, uSpeed, uVignette, uGrain, uFringe; uniform vec2 uCentre; varying vec2 vUv;
    float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    void main(){
      vec2 d = vUv - uCentre;
      float r = dot(d, d);
      vec3 c = vec3(0.0);
      float amount = uSpeed * smoothstep(0.0, 0.35, r);
      if (amount > 0.0008) {
        float j = hash(gl_FragCoord.xy + fract(uTime) * 61.0);
        for (int i = 0; i < 12; i++) c += texture2D(tDiffuse, vUv - d * amount * ((float(i) + j) / 12.0)).rgb;
        c /= 12.0;
      } else if (uFringe > 0.0001) {
        vec2 o = d * r * uFringe;
        c = vec3(texture2D(tDiffuse, vUv + o).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - o).b);
      } else c = texture2D(tDiffuse, vUv).rgb;
      c *= 1.0 - uVignette * smoothstep(0.12, 0.62, r);
      c += (hash(gl_FragCoord.xy + fract(uTime * 7.13) * 317.0) - 0.5) * uGrain;
      gl_FragColor = vec4(c, 1.0);
    }`,
};

/** Lets a page draw several scenes in its own order into the same frame. */
class DrawPass extends Pass {
  constructor(private readonly draw: () => void) { super(); this.needsSwap = false; }
  render(renderer: THREE.WebGLRenderer, _write: THREE.WebGLRenderTarget, read: THREE.WebGLRenderTarget) {
    const auto = renderer.autoClear;
    renderer.autoClear = false;
    renderer.setRenderTarget(this.renderToScreen ? null : read);
    renderer.clear();
    this.draw();
    renderer.autoClear = auto;
  }
}

type StageOptions = {
  fov?: number;
  near?: number;
  far?: number;
  background?: THREE.ColorRepresentation;
  bloom?: { strength: number; radius: number; threshold: number };
  vignette?: number;
  grain?: number;
  fringe?: number;
  tone?: THREE.ToneMapping;
  /** Replaces the plain "render the scene" step. */
  draw?: () => void;
  /** Runs after every resize, with the canvas size in CSS pixels. */
  onResize?: (width: number, height: number) => void;
};

/** Renderer, camera and post processing, with a pixel ratio that steps down when a machine cannot keep up. */
export function createStage(canvas: HTMLCanvasElement, options: StageOptions = {}) {
  const small = Math.min(window.innerWidth, window.innerHeight) < 700;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  renderer.toneMapping = options.tone ?? THREE.NoToneMapping;
  if (options.background !== undefined) renderer.setClearColor(options.background, 1);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(options.fov ?? 45, 1, options.near ?? 0.05, options.far ?? 200);

  const target = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: small ? 2 : 4 });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(options.draw ? new DrawPass(options.draw) : new RenderPass(scene, camera));
  const bloom = options.bloom
    ? new UnrealBloomPass(new THREE.Vector2(256, 256), options.bloom.strength, options.bloom.radius, options.bloom.threshold)
    : null;
  if (bloom) composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const film = new ShaderPass(FilmShader);
  film.uniforms.uVignette.value = options.vignette ?? 0.35;
  film.uniforms.uGrain.value = options.grain ?? 0.03;
  film.uniforms.uFringe.value = options.fringe ?? 0;
  composer.addPass(film);

  let ratio = Math.min(window.devicePixelRatio || 1, small ? 1.75 : 2);
  let slow = 0;
  let frames = 0;
  let width = 0;
  let height = 0;

  const resize = () => {
    width = canvas.clientWidth || window.innerWidth;
    height = canvas.clientHeight || window.innerHeight;
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    composer.setPixelRatio(ratio);
    composer.setSize(width, height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    options.onResize?.(width, height);
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);

  return {
    renderer, scene, camera, composer, bloom, film: film.uniforms,
    get width() { return width; },
    get height() { return height; },
    resize,
    render(time: number, dt: number) {
      film.uniforms.uTime.value = time;
      composer.render(dt);
      // Judge speed over many frames, so one hiccup while a texture uploads never lowers the quality.
      frames++;
      if (dt > 0.026) slow++;
      if (frames >= 90) {
        if (slow > 45 && ratio > 1) { ratio = Math.max(1, ratio - 0.35); resize(); }
        frames = 0;
        slow = 0;
      }
    },
    dispose() {
      ro.disconnect();
      scene.traverse((o) => {
        const mesh = o as THREE.Mesh;
        mesh.geometry?.dispose();
        const mats = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
        for (const m of mats) {
          for (const value of Object.values(m)) if (value instanceof THREE.Texture) value.dispose();
          if (m instanceof THREE.ShaderMaterial) for (const u of Object.values(m.uniforms)) if (u.value instanceof THREE.Texture) u.value.dispose();
          m.dispose();
        }
      });
      composer.dispose();
      target.dispose();
      renderer.dispose();
    },
  };
}
export type Stage = ReturnType<typeof createStage>;

/** Loads a picture as a sharp, correctly coloured texture. */
export function loadTexture(url: string, renderer: THREE.WebGLRenderer, wrap: THREE.Wrapping = THREE.ClampToEdgeWrapping) {
  return new THREE.TextureLoader().setCrossOrigin("anonymous").loadAsync(url).then((t) => {
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    t.wrapS = t.wrapT = wrap;
    return t;
  });
}
