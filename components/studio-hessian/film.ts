import * as THREE from "three";
import type { FilmContext } from "@/components/cinema/film";
import { createBeats } from "@/lib/cinema/beats";
import { createReflections } from "@/lib/cinema/clear-stage";
import { createRealStage } from "@/lib/cinema/real-stage";
import { createReel, keys, smooth } from "@/lib/cinema/reel";
import { loadTexture } from "@/lib/cinema/stage";
import { ASSETS } from "@/lib/studio-hessian/assets";
import { choice } from "@/lib/studio-hessian/data";
import { createRoom, Z0 } from "./room";

export async function mountStudioHessian({ canvas, track, screen, progress }: FilmContext) {
  let wide = 1, tall = 1;
  const stage = createRealStage(canvas, { fov: 34, near: 0.1, far: 60, exposure: 1.06, ao: { radius: 0.32, strength: 0.95 }, bloom: { strength: 0.16, radius: 0.7, threshold: 1.2 }, vignette: 0.26, grain: 0.018, onResize: (w, h) => { wide = w; tall = h; } });
  const { scene, camera, renderer, small, look } = stage;
  look.uBlur.value = 0.3;
  let n = 0;
  const [linen, marble, boucle] = await Promise.all(["linen", "marble", "boucle"].map((f) => loadTexture(`${ASSETS}/${f}.webp`, renderer, THREE.MirroredRepeatWrapping).then((t) => { progress(++n / 5); return t; })));
  const room = createRoom(renderer, small, { linen, marble, boucle });
  scene.add(room.root);
  progress(0.85);
  scene.environment = createReflections(renderer, [{ at: [-8, 2.6, 0.6], size: [3, 5], power: 9, color: 0xfff2dc }, { at: [3, 6, 7], size: [6, 3], power: 1.6, color: 0xffe9cf }, { at: [-5, 2.2, 7], size: [2.4, 5], power: 7, color: 0xfff4e2 }], 0x7d6a56, 0.75);

  // The studio around the room: one warm sheet of paper that goes dark in the evening.
  const paper = new THREE.Color(0xc9b594), night = new THREE.Color(0x1c1410), back = new THREE.Color();
  scene.background = back;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.28 }));
  ground.position.y = -0.19; ground.receiveShadow = true;
  scene.add(ground);

  const sun = new THREE.DirectionalLight(0xffe2b8, 5);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 2048 : 4096);
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 5.5, bottom: -5, near: 1, far: 26 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.012; sun.shadow.radius = 4;
  const bounce = new THREE.HemisphereLight(0xffeeda, 0x9a6a42, 0.6), lamp = new THREE.PointLight(0xffa350, 0, 7, 1.7), hearth = new THREE.PointLight(0xff7a2a, 0, 6, 1.6);
  lamp.position.copy(room.lampAt); hearth.position.copy(room.fire);
  if (!small) { hearth.castShadow = true; hearth.shadow.mapSize.setScalar(1024); hearth.shadow.bias = -0.003; hearth.shadow.radius = 6; }
  // Light that has already bounced around near the window. It stands in for real global light.
  const glow = new THREE.PointLight(0xffe9cc, 0, 9, 1.3);
  glow.position.set(-2.5, 1.7, -0.1);
  scene.add(glow);
  scene.add(sun, sun.target, bounce, lamp, hearth);
  const day = new THREE.Color(0xffe6c4), late = new THREE.Color(0xff8a48);

  // Dusty light in the window: a few thin sheets that follow the direction of the sun.
  const beamMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uTime: { value: 0 }, uOn: { value: 0 } }, vertexShader: "varying vec2 vUv; varying vec3 vP; void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }", fragmentShader: `varying vec2 vUv; varying vec3 vP; uniform float uTime, uOn; float h(vec3 p) { p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); } float n(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y), mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }
    void main() { float d = n(vP * 2.2 + vec3(uTime * .06, uTime * .04, 0.)) * .7 + n(vP * 6. - uTime * .05) * .3; float bar = smoothstep(.0, .04, abs(vUv.y - .33)) * smoothstep(.0, .04, abs(vUv.y - .66)); gl_FragColor = vec4(vec3(1., .76, .46) * d * bar * smoothstep(1., .1, vUv.x) * smoothstep(0., .1, vUv.y) * smoothstep(1., .9, vUv.y) * .05 * uOn, 1.); }` });
  const beams = new THREE.Group();
  for (let i = 0; i < 9; i++) { const g = new THREE.PlaneGeometry(1, 1); g.setAttribute("position", new THREE.Float32BufferAttribute([-3.1, 2.72, 0, 1.0, 0.0, -0.75, -3.1, 0.32, 0, -1.6, 0.0, -0.28].flatMap((v) => v), 3)); const m = new THREE.Mesh(g, beamMat); m.position.z = -1.05 + i * 0.21; beams.add(m); }
  scene.add(beams);

  const target = { sofa: new THREE.Color(choice.get().sofa), tile: new THREE.Color(choice.get().tile) };
  room.sofaDye.value.copy(target.sofa); room.tileDye.value.copy(target.tile);
  const off = choice.watch(() => { target.sofa.set(choice.get().sofa); target.tile.set(choice.get().tile); });

  const beats = createBeats(screen);
  const aim = new THREE.Vector3();
  //  time, camera x, y, z, look x, y, z, blur
  const shots = [
    [0, -1.5, 1.35, 3.3, 0.15, 0.1, -0.5, 0.04], [0.08, -1.3, 1.6, 3.9, 0.1, 0.1, -0.5, 0.03], [0.2, 0.8, 3.0, 6.2, 0, 0.1, -0.2, 0.0], [0.3, 1.5, 2.3, 7.4, 0, 1.1, -0.4, 0], [0.38, 0.6, 1.6, 3.4, 1.0, 1.3, -2.2, 0.0],
    [0.5, 0.1, 1.45, 2.1, 1.15, 1.35, -2.3, 0.035], [0.56, -0.2, 1.5, 3.6, 0.4, 1.1, -2.2, 0.0], [0.64, 0.55, 1.45, 3.7, -0.5, 0.85, -1.9, 0.02], [0.72, 0.9, 1.6, 4.6, -0.2, 0.95, -1.4, 0], [0.84, 0.35, 1.42, 5.1, -0.05, 1.18, -1.4, 0], [0.95, 0.1, 1.38, 4.7, -0.05, 1.2, -1.6, 0], [1, 0.1, 1.38, 4.6, -0.05, 1.2, -1.6, 0],
  ];
  const path = [1, 2, 3, 4, 5, 6, 7].map((i) => shots.map((s) => [s[0], s[i]] as const));
  stage.resize();

  const reel = createReel({
    track, ease: 170,
    onFrame(r, dt) {
      const { p, still, time } = r, phone = wide < tall;
      const up = smooth(0.22, 0.31, p), evening = smooth(0.8, 0.93, p);
      room.update(keys([[0, 0.3], [0.04, 0.33], [0.2, 1]], p), up, smooth(0.345, 0.5, p) * 0.4 + keys([[0.345, 0], [0.5, 0.6]], p), keys([[0.53, 0], [0.8, 1]], p), evening, time);
      const mix = 1 - Math.exp(-dt * 5);
      room.sofaDye.value.lerp(target.sofa, mix); room.tileDye.value.lerp(target.tile, mix);

      sun.position.set(-6.4, 6.2 - evening * 2.4 - smooth(0.3, 0.6, p) * 0.9, 1.9 + smooth(0, 0.6, p) * 0.4).multiplyScalar(1.4);
      sun.color.copy(day).lerp(late, smooth(0.6, 0.9, p));
      sun.intensity = 6.6 * (1 - evening * 0.94);
      bounce.intensity = 0.62 + up * 0.75 - evening * 1.05;
      glow.intensity = up * 7 * (1 - evening);
      scene.environmentIntensity = 0.66 - evening * 0.42;
      const flick = still ? 1 : 1 + Math.sin(time * 11) * 0.05 + Math.sin(time * 27 + 1) * 0.04;
      lamp.intensity = smooth(0.35, 0.65, evening) * 7.5; hearth.intensity = smooth(0.25, 0.8, evening) * 11 * flick;
      back.copy(paper).lerp(night, evening);
      (ground.material as THREE.ShadowMaterial).opacity = 0.28 * (1 - evening);
      beamMat.uniforms.uTime.value = time; beamMat.uniforms.uOn.value = smooth(0.9, 1, up) * (1 - evening); beams.visible = beamMat.uniforms.uOn.value > 0.01;

      const [x, y, z, lx, ly, lz, blur] = path.map((k) => keys(k, p));
      const far = phone ? 1.32 : 1;
      aim.set(phone ? lx * 0.6 : lx, ly, lz);
      camera.position.set(aim.x + (x - aim.x) * far + r.pointer.x * 0.16, aim.y + (y - aim.y) * far - r.pointer.y * 0.08, aim.z + (z - aim.z) * far);
      camera.lookAt(aim);
      const aside = phone ? 0 : keys([[0, 0.14], [0.08, 0.14], [0.2, 0.1], [0.3, 0], [0.42, 0.14], [0.52, 0.14], [0.6, -0.02], [0.84, 0]], p);
      camera.setViewOffset(wide, tall, -aside * wide, (phone ? keys([[0, -0.02], [0.2, 0.08], [1, 0.1]], p) : 0) * tall, wide, tall);
      look.uFocus.value = p < 0.3 ? camera.position.distanceTo(aim) : Math.abs(camera.position.z - (p < 0.56 ? Z0 + 0.42 : aim.z));
      look.uAperture.value = still ? 0 : blur;
      look.uVignette.value = 0.2 + evening * 0.12;
      beats.update(p, still);
      stage.render(time, dt);
    },
  });
  progress(1);
  return () => { off(); reel.destroy(); beats.destroy(); room.dispose(); stage.dispose(); };
}
