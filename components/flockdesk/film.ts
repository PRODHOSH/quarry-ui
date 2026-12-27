import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { FilmContext } from "@/components/cinema/film";
import { createBeats } from "@/lib/cinema/beats";
import { createRealStage } from "@/lib/cinema/real-stage";
import { clamp, createReel, keys, smooth } from "@/lib/cinema/reel";
import { createSky } from "@/lib/cinema/sky";
import { KINDS, SHEET, spots, TALLEST } from "@/lib/flockdesk/data";
import { createFlock, drawAnswer, drawLabels, drawMessages } from "./flock";

export async function mountFlockdesk({ canvas, track, screen, progress }: FilmContext) {
  let wide = 1, tall = 1;
  const stage = createRealStage(canvas, { fov: 36, near: 0.12, far: 160, exposure: 1.02, ao: { radius: 0.5, strength: 0.8 }, bloom: { strength: 0.08, radius: 0.6, threshold: 2 }, vignette: 0.12, grain: 0.012, onResize: (w, h) => { wide = w; tall = h; } });
  const { scene, camera, renderer, small, look } = stage;
  look.uBlur.value = 0.35; look.uColour.value = 1.14;
  progress(0.2);
  const css = getComputedStyle(screen), font = `${css.getPropertyValue("--font-familjen") || "sans-serif"}`, display = `${css.getPropertyValue("--font-dela") || "sans-serif"}`;
  await Promise.all([document.fonts.load(`700 40px ${font}`), document.fonts.load(`600 40px ${font}`), document.fonts.load(`400 40px ${display}`)]).catch(() => {});
  progress(0.5);

  const sky = createSky(renderer, { small, cover: 0.4, ground: 0xc4e2fa }); scene.add(sky.dome);
  const dir = new THREE.Vector3(-0.55, 0.62, 0.5).normalize();
  const sun = new THREE.DirectionalLight(0xffffff, 3); sun.castShadow = true; sun.shadow.mapSize.setScalar(small ? 2048 : 4096);
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 60 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.012; sun.shadow.radius = 4; sun.position.copy(dir).multiplyScalar(30); sun.target.position.set(0, 3, 0); scene.add(sun, sun.target);

  const sheet = drawMessages(font, renderer), upright = window.innerWidth < window.innerHeight, places = spots(upright), across = upright ? 6 : 10, deep = upright ? 9.6 : 7, flock = createFlock(small ? 4800 : 9000, sheet, places); scene.add(flock.mesh);

  const white = new THREE.MeshStandardMaterial({ color: 0xf6f8fb, roughness: 0.62 });
  const desk = new THREE.Group(); scene.add(desk);
  const top = new THREE.Mesh(new RoundedBoxGeometry(across + 0.8, 0.5, deep + 1, 8, 0.22), white); top.position.y = -0.25; top.receiveShadow = top.castShadow = true; desk.add(top);
  const words = new THREE.Mesh(new THREE.PlaneGeometry(across, deep).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: drawLabels(font, display, places, across, deep), transparent: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false })); words.position.y = 0.004; words.receiveShadow = true; desk.add(words);

  const answers = KINDS.map((_, i) => { const m = new THREE.Mesh(new RoundedBoxGeometry(2.2, 0.05, 1.37, 3, 0.02), [white, white, new THREE.MeshStandardMaterial({ map: drawAnswer(i, font, display), roughness: 0.55 }), white, white, white]); m.castShadow = m.receiveShadow = true; scene.add(m); return m; });

  // A few slips pass close by the camera, so people can read them.
  const near = [[0, 0], [0, 1], [0, 3], [1, 1], [0, 2]].map(([row, col], i) => {
    const g = new THREE.PlaneGeometry(1.6, 1, 16, 1), uv = g.attributes.uv as THREE.BufferAttribute, p = g.attributes.position as THREE.BufferAttribute;
    for (let j = 0; j < uv.count; j++) { uv.setXY(j, (col + uv.getX(j)) / SHEET.cols, 1 - (row + 1 - uv.getY(j)) / SHEET.rows); p.setZ(j, Math.abs(p.getX(j)) * 0.24 + Math.cos(p.getX(j) * 2) * 0.03); }
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: sheet, roughness: 0.8, side: THREE.DoubleSide })); m.castShadow = true; m.userData = { x: [0.75, -0.1, 1.5, 0.55, 0.2][i], y: [0.15, 0.62, -0.35, 0.5, -0.1][i], at: 0.135 + i * 0.043, tilt: [0.12, -0.16, 0.2, -0.1, 0.06][i] }; camera.add(m); return m;
  });
  scene.add(camera);

  const beats = createBeats(screen), aim = new THREE.Vector3();
  //  time, camera x, y, z, look x, y, z, blur
  const shots = [
    [0, -2, 6.2, 25, 0, 8.4, 0, 0], [0.08, -1.5, 6.4, 23, 0, 8.4, 0, 0], [0.17, 0.8, 8.2, 8.5, 0, 8.4, -4, 0.02], [0.33, 2.4, 8.6, 3.5, 0, 8.3, -8, 0.02], [0.42, 1, 9.4, 21, 0, 7.4, 0, 0], [0.52, -3, 8.6, 20, 0, 6.8, 0, 0],
    [0.62, -2.2, 6.4, 14.5, 0, 3.2, 0, 0], [0.74, 1.8, 5.2, 12.6, 0, 1.7, 0, 0], [0.84, 2.6, 5.6, 11.6, 0, 1.3, 0, 0], [0.93, 0.2, 10.9, 9.2, 0, 0, 0.2, 0], [1, 0, 11.1, 9, 0, 0, 0.2, 0],
  ];
  const path = [1, 2, 3, 4, 5, 6, 7].map((i) => shots.map((s) => [s[0], s[i]] as const));
  stage.resize();
  let lit = false;

  const reel = createReel({
    track, ease: 175,
    onFrame(r, dt) {
      const { p, still, time } = r, phone = wide < tall, u = flock.uniforms;
      if (!lit || !still) { sky.uniforms.uWind.value = time * 0.6; sky.update(dir); scene.environment = sky.environment; sun.color.copy(sky.light); sun.intensity = sky.power * 0.86; look.uHaze.value.copy(sky.haze); lit = true; }
      scene.environmentIntensity = 0.95; look.uHazeStart.value = 14; look.uHazeAmount.value = 0.012;

      u.uTime.value = (still ? 4 : time) + p * 9 + 6;
      u.uSort.value = smooth(0.35, 0.47, p); u.uLand.value = clamp((p - 0.52) / 0.24);
      const press = smooth(0.835, 0.9, p); u.uPress.value = press;
      desk.position.y = (1 - smooth(0.46, 0.57, p)) * -14; desk.visible = p > 0.46;

      answers.forEach((m, i) => { const k = smooth(0.775 + i * 0.008, 0.835 + i * 0.008, p), high = (KINDS[i].count / KINDS[0].count) * TALLEST; m.visible = k > 0; m.position.set(places[i][0], high * (1 - press * 0.985) + 0.045 + (1 - k) * 7, places[i][1]); m.rotation.set((1 - k) * 0.7, (1 - k) * (i % 2 ? 0.8 : -0.8), 0); });

      const fit = phone ? 0.46 : 1;
      near.forEach((m) => { const d = m.userData, k = (p - d.at) / 0.11; m.visible = k > 0 && k < 1; const z = -11 + k * 11.2; m.position.set(d.x * fit * (1 + k * 0.4) * (phone ? 0.7 : 1), d.y + Math.sin(time * 1.3 + d.at * 60) * (still ? 0 : 0.05) - (phone ? 0.25 : 0), z); m.rotation.set(Math.sin(time * 1.1 + d.at * 90) * 0.12 * (still ? 0 : 1), -d.tilt * 1.4, d.tilt + Math.sin(time * 0.9 + d.at * 40) * (still ? 0 : 0.06)); m.scale.setScalar(phone ? 0.62 : 0.86); });

      const [x, y, z, lx, ly, lz, blur] = path.map((k) => keys(k, p)), far = phone ? keys([[0, 1.35], [0.17, 1], [0.33, 1], [0.42, 1.55], [0.62, 1.75], [0.84, 1.75], [0.93, 2.05]], p) : 1;
      aim.set(lx, ly, lz); camera.position.set(lx + (x - lx) * far + r.pointer.x * 0.35, ly + (y - ly) * far - r.pointer.y * 0.2, lz + (z - lz) * far); camera.lookAt(aim);
      u.uEye.value.set(camera.position.x, camera.position.y, camera.position.z, keys([[0.1, 0], [0.18, 3.1], [0.34, 3.1], [0.42, 0]], p));
      const aside = phone ? 0 : keys([[0, 0.12], [0.1, 0.12], [0.18, 0.06], [0.34, 0.06], [0.44, 0.1], [0.6, 0.13], [0.84, 0.14], [0.93, 0.19]], p);
      camera.setViewOffset(wide, tall, -aside * wide, (phone ? -0.14 : 0) * tall, wide, tall);
      look.uFocus.value = 5; look.uAperture.value = still ? 0 : blur;
      beats.update(p, still); stage.render(time, dt);
    },
  });
  progress(1);
  return () => { reel.destroy(); beats.destroy(); sky.dispose(); sheet.dispose(); stage.dispose(); };
}
