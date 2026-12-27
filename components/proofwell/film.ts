import * as THREE from "three";
import type { FilmContext } from "@/components/cinema/film";
import { createBeats } from "@/lib/cinema/beats";
import { createReflections } from "@/lib/cinema/clear-stage";
import { createRealStage } from "@/lib/cinema/real-stage";
import { createReel, keys, smooth } from "@/lib/cinema/reel";
import { DRAW } from "@/lib/proofwell/data";
import { createDesk } from "./desk";

export async function mountProofwell({ canvas, track, screen, progress }: FilmContext) {
  let wide = 1, tall = 1, fit = 1;
  const stage = createRealStage(canvas, { fov: 32, near: 0.1, far: 60, exposure: 0.95, ao: { radius: 0.22, strength: 0.8 }, vignette: 0.22, grain: 0.018, onResize: (w, h) => { wide = w; tall = h; fit = Math.max(1, 1.45 / (w / h)); } });
  const { scene, camera, renderer, small, look } = stage;
  progress(0.2);
  await new Promise(requestAnimationFrame);
  const desk = createDesk(renderer, small);
  scene.add(desk.root);
  scene.environment = createReflections(renderer, [{ at: [-7, 6, -5], size: [7, 6], power: 6, color: 0xfff3e0 }, { at: [6, 7, 3], size: [5, 4], power: 1.2, color: 0xcfe0f5 }], 0x8d8677, 0.75);
  scene.environmentIntensity = 0.85;
  // The room behind the desk, far out of focus: a pale wall that is brighter near the window.
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(90, 34), new THREE.ShaderMaterial({ vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: "varying vec2 vUv; void main() { float w = exp(-pow((vUv.x - .4) * 6., 2.)); gl_FragColor = vec4(mix(vec3(.5, .43, .32), vec3(.98, .84, .6), w * .8) * (.72 + .4 * vUv.y), 1.); }" }));
  wall.position.set(0, 12, -20);
  scene.add(wall);
  progress(0.8);

  // Late sun through a window. The bars stand between the light and the desk, so their shadows are real.
  const sun = new THREE.DirectionalLight(0xffdfb4, 4.4);
  sun.position.set(-7, 7.4, -6.2);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 2048 : 4096);
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 7, bottom: -7, near: 1, far: 26 });
  sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.008; sun.shadow.radius = 6;
  scene.add(sun, sun.target);
  const bars = new THREE.Group(), dark = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  for (const [w, h, x, y] of [[0.24, 12, -1.55, 0], [0.24, 12, 1.95, 0], [12, 0.24, 0, 1.7], [12, 0.24, 0, -1.9], [7, 14, 8.4, 0], [7, 14, -8, 0]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), dark); m.position.set(x, y, 0); m.castShadow = true; bars.add(m); }
  bars.position.copy(sun.position).multiplyScalar(0.86);
  bars.lookAt(0, 0, 0);
  dark.side = THREE.DoubleSide;
  scene.add(bars);

  const beats = createBeats(screen);
  const pen = { at: new THREE.Vector3(), lift: 0, busy: 0 };
  const follow = new THREE.Vector3(), aim = new THREE.Vector3(), rest = new THREE.Vector3(1.9, 0.14, 1.95);
  const lean = new THREE.Quaternion(), flat = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.24, -Math.PI / 2 - 0.02)), e = new THREE.Euler();
  stage.resize();

  //  time, turn, height, distance, how much it follows the tip, look x, look z
  const shots = [
    [0, -24, 0.95, 4.2, 1, 0, 0], [0.09, -14, 1.35, 4.6, 0.9, 0, 0], [0.16, 8, 2.4, 5.4, 0.55, 0, -0.5], [0.27, 16, 4.6, 6.2, 0.2, 0, -0.9], [0.38, -6, 3.8, 6.0, 0.35, 0.2, -1], [0.45, -8, 5.8, 5.6, 0.1, 0.1, -0.95],
    [0.54, 14, 2.6, 4.6, 0.45, 0.3, -0.8], [0.6, 8, 5.6, 5.4, 0.12, 0.1, -0.9], [0.68, -6, 3.6, 4.2, 0.4, 0, -0.8], [0.76, -4, 6.2, 5, 0.12, 0.1, -0.8], [0.87, 4, 3.6, 5.2, 0.3, 0, 0.2], [0.95, 0, 9.4, 4.6, 0, 0, -0.15], [1, 0, 9.9, 4.6, 0, 0, -0.15],
  ];
  const [turn, high, dist, chase, lx, lz] = [1, 2, 3, 4, 5, 6].map((n) => shots.map((s) => [s[0], s[n]] as const));

  const reel = createReel({
    track, ease: 170,
    onFrame(r, dt) {
      const { p, still, time } = r;
      desk.draw(p, pen);
      const down = smooth(DRAW.rest[0], DRAW.rest[1], p);
      const hop = pen.lift + smooth(0.06, 0, p) * 0.0 + Math.sin(down * Math.PI) * 1.1;
      // The hand is never still: it leans into the line and trembles a little.
      e.set(0.5 + Math.sin(time * 1.1) * 0.012 + pen.at.z * 0.05, 0, -0.52 - pen.at.x * 0.07 + Math.sin(time * 1.7) * 0.01 + r.v * 0.12);
      lean.setFromEuler(e);
      desk.pencil.quaternion.copy(lean).slerp(flat, down);
      desk.pencil.position.copy(pen.at).lerp(rest, down);
      desk.pencil.position.y = Math.max(0.004, desk.pencil.position.y) + hop;

      if (dt > 0) follow.lerp(pen.at, still ? 1 : 1 - Math.exp(-dt * 5));
      const k = keys(chase, p), t = ((keys(turn, p) + r.pointer.x * 2.4) * Math.PI) / 180, zoom = 1 + (fit - 1) * 0.72;
      aim.set(keys(lx, p) * (1 - k) + follow.x * k, 0.05 + (1 - smooth(0, 0.14, p)) * 0.55, keys(lz, p) * (1 - k) + follow.z * k);
      camera.position.set(aim.x + Math.sin(t) * keys(dist, p) * zoom, keys(high, p) * zoom - r.pointer.y * 0.12, aim.z + Math.cos(t) * keys(dist, p) * zoom);
      camera.lookAt(aim);
      const aside = wide > tall ? keys([[0, 0.14], [0.2, 0.2], [0.95, 0.22], [1, 0.22]], p) : 0, drop = wide > tall ? 0.02 : keys([[0, 0.13], [0.1, 0.1], [0.18, -0.08], [1, -0.08]], p);
      camera.setViewOffset(wide, tall, -aside * wide, -drop * tall, wide, tall);
      look.uFocus.value = camera.position.distanceTo(pen.at) * (1 - smooth(0.88, 0.95, p)) + camera.position.distanceTo(aim) * smooth(0.88, 0.95, p);
      look.uAperture.value = still ? 0 : keys([[0, 0.085], [0.12, 0.07], [0.3, 0.03], [0.85, 0.035], [0.95, 0]], p);
      beats.update(p, still);
      stage.render(time, dt);
    },
  });
  progress(1);
  return () => { reel.destroy(); beats.destroy(); desk.dispose(); stage.dispose(); };
}
