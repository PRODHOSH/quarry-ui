import * as THREE from "three";
import type { FilmContext } from "@/components/cinema/film";
import { createBeats } from "@/lib/cinema/beats";
import { createReflections } from "@/lib/cinema/clear-stage";
import { clamp, createReel, keys, lerp, smooth } from "@/lib/cinema/reel";
import { createRealStage } from "@/lib/cinema/real-stage";
import { loadTexture } from "@/lib/cinema/stage";
import { ASSETS } from "@/lib/oyane/assets";
import { CUTS } from "@/lib/oyane/data";
import { createCloth } from "./cloth";
import { createShears } from "./shears";

/** A garment picture that hangs in the room: slightly round, moving in the air, with light from the left. */
function createGarment(map: THREE.Texture, height: number) {
  const image = map.image as { width: number; height: number }, width = (height * image.width) / image.height;
  const uniforms = { map: { value: map }, uTime: { value: 0 }, uLit: { value: 1 }, uSway: { value: 0 }, uSeed: { value: Math.random() * 9 }, uFlip: { value: 0 } };
  const vertexShader = `uniform float uTime, uSway, uSeed; varying vec2 vUv; varying float vWave;
    void main() { vUv = uv; vec3 p = position; float low = pow(1. - uv.y, 1.6); float a = sin(uTime * .8 + uSeed + uv.y * 3.4), b = sin(uTime * 1.25 + uSeed * 2. + uv.x * 6. + uv.y * 5.);
      p.x += (a * .022 + uSway) * low; p.z += b * .05 * low - pow(abs(uv.x - .5) * 2., 2.) * .2; vWave = b * low; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`;
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader, alphaToCoverage: true, side: THREE.DoubleSide, fragmentShader: `uniform sampler2D map; uniform float uLit; varying vec2 vUv; varying float vWave;
    void main() { vec4 t = texture2D(map, vUv, -.6); float a = clamp((t.a - .5) / max(fwidth(t.a), .0001) + .5, 0., 1.); if (a < .02) discard; vec3 c = t.rgb * (1. + vWave * .1) * mix(1.12, .8, vUv.x) * mix(.86, 1.06, vUv.y); gl_FragColor = vec4(c * uLit * 1.12, a); }` });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height, 24, 40), material);
  mesh.frustumCulled = false;
  return { mesh, uniforms, width, height };
}

