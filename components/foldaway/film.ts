import * as THREE from "three";
import type { FilmContext } from "@/components/cinema/film";
import { createBeats } from "@/lib/cinema/beats";
import { createReflections } from "@/lib/cinema/clear-stage";
import { createRealStage } from "@/lib/cinema/real-stage";
import { clamp, createReel, keys, smooth } from "@/lib/cinema/reel";
import { loadTexture } from "@/lib/cinema/stage";
import { ASSETS } from "@/lib/foldaway/assets";
import { TURNS } from "@/lib/foldaway/data";
import { createBook } from "./book";

export async function mountFoldaway({ canvas, track, screen, progress }: FilmContext) {
  let wide = 1, tall = 1;
  const stage = createRealStage(canvas, { fov: 26, near: 0.5, far: 70, exposure: 0.92, ao: { radius: 0.4, strength: 0.75 }, bloom: { strength: 0.1, radius: 0.6, threshold: 1.1 }, vignette: 0.2, grain: 0.015, onResize: (w, h) => { wide = w; tall = h; } });
  const { scene, camera, renderer, small, look } = stage;
  look.uBlur.value = 0.3; look.uColour.value = 1.14;
  let n = 0;
  const [island, mountain, desert] = await Promise.all((["island", "mountain", "desert"] as const).map((f) => loadTexture(`${ASSETS}/${f}.webp`, renderer).then((t) => { progress(++n / 5); return t; })));
  const book = createBook(renderer, small, { island, mountain, desert });
  scene.add(book.root);
  scene.environment = createReflections(renderer, [{ at: [-6, 7, 4], size: [7, 6], power: 4, color: 0xfff6e8 }, { at: [7, 4, 2], size: [4, 6], power: 1.4, color: 0xd8ecff }], 0xb9b4a8, 0.8);
  progress(0.9);

  // One long sheet of paper is both table and sky. Its colour changes with every spread.
  const curve = new THREE.CatmullRomCurve3([[0, 14], [0, 2], [0, -5], [0.3, -8], [2.2, -11], [8, -13], [24, -13.5]].map(([y, z]) => new THREE.Vector3(0, y - 0.345, z)));
  const ground = new THREE.PlaneGeometry(80, 1, 1, 60), gp = ground.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < gp.count; i++) { const q = curve.getPointAt(Math.floor(i / 2) / 60); gp.setXYZ(i, gp.getX(i), q.y, q.z); }
  ground.computeVertexNormals();
  const sweep = new THREE.MeshStandardMaterial({ roughness: 1, side: THREE.DoubleSide });
  const floor = new THREE.Mesh(ground, sweep);
  floor.receiveShadow = true;
  scene.add(floor);
  const skies = [0x8fcfd0, 0xd9b9b4, 0x1c2350].map((c) => new THREE.Color(c));

  const sun = new THREE.DirectionalLight(0xffffff, 4);
  sun.position.set(-6, 9, 6.5);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 2048 : 4096);
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -7, near: 2, far: 26 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.012; sun.shadow.radius = 5;
  scene.add(sun);
  const suns = [0xfff0d6, 0xffe0cc, 0x8f9dff].map((c) => new THREE.Color(c));
  // The lamps of the market stall, and one small warm light in the old town.
  const lamps = [[2.35, 0.95, 0.35], [2.9, 1.2, -0.05], [-1.6, 0.9, -0.9]].map(([x, y, z], i) => { const l = new THREE.PointLight(0xffa04a, 0, 5, 1.8); l.position.set(x, y, z); if (!i && !small) { l.castShadow = true; l.shadow.mapSize.setScalar(1024); l.shadow.bias = -0.004; l.shadow.radius = 5; } scene.add(l); return l; });
  // Paper stars on threads for the last page.
  const star = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.035 : 0.09, a = (i / 10) * Math.PI * 2 + Math.PI / 2; star[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r); }
  const gold = new THREE.MeshStandardMaterial({ color: 0xf7c548, emissive: 0xf7b030, emissiveIntensity: 0, roughness: 0.8, side: THREE.DoubleSide }), starShape = new THREE.ShapeGeometry(star), thread = new THREE.MeshBasicMaterial({ color: 0x8c92c8, transparent: true });
  const stars = Array.from({ length: 26 }, (_, i) => { const g = new THREE.Group(), s = new THREE.Mesh(starShape, gold), l = new THREE.Mesh(new THREE.PlaneGeometry(0.006, 9).translate(0, 4.5, 0), thread); g.add(s, l); g.position.set(((i * 0.618) % 1) * 13 - 6.5, 2.6 + ((i * 0.377) % 1) * 2.6, -5.4 + ((i * 0.71) % 1) * 3); s.scale.setScalar(0.8 + ((i * 0.53) % 1) * 1.2); scene.add(g); return { g, y: g.position.y }; });

  const beats = createBeats(screen);
  const from = new THREE.Vector3(), aim = new THREE.Vector3();
  //  time, camera x, y, z, look x, y, z, blur
  const shots = [
    [0, -0.6, 4.7, 15.4, 0, 0.95, -0.4, 0.03], [0.05, -0.6, 4.6, 15.2, 0, 0.95, -0.4, 0.03], [0.14, -2.6, 1.35, 7.4, -1.2, 1.15, -0.6, 0.075], [0.21, -1.7, 1.25, 7.0, -0.9, 1.15, -0.6, 0.075],
    [0.27, 0.6, 4.4, 13, 0, 1.2, -0.3, 0.03], [0.35, 1.4, 4.0, 13.2, 0, 1.2, -0.3, 0.03], [0.43, 0.6, 1.5, 8.6, -0.75, 1.5, -0.8, 0.07], [0.51, -0.2, 1.6, 8.2, -0.95, 1.5, -0.8, 0.07],
    [0.57, -0.4, 4.6, 13, 0, 1.2, -0.3, 0.03], [0.65, -1.2, 4.2, 13.2, 0, 1.2, -0.3, 0.03], [0.74, 0.6, 1.15, 7.3, 1.15, 1.05, -0.6, 0.08], [0.83, 1.9, 1.15, 6.6, 1.35, 1.05, -0.6, 0.08], [0.94, 0.4, 3.0, 14.4, 0, 1.35, -0.6, 0.028], [1, 0.4, 3.1, 14.8, 0, 1.35, -0.6, 0.028],
  ];
  const path = [1, 2, 3, 4, 5, 6, 7].map((i) => shots.map((s) => [s[0], s[i]] as const));
  stage.resize();

  const reel = createReel({
    track, ease: 170,
    onFrame(r, dt) {
      const { p, still, time } = r, phone = wide < tall;
      const a = clamp((p - TURNS[0][0]) / (TURNS[0][1] - TURNS[0][0])), b = clamp((p - TURNS[1][0]) / (TURNS[1][1] - TURNS[1][0]));
      const turn = (v: number) => smooth(0, 1, v) * 0.5 + v * 0.5;
      book.update([turn(a), turn(b)], time, still);
      const one = smooth(0.2, 0.9, a), two = smooth(0.25, 1, b);
      sweep.color.copy(skies[0]).lerp(skies[1], one).lerp(skies[2], two);
      sun.color.copy(suns[0]).lerp(suns[1], one).lerp(suns[2], two);
      sun.intensity = 4 - one * 0.5 - two * 2.6;
      scene.environmentIntensity = 0.62 - two * 0.42;
      const flick = still ? 1 : 1 + Math.sin(time * 9) * 0.03 + Math.sin(time * 23) * 0.02;
      lamps.forEach((l, i) => { l.intensity = two * [7.5, 4, 5][i] * flick; });
      gold.emissiveIntensity = two * 0.9; thread.opacity = two * 0.5;
      stars.forEach((s, i) => { s.g.visible = two > 0.01; s.g.position.y = s.y + (1 - two) * 5; s.g.rotation.y = still ? 0 : Math.sin(time * 0.5 + i) * 0.7; });

      const [x, y, z, lx, ly, lz, blur] = path.map((k) => keys(k, p)), fit = phone ? 1.62 - smooth(4, 13, 21 - z) * 0.32 : 1;
      aim.set(lx, ly, lz);
      from.set(x + r.pointer.x * 0.45, y - r.pointer.y * 0.25, z).sub(aim).multiplyScalar(fit).add(aim);
      camera.position.copy(from);
      camera.lookAt(aim);
      const aside = phone ? 0 : keys([[0, 0.15], [0.05, 0.15], [0.14, 0.12], [0.27, 0], [0.35, 0], [0.43, 0.13], [0.57, 0], [0.65, 0], [0.74, 0.1], [0.94, 0.14]], p);
      camera.setViewOffset(wide, tall, -aside * wide, (phone ? keys([[0, -0.07], [0.05, -0.07], [0.14, 0.12], [1, 0.12]], p) : -0.02) * tall, wide, tall);
      look.uFocus.value = camera.position.distanceTo(aim);
      look.uAperture.value = still ? 0 : blur;
      look.uVignette.value = 0.18 + two * 0.2;
      beats.update(p, still);
      stage.render(time, dt);
    },
  });
  progress(1);
  return () => { reel.destroy(); beats.destroy(); book.dispose(); stage.dispose(); };
}
