import * as THREE from "three";

type ClearOptions = {
  fov?: number;
  near?: number;
  far?: number;
  tone?: THREE.ToneMapping;
  exposure?: number;
  /** Turns on soft shadow maps. */
  shadows?: boolean;
  /** Runs after every resize, with the canvas size in CSS pixels. */
  onResize?: (width: number, height: number) => void;
};

/**
 * A stage with a see-through background. The page shows behind the 3D, so real HTML type can stand behind an
 * object and catch its shadow. No post processing, which also makes it the lightest stage.
 */
export function createClearStage(canvas: HTMLCanvasElement, options: ClearOptions = {}) {
  const small = Math.min(window.innerWidth, window.innerHeight) < 700;
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = options.tone ?? THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = options.exposure ?? 1;
  renderer.shadowMap.enabled = options.shadows ?? false;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(options.fov ?? 35, 1, options.near ?? 0.05, options.far ?? 100);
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
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    options.onResize?.(width, height);
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);

  return {
    renderer, scene, camera, small, resize,
    get width() { return width; },
    get height() { return height; },
    render(dt: number) {
      renderer.render(scene, camera);
      // Lowers the sharpness only when a machine is slow for a while, never for a single hiccup.
      frames++;
      if (dt > 0.026) slow++;
      if (frames >= 90) {
        if (slow > 45 && ratio > 1) { ratio = Math.max(1, ratio - 0.35); resize(); }
        frames = slow = 0;
      }
    },
    dispose() {
      ro.disconnect();
      scene.environment?.dispose();
      scene.traverse((o) => {
        const mesh = o as THREE.Mesh;
        mesh.geometry?.dispose();
        const mats = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
        for (const m of mats) {
          for (const value of Object.values(m)) if (value instanceof THREE.Texture) value.dispose();
          m.dispose();
        }
        if ((o as THREE.Light).isLight) (o as THREE.DirectionalLight).shadow?.dispose?.();
      });
      renderer.dispose();
    },
  };
}
export type ClearStage = ReturnType<typeof createClearStage>;

/** One soft box for shiny things to reflect: position, size, brightness and colour. */
export type SoftBox = { at: [number, number, number]; size: [number, number]; power: number; color?: THREE.ColorRepresentation };

/** Builds reflections from a few soft boxes in a dark (or coloured) room. Metal only looks like metal when it has something to reflect. */
export function createReflections(renderer: THREE.WebGLRenderer, boxes: SoftBox[], room: THREE.ColorRepresentation = 0x111111, roomPower = 1) {
  const scene = new THREE.Scene();
  const shell = new THREE.Mesh(new THREE.SphereGeometry(20, 24, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(room).multiplyScalar(roomPower), side: THREE.BackSide }));
  scene.add(shell);
  for (const b of boxes) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(...b.size), new THREE.MeshBasicMaterial({ color: new THREE.Color(b.color ?? 0xffffff).multiplyScalar(b.power), side: THREE.DoubleSide }));
    m.position.set(...b.at);
    m.lookAt(0, 0, 0);
    scene.add(m);
  }
  const pmrem = new THREE.PMREMGenerator(renderer);
  const map = pmrem.fromScene(scene, 0.02).texture;
  pmrem.dispose();
  scene.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); (m.material as THREE.Material)?.dispose(); });
  return map;
}
