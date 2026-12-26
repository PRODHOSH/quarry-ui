import * as THREE from "three";
import { clamp, lerp, smooth } from "@/lib/cinema/reel";
import { loadTexture, type Stage } from "@/lib/cinema/stage";
import { PLATES, TABLE } from "@/lib/tizzone/data";

/** Paints a word the way a sign painter would, large enough to stay sharp when it fills the screen. */
function paint(word: string, colour: string, family: string) {
  const size = 420;
  const canvas = document.createElement("canvas");
  const c = canvas.getContext("2d")!;
  c.font = `400 ${size}px ${family}`;
  const width = Math.ceil(c.measureText(word).width);
  canvas.width = width + 120;
  canvas.height = Math.round(size * 1.5);
  c.font = `400 ${size}px ${family}`;
  c.textBaseline = "alphabetic";
  c.fillStyle = colour;
  c.fillText(word, 60, size * 1.08);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return { t, ratio: canvas.width / canvas.height };
}

/** A long table seen from above. The cloth changes colour from plate to plate, and every plate turns as it goes by. */
export async function createTable(stage: Stage, family: string) {
  const textures = await Promise.all(PLATES.map((p) => loadTexture(p.image, stage.renderer)));
  textures.forEach((t) => { t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);

  const cloth = new THREE.Mesh(
    new THREE.PlaneGeometry(90, 40).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      uniforms: { uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() }, uSplit: { value: 0 }, uX: { value: 0 } },
      vertexShader: `varying vec3 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform vec3 uA, uB; uniform float uSplit, uX; varying vec3 vP;
        float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
        void main(){
          // The next colour is a second cloth laid over the first, with a slightly wavy hem.
          float hem = vP.x - uSplit + sin(vP.z * 1.1) * 0.07 + (noise(vec2(vP.z * 0.9, 2.0)) - 0.5) * 0.12;
          float on = smoothstep(-0.006, 0.006, hem);
          vec3 c = mix(uA, uB, on);
          c *= 1.0 - (1.0 - on) * 0.34 * exp(hem * 5.0);
          float fold = noise(vP.xz * vec2(0.35, 0.22) + 7.0) * 0.6 + noise(vP.xz * vec2(1.1, 0.5)) * 0.25;
          c *= 0.90 + fold * 0.22;
          float weave = sin(vP.x * 420.0) * sin(vP.z * 420.0);
          c *= 1.0 + weave * 0.018;
          float light = 1.10 - 0.055 * length(vP.xz - vec2(uX - 1.6, -1.4));
          gl_FragColor = vec4(c * clamp(light, 0.55, 1.12), 1.0);
        }`,
    }),
  );
  scene.add(cloth);

  const disc = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  const plates = PLATES.map((plate, i) => {
    const group = new THREE.Group();
    const { t, ratio } = paint(plate.word, TABLE[plate.cloth].ink, family);
    const word = new THREE.Mesh(
      new THREE.PlaneGeometry(ratio, 1).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }),
    );
    word.renderOrder = 1;
    const shadow = new THREE.Mesh(disc, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uLift: { value: 0 } },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position * 1.7, 1.0); }`,
      fragmentShader: `uniform float uLift; varying vec2 vUv; void main(){ float r = length(vUv - 0.5) * 3.4; float soft = 0.10 + uLift * 0.45; float a = smoothstep(1.0 + soft, 0.96 - soft, r); gl_FragColor = vec4(0.10, 0.02, 0.0, a * mix(0.62, 0.26, uLift)); }`,
    }));
    shadow.renderOrder = 2;
    const food = new THREE.Mesh(disc, new THREE.MeshBasicMaterial({ map: textures[i], transparent: true, depthWrite: false }));
    food.renderOrder = 3;
    group.add(word, shadow, food);
    scene.add(group);
    return { group, word, shadow, food, ratio };
  });

  let aspect = 1.6;
  let view = 3;
  /** Space between two plates. A plate is two units wide, and the next one always waits just off screen. */
  let gap = 6;
  const cloths = PLATES.map((p) => new THREE.Color(TABLE[p.cloth].cloth));

  return {
    scene, camera,
    fit(width: number, height: number) {
      aspect = width / height;
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      // Height of table in view. On tall screens the plate is sized by width instead.
      view = aspect > 1 ? 3.2 : 2.28 / aspect;
      const wide = view * aspect;
      gap = wide + 0.9;
      for (const p of plates) {
        const h = Math.min(1.62, (wide * 0.93) / p.ratio);
        p.word.scale.set(h, 1, h);
        p.word.position.set(0, 0.004, aspect > 1 ? -0.86 : -1.36 - h * 0.1);
      }
    },
    /** `at` is which plate is in the middle (2.5 is halfway between the third and the fourth). `close` is 1 when the first plate fills the screen. */
    update(at: number, close: number, pointer: { x: number; y: number }, time: number) {
      const x = at * gap;
      const distance = (view / 2 / Math.tan((camera.fov * Math.PI) / 360)) * lerp(1, 0.4, close);
      const drift = aspect > 1 ? 0.32 : -0.16;
      const cz = lerp(drift - 0.32, 0, close);
      camera.position.set(x + pointer.x * 0.28, distance, cz + 0.62 * (1 - close) + pointer.y * 0.2);
      camera.lookAt(x, 0, cz);
      plates.forEach((p, i) => {
        p.group.position.x = i * gap;
        const off = at - i;
        const near = clamp(1 - Math.abs(off));
        // Plates come down onto the cloth as they arrive, and are lifted off again as they leave.
        const lift = i === 0 && off <= 0 ? close * 0.4 : 1 - smooth(0.12, 0.72, near);
        p.food.position.set(0, 0.03 + lift * 0.9, drift);
        p.food.rotation.y = -off * 1.9 + Math.sin(time * 0.25 + i) * 0.015;
        p.shadow.position.set(0.05 + lift * 0.42, 0.012, drift + 0.07 + lift * 0.46);
        p.shadow.material.uniforms.uLift.value = lift;
        p.word.position.x = off * -1.05;
        p.group.visible = Math.abs(off) < 1.6;
      });
      const i = clamp(Math.floor(at), 0, PLATES.length - 1);
      const u = cloth.material.uniforms;
      u.uA.value.copy(cloths[i]);
      u.uB.value.copy(cloths[Math.min(i + 1, cloths.length - 1)]);
      u.uSplit.value = i + 1 < cloths.length ? (i + 0.5) * gap : 1e3;
      u.uX.value = x;
    },
  };
}
