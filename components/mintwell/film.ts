import * as THREE from "three";
import type { FilmContext } from "@/components/cinema/film";
import { createBeats } from "@/lib/cinema/beats";
import { createDepthWalk, type DepthWalk, type Plate } from "@/lib/cinema/depth-walk";
import { clamp, createReel, keys, lerp, smooth, windowed } from "@/lib/cinema/reel";
import { createStage } from "@/lib/cinema/stage";
import { ASSETS } from "@/lib/mintwell/assets";
import { FLOOR, createStudio, createTeeth, type Teeth } from "./teeth";

const ROOM: Plate[] = [{ image: `${ASSETS}/room.webp`, depth: `${ASSETS}/room.bin`, scale: 0.5666, horizon: 0.5 }];

/** Film times at which the picture changes. */
const OPEN = 0.13, CLOSE = 0.44, ARCH = 0.5, WHITE = 0.845;

const SKY = [0x7fb0f5, 0xbcd8fb].map((c) => new THREE.Color(c));
const MILK = new THREE.Color(0xfff6e2);
const BUTTER = [0xf8cf5e, 0xfde6a0].map((c) => new THREE.Color(c));

/** One colour with a soft pool of light in it, or a flat cover for the cut to the clinic. */
function createBackdrop(transparent = false) {
  const material = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, transparent,
    uniforms: { uLow: { value: new THREE.Color() }, uHigh: { value: new THREE.Color() }, uAt: { value: new THREE.Vector2(0.5, 0.5) }, uAlpha: { value: 1 }, uAspect: { value: 1 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 1.0, 1.0); }`,
    fragmentShader: `uniform vec3 uLow, uHigh; uniform vec2 uAt; uniform float uAlpha, uAspect; varying vec2 vUv;
      void main(){ vec2 d = (vUv - uAt) * vec2(uAspect, 1.0); gl_FragColor = vec4(mix(uHigh, uLow, smoothstep(0.0, 1.05, length(d))), uAlpha); }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  return { mesh, u: material.uniforms };
}