export async function mountOyane({ canvas, track, screen, progress }: FilmContext) {
  let wide = 1, tall = 1;
  let cloths: ReturnType<typeof createCloth>[] = [];
  const stage = createRealStage(canvas, { fov: 30, near: 0.2, far: 40, exposure: 0.95, shadows: false, vignette: 0.3, grain: 0.02, bloom: { strength: 0.12, radius: 0.7, threshold: 0.95 }, onResize: (w, h) => { wide = w; tall = h; fit(); } });
  const { scene, camera, renderer, small, look } = stage;
  look.uBlur.value = 0.35;
  let n = 0;
  const maps = await Promise.all(["slip", "sixty", "halter", "coat", "jacket"].map((f) => loadTexture(`${ASSETS}/${f}.webp`, renderer).then((t) => { progress(++n / 7); return t; })));
  scene.environment = createReflections(renderer, [{ at: [-5, 5, 4], size: [5, 3], power: 7, color: 0xfff1e4 }, { at: [6, -1, 4], size: [2, 6], power: 3, color: 0xffc9c4 }, { at: [1.6, 2.2, 7], size: [1.4, 4], power: 6, color: 0xffffff }], 0x6f686b, 1.3);
  const lamp = new THREE.DirectionalLight(0xfff0e4, 3.4);
  lamp.position.set(-4, 5, 6);
  scene.add(lamp);

  cloths = [
    createCloth({ color: 0x5a0a1c, shine: 0xff9a94, seed: 2.3, at: [0, -0.42], angle: 11, go: [[0.5, 5.4], [-0.9, -5.4]], z: 0 }, small),
    createCloth({ color: 0xb04450, shine: 0xffd6cc, seed: 7.9, at: [0.35, 0], angle: -83, go: [[5.6, -1.7], [-5.6, -1.7]], z: -1.7 }, small),
    createCloth({ color: 0xdcc2a8, shine: 0xfffaf0, chalk: 0x7a1a30, seed: 4.6, at: [0, 0.1], angle: -27, go: [[2.4, 5.2], [-2.2, -5.4]], z: -3.4 }, small),
  ];
  for (const c of cloths) scene.add(c.root);

  // The empty studio behind the last cloth: a rounded wall, a floor and one tall window somewhere to the left.
  const room = new THREE.Mesh(new THREE.PlaneGeometry(40, 20), new THREE.ShaderMaterial({ uniforms: { uFloor: { value: -1.62 } }, vertexShader: "varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: `varying vec3 vP; uniform float uFloor; ${"float box(vec2 p, vec2 b, float s) { vec2 d = abs(p) - b; return smoothstep(s, -s, max(d.x, d.y)); }"}
    void main() { float f = smoothstep(uFloor - .35, uFloor + .5, vP.y); vec3 c = mix(vec3(.17, .065, .075), vec3(.36, .17, .17), f); c *= mix(1.25, .62, smoothstep(-7., 8., vP.x)); vec2 q = vP.xy - vec2(-1.2, .4); q.x -= q.y * .5; float w = 0.; for (int i = 0; i < 3; i++) w += box(q - vec2(float(i) * 1.5 - 1.5, .6), vec2(.62, 1.7), .22); c += vec3(.62, .34, .27) * w * .5 * f; c *= 1. - .35 * exp(-pow((vP.y - uFloor - .06) * 3., 2.)); gl_FragColor = vec4(c, 1.); }` }));
  room.position.z = -6.6;
  scene.add(room);

  const garments = maps.map((m, i) => { const g = createGarment(m, i < 3 ? 2.72 : i === 3 ? 2.45 : 2.0); scene.add(g.mesh); return g; });
  // Reflections in the polished floor are simply the same garments upside down.
  const mirrors = garments.map((g) => { const m = new THREE.Mesh(g.mesh.geometry, new THREE.ShaderMaterial({ uniforms: { ...g.uniforms, uShow: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: (g.mesh.material as THREE.ShaderMaterial).vertexShader, fragmentShader: "uniform sampler2D map; uniform float uShow; varying vec2 vUv; varying float vWave; void main() { vec4 t = textureLod(map, vUv, 2.5); gl_FragColor = vec4(t.rgb * .7, t.a * uShow * .34 * smoothstep(.42, 0., vUv.y)); }" })); m.scale.y = -1; m.frustumCulled = false; scene.add(m); return m; });
  const spots = [[-0.8, 0], [0.86, 0.02], [0, 0.06], [-1.86, 0.1], [1.9, 0.16]] as const; // where they stand in the end

  const shears = createShears();
  scene.add(shears.root);
  function fit() {
    const view = 2 * Math.tan((15 * Math.PI) / 180) * 6.4;
    cloths.forEach((c) => c.size(Math.max(3.4, view * camera.aspect) * 1.26, view * (wide < tall ? 1.95 : 1.34)));
  }
  stage.resize();
  fit();
  progress(1);

  const beats = createBeats(screen);
  const reel = createReel({
    track, ease: 170,
    onFrame(r, dt) {
      const { p, still, time } = r, phone = wide < tall;
      const line = smooth(0.83, 0.94, p);
      let tool = false;
      cloths.forEach((c, i) => {
        const k = CUTS[i], t = clamp((p - k.cut[0]) / (k.cut[1] - k.cut[0]));
        // The shears bite: they glide, close, and glide on.
        const bites = 11, s = t * bites, bite = t >= 1 ? 1 : (Math.floor(s) + smooth(0, 1, s % 1)) / bites;
        const front = c.set(smooth(k.chalk[0], k.chalk[1], p), t <= 0 ? 0 : lerp(t, bite, 0.55), time);
        const near = smooth(k.cut[0] - 0.05, k.cut[0], p), x = t > 0 ? front : c.uniforms.uChalk.value * 0 - c.uniforms.uSize.value.x * 0.62 - 1 + near * 1;
        const w = c.uniforms.uSize.value, end = Math.abs(c.dir.x) * w.x * 0.5 + Math.abs(c.dir.y) * w.y * 0.5 + 1.6;
        if (near > 0 && t < 1 && x < end) {
          tool = true;
          const size = phone ? 0.8 : 1.12;
          shears.root.scale.setScalar(size);
          shears.root.position.set(c.at.x + c.dir.x * (x - 0.42 * size), c.at.y + c.dir.y * (x - 0.42 * size), c.root.position.z + 0.3);
          shears.root.rotation.set(0.16, -0.12, Math.atan2(c.dir.y, c.dir.x) + Math.sin(time * 1.3) * 0.006);
          shears.open(0.25 + 0.75 * Math.pow(Math.cos((s % 1) * Math.PI) * 0.5 + 0.5, 1.4));
          c.uniforms.uTool.value.set(x, 0, 0, 1);
        } else c.uniforms.uTool.value.w = 0;
        c.root.visible &&= i === 0 || p > CUTS[i - 1].cut[0] - 0.02;
      });
      shears.root.visible = tool;

      const base = phone ? 0 : 1.15, z = [-0.85, -2.55, -4.25];
      garments.forEach((g, i) => {
        const [sx, sz] = spots[i], floor = -1.5;
        let x: number, y = 0.02, depth: number, lit = 1;
        if (i < 3) {
          const away = smooth(CUTS[i].leave[0], CUTS[i].leave[1], p), side = i === 1 ? 1 : -1;
          x = lerp(base + side * away * 5.4, sx, line);
          depth = lerp(z[i], -4.25 + sz, i === 2 ? line : smooth(0.8, 0.83, p));
          lit = lerp(0.35, 1, smooth(CUTS[i].cut[0] + 0.02, CUTS[i].cut[1] - 0.03, p));
          g.uniforms.uSway.value = still ? 0 : (away > 0 && away < 1 ? -side * Math.sin(away * Math.PI) * 0.34 : 0) + r.v * 0.25;
          g.mesh.visible = p > CUTS[i].cut[0] && (away < 1 || p > 0.8);
        } else {
          x = lerp(i === 3 ? -6.5 : 6.5, sx, smooth(0.86, 0.96, p));
          depth = -4.25 + sz;
          g.uniforms.uSway.value = still ? 0 : (i === 3 ? -1 : 1) * Math.sin(smooth(0.86, 0.96, p) * Math.PI) * 0.4;
          g.mesh.visible = p > 0.84;
        }
        y = lerp(y, floor + g.height * 0.5 + (i > 2 ? 0.32 : 0.02), line);
        g.mesh.position.set(x, y, depth);
        g.uniforms.uTime.value = time;
        g.uniforms.uLit.value = lit * (i === 0 ? 1.45 : 1.05);
        const m = mirrors[i], show = smooth(0.79, 0.88, p) * (g.mesh.visible ? 1 : 0);
        m.visible = show > 0.01;
        m.position.set(x, floor * 2 - y - 0.08, depth);
        (m.material as THREE.ShaderMaterial).uniforms.uShow.value = show;
        const behind = cloths[i + 1];
        if (i < 2 && behind) { behind.uniforms.tShape.value = maps[i]; behind.uniforms.uShape.value.set(x, y, g.width, g.height); behind.uniforms.uShapeDark.value = g.mesh.visible ? 1 : 0; }
      });

      const back = phone ? 7.9 : 6.3;
      camera.position.set(r.pointer.x * 0.12, -r.pointer.y * 0.07 + keys([[0, 0.05], [0.83, 0], [0.95, 0.1]], p), keys([[0, 4.7], [0.1, back], [0.34, back - 0.5], [0.44, back - 1.7], [0.6, back - 2.2], [0.7, back - 3.4], [0.82, back - 3.7], [0.95, phone ? 4.6 : 4.7], [1, phone ? 4.4 : 4.55]], p));
      camera.lookAt(r.pointer.x * 0.05, keys([[0, 0.02], [0.83, 0], [0.95, -0.1]], p), -8);
      const aside = phone ? 0 : 0.15 * line, drop = phone ? 0.12 * smooth(0.12, 0.3, p) : 0;
      camera.setViewOffset(wide, tall, -aside * wide, drop * tall, wide, tall);
      beats.update(p, still);
      stage.render(time, dt);
    },
  });
  return () => { reel.destroy(); beats.destroy(); stage.dispose(); };
}
