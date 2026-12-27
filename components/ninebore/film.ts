import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { FilmContext } from "@/components/cinema/film";
import { createBeats } from "@/lib/cinema/beats";
import { createReflections } from "@/lib/cinema/clear-stage";
import { createRealStage } from "@/lib/cinema/real-stage";
import { clamp, createReel, keys, lerp, smooth } from "@/lib/cinema/reel";
import { boxUV, createSurfaces } from "@/lib/cinema/surfaces";
import { JOB, READINGS } from "@/lib/ninebore/data";
import { BORES, createCutter, createFinished, createPart, createProbe, createTarget, PH, PX, PY, roughPath } from "./part";

const SAND = { size: 512, bump: 0.3, code: `float high(vec2 u) { return .5 + (noise(u * 220., 220.) - .5) * .5 + (fbm(u * 20., 20., 4) - .5) * .3; } vec3 tint(vec2 u, float h) { return vec3(.95 + (fbm(u * 8., 8., 4) - .5) * .12); } float rough(vec2 u, float h) { return .5 + .14 * fbm(u * 30., 30., 3); }` };

export async function mountNinebore({ canvas, track, screen, progress }: FilmContext) {
  let wide = 1, tall = 1;
  const stage = createRealStage(canvas, { fov: 28, near: 0.1, far: 80, exposure: 0.98, ao: { radius: 0.24, strength: 0.8 }, bloom: { strength: 0.1, radius: 0.5, threshold: 1.6 }, vignette: 0.18, grain: 0.014, onResize: (w, h) => { wide = w; tall = h; } });
  const { scene, camera, renderer, small, look } = stage;
  look.uBlur.value = 0.35; look.uColour.value = 1.12;
  progress(0.15);
  await new Promise(requestAnimationFrame);
  const tex = createTarget(1024);
  progress(0.4);
  await new Promise(requestAnimationFrame);

  // Bright studio with black cards: metal only looks like metal when it has something dark to reflect.
  scene.environment = createReflections(renderer, [
    { at: [0, 9, 1], size: [6, 1.6], power: 5, color: 0xffffff },
    // Three tall windows behind the part, with gaps. The top faces mirror them, and they sweep past as the camera turns.
    { at: [-7.5, 4.6, -6], size: [3, 4.4], power: 4.2, color: 0xf3f7ff }, { at: [0.5, 5, -9], size: [3.4, 4], power: 3.6, color: 0xffffff }, { at: [8, 4.4, -5], size: [2.6, 4.6], power: 4, color: 0xffeadb },
    // Low strips in front for the walls.
    { at: [-5, 1.6, 8], size: [1.6, 4], power: 5, color: 0xffffff }, { at: [3.5, 1.2, 9], size: [2.2, 3], power: 3, color: 0xfff1e6 }, { at: [10, 1.4, 3], size: [1.4, 4], power: 4, color: 0xffffff }, { at: [0, -2.5, 6], size: [9, 1.4], power: 1.6, color: 0xff7a40 },
  ], 0x5f666b, 0.62);
  scene.environmentIntensity = 1.15;
  const back = new THREE.Color(0xd5d9d8);
  scene.background = back;
  look.uHaze.value.copy(back); look.uHazeStart.value = 13; look.uHazeAmount.value = 0.03;

  const surfaces = createSurfaces(renderer, small), sand = surfaces.make(SAND);
  const orange = new THREE.MeshPhysicalMaterial({ ...sand, color: 0xf04a10, roughness: 1, metalness: 0.25, clearcoat: 0.15 }), grey = new THREE.MeshStandardMaterial({ ...sand, color: 0xb9bebd, roughness: 1, metalness: 0 }), steel = new THREE.MeshStandardMaterial({ ...sand, color: 0x8d9296, roughness: 0.9, metalness: 1 }), dark = new THREE.MeshStandardMaterial({ color: 0x1c2024, roughness: 0.45, metalness: 0.6 });
  const add = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, to: THREE.Object3D = scene) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; to.add(o); return o; };

  const bench = new THREE.Group(); scene.add(bench);
  add(boxUV(new THREE.BoxGeometry(60, 0.2, 40), 3), grey, 0, -0.62, 0, bench).castShadow = false;
  const plate = add(boxUV(new RoundedBoxGeometry(5.2, 0.34, 3.9, 5, 0.05), 1.4), orange, 0, -0.19, 0, bench);
  for (const [x, z] of [[-2.35, -1.7], [2.35, -1.7], [-2.35, 1.7], [2.35, 1.7]]) { add(new THREE.CylinderGeometry(0.11, 0.11, 0.09, 40), dark, x, 0.01, z, bench); add(new THREE.CylinderGeometry(0.052, 0.052, 0.02, 6), steel, x, 0.052, z, bench); }
  for (let i = 0; i < 5; i++) for (const z of [-1.7, 1.7]) add(new THREE.CylinderGeometry(0.045, 0.045, 0.012, 28), dark, -1.6 + i * 0.8, -0.016, z, bench);
  for (const s of [-1, 1]) add(boxUV(new RoundedBoxGeometry(0.26, 0.24, 2.1, 4, 0.03), 1), steel, s * (PX + 0.17), 0.1, 0, bench);

  const part = createPart(tex, small ? 600 : 720);
  const metal = new THREE.Mesh(part.geometry, part.material);
  metal.customDepthMaterial = part.depth; metal.castShadow = metal.receiveShadow = true; metal.frustumCulled = false;
  const hold = new THREE.Group(); hold.add(metal); scene.add(hold);
  // The full tray at the end: the same part, lighter geometry, many times.
  const polished = new THREE.MeshPhysicalMaterial({ color: 0xd9dcde, metalness: 1, roughness: 0.24 }), done = new THREE.Mesh(createFinished(), polished); done.castShadow = done.receiveShadow = true; hold.add(done);
  polished.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vAt; varying float vUp;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvAt = position; vUp = normal.y;");
    // The fine rings the last pass leaves on every flat face.
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vAt; varying float vUp; uniform mat3 normalMatrix;").replace("#include <normal_fragment_maps>", "float turned = length(vAt.xz); float seen = 1. - smoothstep(.2, 1.4, fwidth(turned) * 420.); normal = normalize(normal + normalMatrix * vec3(vAt.x, 0., vAt.z) / max(turned, .01) * cos(turned * 420.) * .035 * seen * step(.9, vUp));");
  };
  const COLS = 7, ROWS = 7, tray = new THREE.InstancedMesh(createFinished(small ? 14 : 28), new THREE.MeshPhysicalMaterial({ color: 0xd9dcde, metalness: 1, roughness: 0.26 }), COLS * ROWS - 1);
  tray.castShadow = !small; tray.receiveShadow = true; tray.frustumCulled = false; scene.add(tray);
  const pads = new THREE.InstancedMesh(boxUV(new RoundedBoxGeometry(4.7, 0.14, 3.5, 3, 0.05), 1.4), orange, COLS * ROWS - 1); pads.receiveShadow = true; pads.frustumCulled = false; scene.add(pads);
  const o = new THREE.Object3D(); let n = 0;
  const slots: [number, number, number][] = []; for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) if (i !== 3 || j !== 4) slots.push([(i - 3) * 5, (j - 4) * 3.8, Math.hypot(i - 3, (j - 4) * 0.8)]);

  const { root: cutter, spin } = createCutter(), probe = createProbe(); scene.add(cutter, probe);

  const sun = new THREE.DirectionalLight(0xffffff, 3.2); sun.position.set(-5, 9, 4.5); sun.castShadow = true; sun.shadow.mapSize.setScalar(small ? 2048 : 4096);
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 26 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.01; sun.shadow.radius = 5; scene.add(sun, sun.target);

  // Chips: small curled ribbons that fly off the cutter and fall. They live on their own clock, so they never freeze.
  const CHIPS = small ? 260 : 620, curl = new THREE.PlaneGeometry(0.11, 0.028, 10, 1), cp = curl.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < cp.count; i++) { const a = cp.getX(i) * 34; cp.setXYZ(i, Math.sin(a) * 0.022, cp.getY(i) + a * 0.004, Math.cos(a) * 0.022); } curl.computeVertexNormals();
  const chips = new THREE.InstancedMesh(curl, new THREE.MeshStandardMaterial({ color: 0xe6e8ea, metalness: 1, roughness: 0.22, side: THREE.DoubleSide }), CHIPS); chips.castShadow = !small; chips.frustumCulled = false; scene.add(chips);
  const bits = Array.from({ length: CHIPS }, (_, i) => ({ born: -9, life: 0.5 + ((i * 0.618) % 1) * 0.7, p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Vector3(((i * 0.37) % 1) * 20 - 10, ((i * 0.71) % 1) * 20 - 10, ((i * 0.13) % 1) * 20 - 10), s: 0.6 + ((i * 0.29) % 1) * 1.1 }));
  // Coolant mist around the tip.
  const MIST = small ? 50 : 110, fog = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: { value: 0 }, uOn: { value: 0 } }, vertexShader: "uniform float uTime; varying vec2 vUv; varying float vA; float h(float n) { return fract(sin(n * 91.7) * 43758.5); } void main() { float i = float(gl_InstanceID); float t = fract(uTime * (.7 + h(i) * .5) + h(i + 3.)); float a = h(i + 7.) * 6.283; vec3 d = vec3(cos(a), .25 + h(i + 5.) * .9, sin(a)); vec4 m = viewMatrix * modelMatrix * vec4(d * (.12 + t * (.5 + h(i + 1.) * .6)) + vec3(0., t * .1 - t * t * .3, 0.), 1.); vA = (1. - t) * smoothstep(0., .1, t); vUv = uv - .5; m.xy += position.xy * (.05 + t * .42); gl_Position = projectionMatrix * m; }", fragmentShader: "varying vec2 vUv; varying float vA; uniform float uOn; void main() { float d = smoothstep(.5, 0., length(vUv)); gl_FragColor = vec4(vec3(.95, .98, 1.), d * d * vA * .13 * uOn); }" }), MIST); fog.frustumCulled = false; scene.add(fog);

  const beats = createBeats(screen), read = screen.querySelector<HTMLElement>("[data-read]"), which = screen.querySelector<HTMLElement>("[data-which]");
  const tip = new THREE.Vector3(0, 1, 0), before = new THREE.Vector3(), aim = new THREE.Vector3(), follow = new THREE.Vector3(); let shown = -1;
  //  time, turn, height angle, distance, follow the tool, look x, y, z, blur
  const shots = [
    [0, -34, 24, 9.4, 0, 0, 0.45, 0, 0.0], [0.08, -30, 25, 9.0, 0, 0, 0.45, 0, 0.0], [0.15, -48, 15, 4.6, 0.85, 0, 0.4, 0, 0.03], [0.26, -14, 17, 4.9, 0.7, 0, 0.35, 0, 0.03], [0.35, 24, 38, 7.4, 0.15, 0, 0.3, 0, 0.0], [0.43, 34, 30, 7.0, 0.1, 0, 0.3, 0, 0.0],
    [0.49, 52, 16, 3.4, 0.6, 0, 0.35, 0, 0.035], [0.58, 20, 22, 4.4, 0.3, 0, 0.3, 0, 0.02], [0.645, 6, 40, 6.2, 0.2, 0, 0.3, 0, 0.0], [0.76, -16, 34, 5.8, 0.15, 0, 0.3, 0, 0.0], [0.86, -6, 12, 7.6, 0, 0, 1.75, 0, 0.0], [0.97, -24, 27, 17.5, 0, 0, 0.2, -2.2, 0.0], [1, -26, 27, 18, 0, 0, 0.2, -2.2, 0.0],
  ];
  const path = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => shots.map((s) => [s[0], s[i]] as const));
  stage.resize();

  const reel = createReel({
    track, ease: 180,
    onFrame(r, dt) {
      const { p, still, time } = r, phone = wide < tall;
      const rough = clamp((p - JOB.rough[0]) / (JOB.rough[1] - JOB.rough[0])), fine = clamp((p - JOB.fine[0]) / (JOB.fine[1] - JOB.fine[0])), gauge = clamp((p - JOB.probe[0]) / (JOB.probe[1] - JOB.probe[0])), lift = smooth(...JOB.lift, p), spread = clamp((p - JOB.tray[0]) / (JOB.tray[1] - JOB.tray[0]));
      part.uniforms.uRough.value = rough; part.uniforms.uFine.value = fine;
      const free = p > JOB.lift[0] ? 1 : 0; part.uniforms.uFree.value = free;
      done.visible = p > JOB.fine[1] + 0.012; metal.visible = !done.visible;

      // The cutter: waits above, works in lanes, comes back smaller in a spiral, leaves.
      before.copy(tip);
      let cutting = 0;
      if (rough < 1) { roughPath(rough, tip); tip.y = tip.y * PH + 0.004; const down = smooth(JOB.rough[0] - 0.035, JOB.rough[0], p); tip.y += (1 - down) * 0.75; tip.x = lerp(-0.5, tip.x, down); tip.z = lerp(0.2, tip.z, down); cutting = rough > 0 ? 1 : 0; }
      else { const a = fine * Math.PI * 2 * 13, q = Math.min(1.45, fine * 1.47), inX = Math.cos(a) * q * PX * 0.72, inZ = Math.sin(a) * q * PY * 0.98, down = smooth(JOB.rough[1], JOB.fine[0], p), up = smooth(JOB.fine[1], JOB.fine[1] + 0.03, p); roughPath(0.9999, tip); tip.set(lerp(tip.x, inX, down), 0, lerp(tip.z, inZ, down)); tip.y = PH * 0.98 + Math.sin(down * Math.PI) * 0.6 + up * 5; cutting = fine > 0 && fine < 1 ? 0.45 : 0; }
      cutter.position.copy(tip); cutter.scale.set(rough < 1 || fine === 0 ? 1 : 0.62, 1, rough < 1 || fine === 0 ? 1 : 0.62);
      cutter.visible = p < JOB.fine[1] + 0.03;
      spin.rotation.y = still ? 0 : -time * (cutting || p < 0.12 ? 34 : 12);
      const moving = clamp(before.distanceTo(tip) / Math.max(dt, 0.001) / 4) * cutting;

      let made = 0;
      bits.forEach((b, i) => {
        const age = time - b.born;
        if (age > b.life && cutting && !still && (moving > 0.05 || (i % 5 === 0)) && made < (moving > 0.05 ? 26 : 2)) { made++; const a = Math.random() * 6.283, s = (0.8 + Math.random() * 2.6) * (cutting < 1 ? 0.6 : 1); b.born = time; b.p.set(tip.x + Math.cos(a) * 0.2, tip.y + 0.03, tip.z + Math.sin(a) * 0.2); b.v.set(Math.cos(a) * s, 0.8 + Math.random() * 2.4, Math.sin(a) * s); }
        const t = time - b.born;
        if (t < 0 || t > b.life) o.scale.setScalar(0); else { o.position.set(b.p.x + b.v.x * t, Math.max(0.0, b.p.y + b.v.y * t - 4.6 * t * t), b.p.z + b.v.z * t); o.rotation.set(b.r.x * t, b.r.y * t, b.r.z * t); o.scale.setScalar(b.s * Math.min(1, (b.life - t) * 6) * (cutting < 1 ? 0.5 : 1)); }
        o.updateMatrix(); chips.setMatrixAt(i, o.matrix);
      });
      chips.instanceMatrix.needsUpdate = true;
      fog.position.copy(tip); const f = (fog.material as THREE.ShaderMaterial).uniforms; f.uTime.value = time; f.uOn.value += ((still ? 0 : cutting) - f.uOn.value) * Math.min(1, dt * 6); fog.visible = f.uOn.value > 0.01;

      // The probe dips into each bore and the number on the page follows.
      const g = gauge * 9, i = Math.min(8, Math.floor(g)), u = g - i, [bx, by] = BORES[i], [ax, ay] = BORES[Math.max(0, i - 1)], go = i === 0 ? 1 : smooth(0, 0.45, u);
      probe.visible = p > JOB.probe[0] - 0.035 && p < JOB.probe[1] + 0.035;
      probe.position.set(lerp(ax, bx, go), PH * 0.8 + 0.12 - Math.sin(clamp((u - 0.4) / 0.6) * Math.PI) * 0.32 + (1 - smooth(JOB.probe[0] - 0.035, JOB.probe[0], p)) * 4 + smooth(JOB.probe[1], JOB.probe[1] + 0.035, p) * 4, -lerp(ay, by, go));
      const now = u > 0.55 || gauge >= 1 ? i : i - 1;
      if (now !== shown) { shown = now; if (read) read.textContent = now < 0 ? "00.000" : READINGS[now]; if (which) which.textContent = now < 0 ? "Bore 1 of 9" : `Bore ${now + 1} of 9`; }

      const home = smooth(0, 0.5, spread);
      hold.position.set(0, lift * 1.75 * (1 - home) + home * -0.02, 0);
      hold.rotation.set(Math.sin(lift * Math.PI * 0.5) * 1.05 * (1 - home), lift * Math.PI * 0.9 * (1 - home) + home * Math.PI, 0);
      if (still && lift > 0) hold.rotation.set(0.6 * (1 - home), 0, 0);
      tray.visible = pads.visible = spread > 0;
      if (spread > 0) { n = 0; for (const [x, z, d] of slots) { const k = 1 - Math.pow(1 - clamp((spread * 1.5 - d * 0.16) / 0.45), 3); o.rotation.set((1 - k) * 0.7, 0, 0); o.position.set(x, -0.02 + (1 - k) * 2.6, z); o.scale.setScalar(k < 0.01 ? 0 : 1); o.updateMatrix(); tray.setMatrixAt(n, o.matrix); o.rotation.set(0, 0, 0); o.position.y = -0.09 - (1 - k) * 0.6; o.updateMatrix(); pads.setMatrixAt(n++, o.matrix); } tray.instanceMatrix.needsUpdate = pads.instanceMatrix.needsUpdate = true; }
      plate.position.y = -0.19;
      Object.assign(sun.shadow.camera, spread > 0 ? { left: -17, right: 17, top: 14, bottom: -14, far: 60 } : { left: -6, right: 6, top: 6, bottom: -6, far: 26 });
      sun.position.set(-5, 9, 4.5).multiplyScalar(spread > 0 ? 2.6 : 1); sun.shadow.camera.updateProjectionMatrix();

      const [turn, high, dist, chase, lx, ly, lz, blur] = path.map((k) => keys(k, p)), zoom = phone ? 1.34 : 1;
      follow.lerp(probe.visible ? probe.position : tip, still ? 1 : 1 - Math.exp(-dt * 3.2));
      aim.set(lx + follow.x * chase * 0.8, ly, lz + follow.z * chase * 0.8);
      const a = ((turn + r.pointer.x * 3) * Math.PI) / 180, b = ((high - r.pointer.y * 1.6) * Math.PI) / 180, d = dist * zoom;
      camera.position.set(aim.x + Math.sin(a) * Math.cos(b) * d, aim.y + Math.sin(b) * d, aim.z + Math.cos(a) * Math.cos(b) * d);
      camera.lookAt(aim);
      const aside = phone ? 0 : keys([[0, 0.17], [0.08, 0.17], [0.2, 0.13], [0.43, 0.13], [0.6, 0.12], [0.86, 0.14], [0.95, 0.05]], p);
      camera.setViewOffset(wide, tall, -aside * wide, (phone ? keys([[0, -0.1], [0.08, -0.08], [0.16, 0.1], [1, 0.1]], p) : 0) * tall, wide, tall);
      look.uFocus.value = camera.position.distanceTo(chase > 0.25 ? follow : aim);
      look.uAperture.value = still ? 0 : blur;
      beats.update(p, still);
      stage.render(time, dt);
    },
  });
  progress(1);
  return () => { reel.destroy(); beats.destroy(); surfaces.dispose(); tex.dispose(); stage.dispose(); };
}