export async function mountMintwell({ canvas, track, screen, progress }: FilmContext) {
  const set: { walk?: DepthWalk; teeth?: Teeth } = {};
  let inRoom = false;
  const cover = createBackdrop(true);
  const coverScene = new THREE.Scene();
  coverScene.add(cover.mesh);
  cover.u.uLow.value.set(0xfffdf8);
  cover.u.uHigh.value.set(0xfffdf8);
  cover.u.uAlpha.value = 0;

  const stage = createStage(canvas, {
    fov: 30, near: 0.1, far: 80, background: 0x7fb0f5, vignette: 0, grain: 0.018,
    onResize: () => set.walk?.fit(),
    draw: () => {
      if (inRoom) set.walk?.draw();
      else stage.renderer.render(scene, camera);
      if (cover.u.uAlpha.value > 0.001) { stage.renderer.autoClear = false; stage.renderer.render(coverScene, camera); stage.renderer.autoClear = true; }
    },
  });
  const { renderer } = stage;
  renderer.localClippingEnabled = true;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 80);
  const back = createBackdrop();
  scene.add(back.mesh);
  scene.environment = createStudio(renderer);
  const rig = new THREE.Group();
  const sun = new THREE.DirectionalLight(0xfff6ea, 1.2);
  sun.position.set(-7, 10, 7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 7;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 34 });
  rig.add(sun, sun.target);
  scene.add(rig);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ color: 0x9a5a10, opacity: 0 }));
  floor.position.y = FLOOR;
  floor.receiveShadow = true;
  scene.add(floor);

  const count = [0, 0];
  const report = () => progress((count[0] + count[1]) / 2);
  const [walk, teeth] = await Promise.all([
    createDepthWalk(stage, ROOM, (v) => { count[0] = v; report(); }),
    createTeeth(renderer).then((t) => { count[1] = 1; report(); return t; }),
  ]);
  set.walk = walk;
  set.teeth = teeth;
  scene.add(teeth.root);
  teeth.root.updateMatrixWorld(true);
  stage.resize();

  const beats = createBeats(screen);
  const month = screen.querySelector<HTMLElement>("[data-month]");
  const dial = screen.querySelector<HTMLElement>("[data-dial]");
  const target = new THREE.Vector3();
  const spot = new THREE.Vector3();
  const colour = new THREE.Color();
  // Blue to yellow by way of milk white, because the straight road between them is grey.
  const blend = (a: THREE.Color, b: THREE.Color, t: number) => (t < 0.5 ? colour.copy(a).lerp(MILK, t * 2) : colour.copy(MILK).lerp(b, t * 2 - 1));
  const face = teeth.seat.rotation.y;
  let shown = 0;

  const reel = createReel({
    track,
    onFrame(r, dt) {
      const p = r.p;
      const tall = stage.width / stage.height < 0.9;
      const time = r.still ? 0 : r.time;
      inRoom = p > WHITE;

      if (inRoom) {
        const k = smooth(WHITE, 1, p);
        walk.move(lerp(0.0, 0.72, k), { x: r.pointer.x * 0.05, y: -r.pointer.y * 0.03, yaw: -r.pointer.x * 0.015, pitch: -r.pointer.y * 0.008 });
      } else {
        const open = smooth(OPEN, OPEN + 0.075, p) * (1 - smooth(CLOSE, CLOSE + 0.045, p));
        const grow = smooth(ARCH - 0.01, ARCH + 0.09, p);
        const work = smooth(0.635, 0.755, p);
        teeth.update({
          open, grow, crooked: 1 - work, time,
          // Out of the way of the words while we look closely.
          aside: tall ? open * 3 : 2.6 * smooth(0.205, 0.24, p) * (1 - smooth(CLOSE - 0.012, CLOSE + 0.012, p)),
          tray: smooth(0.605, 0.64, p) * (1 - smooth(0.765, 0.79, p)),
        });
        const turns = keys([[0, -0.62], [OPEN - 0.01, Math.PI * 2 + 0.0], [CLOSE + 0.04, Math.PI * 2], [ARCH + 0.02, Math.PI * 2]], p);
        teeth.spin.rotation.set(0, turns + windowed(p, -1, -0.5, 0.02, 0.07) * Math.sin(time * 0.4) * 0.16, 0);
        teeth.seat.position.y = windowed(p, -1, -0.5, 0.05, OPEN) * Math.sin(time * 0.8) * 0.05;

        // Camera: what it looks at, from which side, how high and how far.
        const near = tall ? 1.42 : 1;
        const layer = (x: number, y: number) => teeth.at(x, y, 0);
        const shots: [number, THREE.Vector3, number, number, number][] = [
          [0, spot.clone().copy(teeth.at(tall ? 0 : -1.55, tall ? -1.05 : -0.42, 0)), face, 0.16, 8.6 * near],
          [OPEN, teeth.at(0, tall ? -0.9 : -0.45, 0), face, 0.2, 8.2 * near],
          [0.205, teeth.at(tall ? 1.32 : 0, tall ? -0.9 : -0.45, 0), face, 0.02, 8.0 * near],
          [0.245, layer(tall ? 1.55 : 0.72, tall ? 0.28 : 0.72), face, 0.02, 3.4 * near],
          [0.295, layer(tall ? 1.55 : 0.72, tall ? 0.28 : 0.72), face, 0.02, 3.3 * near],
          [0.33, layer(tall ? 0.95 : 0.42, tall ? -0.65 : -0.32), face, 0.02, 3.3 * near],
          [0.37, layer(tall ? 0.95 : 0.42, tall ? -0.65 : -0.32), face, 0.02, 3.2 * near],
          [0.395, layer(tall ? 1.32 : 0.7, tall ? -0.28 : 0.06), face, 0.02, 2.7 * near],
          [CLOSE, layer(tall ? 1.32 : 0.7, tall ? -0.28 : 0.06), face, 0.02, 2.6 * near],
          [ARCH - 0.01, teeth.at(0, -0.2, 0), face, 0.25, 7.5 * near],
          [0.6, spot.set(tall ? 0 : -3.1, tall ? -2.6 : 0, 3.4), 0.28, 0.72, 25 * (tall ? 1.95 : 1)],
          [0.76, new THREE.Vector3(tall ? 0 : -3.4, tall ? -2.4 : 0, 4.0), -0.2, 0.62, 24 * (tall ? 1.95 : 1)],
          [0.8, new THREE.Vector3(0, 0.5, 6.6), 0, 0.18, 12],
          [WHITE, new THREE.Vector3(-0.49, 0.62, 7.2), 0, 0.05, 1.35],
        ];
        let i = 0;
        while (i < shots.length - 2 && p > shots[i + 1][0]) i++;
        const [t0, a, th0, el0, d0] = shots[i];
        const [t1, b, th1, el1, d1] = shots[i + 1];
        const k = smooth(t0, t1, p);
        target.lerpVectors(a, b, k);
        const theta = lerp(th0, th1, k) + r.pointer.x * 0.07;
        const lift = lerp(el0, el1, k) - r.pointer.y * 0.04;
        const far = Math.exp(lerp(Math.log(d0), Math.log(d1), k));
        camera.position.set(target.x + Math.sin(theta) * Math.cos(lift) * far, target.y + Math.sin(lift) * far, target.z + Math.cos(theta) * Math.cos(lift) * far);
        camera.lookAt(target);
        camera.aspect = stage.width / stage.height;
        camera.updateProjectionMatrix();

        // The lamps turn with the camera, so the teeth are always lit like a product photo.
        rig.position.set(lerp(teeth.seat.position.x, 0, grow), 0, lerp(teeth.seat.position.z, 3.6, grow));
        rig.rotation.y = theta;
        scene.environmentRotation.y = theta;
        const warm = smooth(ARCH - 0.02, ARCH + 0.07, p);
        back.u.uLow.value.copy(blend(SKY[0], BUTTER[0], warm));
        back.u.uHigh.value.copy(blend(SKY[1], BUTTER[1], warm));
        back.u.uAt.value.set(lerp(0.68, 0.36, warm), 0.6);
        back.u.uAspect.value = camera.aspect;
        floor.material.opacity = 0.34 * smooth(ARCH, ARCH + 0.06, p) * (1 - smooth(0.79, 0.83, p));
      }
      cover.u.uAlpha.value = smooth(WHITE - 0.022, WHITE - 0.003, p) * (1 - smooth(WHITE + 0.004, WHITE + 0.045, p));

      const now = Math.round(smooth(0.635, 0.755, p) * 9);
      if (now !== shown) { shown = now; if (month) month.textContent = String(now); }
      dial?.style.setProperty("--along", String(clamp(smooth(0.635, 0.755, p))));
      beats.update(p, r.still);
      stage.render(r.time, dt);
    },
  });
  return () => { reel.destroy(); beats.destroy(); scene.environment?.dispose(); stage.dispose(); };
}
