import * as THREE from "three";
import type { FilmContext } from "@/components/cinema/film";
import { createBeats } from "@/lib/cinema/beats";
import { createReflections } from "@/lib/cinema/clear-stage";
import { createRealStage } from "@/lib/cinema/real-stage";
import { clamp, createReel, keys, smooth } from "@/lib/cinema/reel";
import { loadTexture } from "@/lib/cinema/stage";
import { ASSETS } from "@/lib/nila-raman/assets";
import { STICKERS, THINGS } from "@/lib/nila-raman/data";
import { createLaptop } from "./laptop";

export async function mountNilaRaman({ canvas, track, screen, progress }: FilmContext) {
  let wide = 1, tall = 1;
  const stage = createRealStage(canvas, { fov: 30, near: 0.08, far: 60, exposure: 1.1, ao: { radius: 0.3, strength: 0.85 }, bloom: { strength: 0.12, radius: 0.6, threshold: 1.3 }, vignette: 0.1, grain: 0.012, onResize: (w, h) => { wide = w; tall = h; } });
  const { scene, camera, renderer, small, look } = stage;
  look.uBlur.value = 0.3; look.uColour.value = 1.12;
  let n = 0;
  const load = (f: string) => loadTexture(`${ASSETS}/${f}.webp`, renderer).then((t) => { progress(++n / 6); return t; });
  const [a, b, ...photos] = await Promise.all(["stickers1", "stickers2", ...THINGS.map((t) => t.id)].map(load));
  const laptop = createLaptop(renderer, small, [a, b], photos); scene.add(laptop.root);

  scene.environment = createReflections(renderer, [{ at: [-4, 7, -4], size: [5, 4], power: 5, color: 0xffffff }, { at: [6, 6, 3], size: [3, 5], power: 4, color: 0xfff0e0 }, { at: [0, 5, 9], size: [6, 3], power: 2.6, color: 0xf1ecff }, { at: [-9, 2, 3], size: [2, 5], power: 3, color: 0xffffff }, { at: [-2, 4, -9], size: [6, 3.4], power: 3.4, color: 0xffffff }], 0xa99bd0, 0.8);
  const paper = new THREE.Color(0xb7a2ee); scene.background = paper;
  look.uHaze.value.copy(paper); look.uHazeStart.value = 7.5; look.uHazeAmount.value = 0.22;
  const ground = new THREE.Mesh(new THREE.CircleGeometry(40, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xb29bec, roughness: 0.95 })); ground.receiveShadow = true; scene.add(ground);
  const sun = new THREE.DirectionalLight(0xfff3e2, 3.1); sun.position.set(-3.6, 7, -2.6); sun.castShadow = true; sun.shadow.mapSize.setScalar(small ? 2048 : 4096); Object.assign(sun.shadow.camera, { left: -4.6, right: 4.6, top: 4.6, bottom: -4.6, near: 1, far: 18 }); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.008; sun.shadow.radius = 5; scene.add(sun);
  // A soft light on each side, so prints and stickers keep their colours from the front and from behind.
  // Each one is only on while the camera stands on its side, or it would glare off the keys.
  const fills = [7, -7].map((z) => { const fill = new THREE.DirectionalLight(0xffffff, 0); fill.position.set(1.5, 3, z); scene.add(fill); return fill; });

  const beats = createBeats(screen), aim = new THREE.Vector3();
  //  time, turn, height angle, distance, look x, y, z. The film starts behind the laptop, walks round to the front, and ends behind it again.
  const shots = [
    [0, 201, 43, 7.0, 0, 0.1, 0], [0.09, 196, 46, 6.6, 0, 0.1, 0], [0.2, 176, 58, 6.0, 0, 0.1, 0], [0.31, 158, 50, 6.0, 0, 0.1, 0], [0.42, 48, 24, 7.0, 0, 0.7, -0.2], [0.52, 8, 9, 5.2, 0, 0.98, -0.8], [0.61, 0, 13, 3.7, 0, 1.1, -1.2],
    [0.7, 6, 13, 7.2, 0, 1.15, 0], [0.82, -14, 13, 7.0, 0, 1.15, 0], [0.94, -157, 17, 6.8, 0, 0.92, -0.6], [1, -163, 17, 6.6, 0, 0.92, -0.6],
  ];
  const path = [1, 2, 3, 4, 5, 6].map((i) => shots.map((s) => [s[0], s[i]] as const));
  stage.resize();

  const reel = createReel({
    track, ease: 170,
    onFrame(r, dt) {
      const { p, still, time } = r, phone = wide < tall;
      const out = smooth(0.61, 0.73, p) * (1 - smooth(0.82, 0.89, p)), open = smooth(0.35, 0.49, p) * 109;
      const spots = phone ? [[-0.1, 2.35, 0.5, 0.12], [0.12, 1.3, 0.95, -0.1], [-0.08, 0.36, 1.75, 0.08]] : [[-1.5, 1.42, 0.75, 0.24], [0.08, 1.86, 0.3, 0], [1.62, 1.3, 0.85, -0.24]];
      laptop.update(keys([[0, 2.0], [0.05, 2.0], [0.31, STICKERS.length + 0.05]], p), open, smooth(0.45, 0.6, p), out, spots, time, still);
      const [turn, high, dist, lx, ly, lz] = path.map((k) => keys(k, p)), far = phone ? keys([[0, 2], [0.2, 2.1], [0.42, 1.8], [0.61, 1.9], [0.7, 1.36], [0.82, 1.36], [0.94, 2]], p) : 1, d = dist * far;
      const t = ((turn + r.pointer.x * 4) * Math.PI) / 180, e = ((high - r.pointer.y * 2) * Math.PI) / 180;
      const side = Math.cos(t); fills[0].intensity = clamp(side) * 1.5; fills[1].intensity = clamp(-side * 2 - 1) * smooth(0.86, 0.94, p) * 1.6;
      aim.set(lx, ly, lz); camera.position.set(lx + Math.sin(t) * Math.cos(e) * d, ly + Math.sin(e) * d, lz + Math.cos(t) * Math.cos(e) * d); camera.lookAt(aim);
      const aside = phone ? 0 : keys([[0, 0.17], [0.1, 0.17], [0.31, 0.15], [0.42, 0.14], [0.52, 0.17], [0.61, 0.17], [0.7, 0.13], [0.82, 0.13], [0.94, 0.17]], p);
      camera.setViewOffset(wide, tall, -aside * wide, (phone ? -0.13 : 0) * tall, wide, tall);
      look.uHazeStart.value = d + 1.5; look.uFocus.value = d; look.uAperture.value = 0;
      beats.update(p, still); stage.render(time, dt);
    },
  });
  progress(1);
  return () => { reel.destroy(); beats.destroy(); laptop.dispose(); stage.dispose(); };
}
