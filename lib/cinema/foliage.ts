import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const random = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

/** A small twig of leaves, drawn once and used on every leaf card. */
function twig() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const x = c.getContext("2d")!;
  const rand = random(77);
  for (let i = 0; i < 34; i++) {
    const a = rand() * 6.28, r = 18 + rand() * 88, s = 17 + rand() * 13;
    x.save();
    x.translate(128 + Math.cos(a) * r, 128 + Math.sin(a) * r);
    x.rotate(a + (rand() - 0.5) * 1.6);
    const v = 150 + rand() * 105;
    x.fillStyle = `rgb(${v * 0.93},${v},${v * 0.8})`;
    x.beginPath(); x.moveTo(-s, 0); x.quadraticCurveTo(-s * 0.1, -s * 0.72, s, 0); x.quadraticCurveTo(-s * 0.1, s * 0.72, -s, 0); x.fill();
    x.strokeStyle = "rgba(60,70,30,.35)"; x.lineWidth = 1.4; x.beginPath(); x.moveTo(-s, 0); x.lineTo(s * 0.9, 0); x.stroke();
    x.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const SWAY = "float sway = sin(uTime * 1.3 + base.x * .9 + base.z * .7) * .6 + sin(uTime * 2.9 + base.x * 2.3) * .4;";

/** Leaves glow when the sun is behind them, because light really passes through a leaf. */
function leafy(m: THREE.MeshStandardMaterial, time: THREE.IUniform, vertex: string) {
  m.onBeforeCompile = (s) => {
    s.uniforms.uTime = time;
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float uTime;").replace("#include <begin_vertex>", `#include <begin_vertex>\n${vertex}`);
    s.fragmentShader = s.fragmentShader.replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
      #if NUM_DIR_LIGHTS > 0
        float thru = pow(clamp(dot(-normalize(vViewPosition), directionalLights[0].direction), 0., 1.), 3.) * .5 + .07;
        reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1.05, 1.1, .45) * directionalLights[0].color * thru * .3;
      #endif`);
  };
  return m;
}

export type TreeSpot = { x: number; y?: number; z: number; size: number; tint?: number };

/** Trees with bark, branches and thousands of leaf cards, drawn in very few calls. */
export function createTrees(spots: TreeSpot[], { cards = 420, seed = 9, time, color = 0x6f8a3c as THREE.ColorRepresentation }: { cards?: number; seed?: number; time: THREE.IUniform; color?: THREE.ColorRepresentation }) {
  const rand = random(seed);
  const group = new THREE.Group();
  const kinds = 3;
  const map = twig();
  const leaf = leafy(new THREE.MeshStandardMaterial({ map, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.72, vertexColors: true, color }), time, `vec3 base = (instanceMatrix * vec4(0., 0., 0., 1.)).xyz; ${SWAY} transformed.xz += sway * .022 * position.y; transformed.y += sin(uTime * 3.7 + position.x * 9. + position.z * 7.) * .006;`);
  leaf.alphaToCoverage = true;
  const bark = new THREE.MeshStandardMaterial({ color: 0x4b3b2c, roughness: 0.95 });
  for (let k = 0; k < kinds; k++) {
    // Crown: a handful of overlapping round masses, with cards near their surface.
    const blobs = Array.from({ length: 9 }, (_, i) => { const a = i * 2.4 + rand(), r = i ? 0.16 + rand() * 0.16 : 0; return { c: new THREE.Vector3(Math.cos(a) * r, 0.62 + (i / 9) * 0.42 + rand() * 0.08, Math.sin(a) * r), r: 0.2 + rand() * 0.1 }; });
    const pos: number[] = [], nor: number[] = [], uv: number[] = [], col: number[] = [], idx: number[] = [];
    const n = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), p = new THREE.Vector3(), q = new THREE.Vector3(), mid = new THREE.Vector3(0, 0.78, 0);
    for (let i = 0; i < cards; i++) {
      const o = blobs[i % blobs.length];
      n.set(rand() - 0.5, rand() - 0.42, rand() - 0.5).normalize();
      p.copy(o.c).addScaledVector(n, o.r * (0.55 + rand() * 0.5));
      a.set(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize();
      b.crossVectors(n, a).normalize(); a.crossVectors(b, n).addScaledVector(n, (rand() - 0.5) * 0.9).normalize();
      const s = 0.062 + rand() * 0.04, at = pos.length / 3;
      const deep = THREE.MathUtils.clamp(p.distanceTo(mid) / 0.42, 0.25, 1), shade = (0.34 + deep * 0.66) * (0.82 + rand() * 0.36), warm = rand();
      for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        q.copy(p).addScaledVector(a, x * s).addScaledVector(b, y * s);
        pos.push(q.x, q.y, q.z); uv.push(x * 0.5 + 0.5, y * 0.5 + 0.5);
        q.sub(mid).normalize().lerp(n, 0.45).normalize(); nor.push(q.x, q.y, q.z);
        col.push(shade * (0.9 + warm * 0.32), shade, shade * (0.86 - warm * 0.2));
      }
      idx.push(at, at + 1, at + 2, at, at + 2, at + 3);
    }
    const crown = new THREE.BufferGeometry();
    crown.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); crown.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    crown.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); crown.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); crown.setIndex(idx);
    const limb = (from: THREE.Vector3, to: THREE.Vector3, r0: number, r1: number) => { const d = to.clone().sub(from), g = new THREE.CylinderGeometry(r1, r0, d.length(), 7).translate(0, d.length() / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); return g.translate(from.x, from.y, from.z); };
    const fork = new THREE.Vector3((rand() - 0.5) * 0.04, 0.42, (rand() - 0.5) * 0.04);
    const wood = mergeGeometries([limb(new THREE.Vector3(), fork, 0.026, 0.018), ...blobs.slice(0, 6).map((o) => limb(fork, o.c, 0.014, 0.004))])!;
    const mine = spots.filter((_, i) => i % kinds === k);
    if (!mine.length) continue;
    const leaves = new THREE.InstancedMesh(crown, leaf, mine.length), trunks = new THREE.InstancedMesh(wood, bark, mine.length);
    const o = new THREE.Object3D(), tint = new THREE.Color();
    mine.forEach((s, i) => { o.position.set(s.x, s.y ?? 0, s.z); o.rotation.y = rand() * 6.28; o.scale.set(s.size * (0.9 + rand() * 0.2), s.size, s.size * (0.9 + rand() * 0.2)); o.updateMatrix(); leaves.setMatrixAt(i, o.matrix); trunks.setMatrixAt(i, o.matrix); leaves.setColorAt(i, tint.setScalar(0.86 + (s.tint ?? rand()) * 0.3)); });
    for (const m of [leaves, trunks]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; group.add(m); }
  }
  return group;
}

/** Real blades of grass over an area. `keep` decides where they grow. */
export function createGrass(count: number, area: [number, number], keep: (x: number, z: number) => boolean, { time, seed = 5, height = 0.1, y = 0, color = 0x7d9440 as THREE.ColorRepresentation }: { time: THREE.IUniform; seed?: number; height?: number; y?: number; color?: THREE.ColorRepresentation }) {
  const rand = random(seed);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([-0.05, 0, 0, 0.05, 0, 0, -0.036, 0.5, 0.05, 0.036, 0.5, 0.05, 0, 1, 0.2], 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute([0.26, 0.3, 0.2, 0.26, 0.3, 0.2, 0.75, 0.78, 0.6, 0.75, 0.78, 0.6, 1.25, 1.2, 0.9], 3));
  g.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4]);
  const m = leafy(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.8, vertexColors: true, color }), time, `vec3 base = (instanceMatrix * vec4(0., 0., 0., 1.)).xyz; ${SWAY} transformed.xz += sway * .12 * position.y * position.y;`);
  const spots: [number, number][] = [];
  for (let i = 0; i < count * 6 && spots.length < count; i++) { const x = (rand() - 0.5) * area[0], z = (rand() - 0.5) * area[1]; if (keep(x, z)) spots.push([x, z]); }
  const mesh = new THREE.InstancedMesh(g, m, spots.length);
  const o = new THREE.Object3D(), tint = new THREE.Color();
  spots.forEach(([x, z], i) => { const s = height * (0.6 + rand() * 0.8); o.position.set(x, y, z); o.rotation.set((rand() - 0.5) * 0.5, rand() * 6.28, 0); o.scale.set(height * 1.1, s, height); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); mesh.setColorAt(i, tint.setRGB(0.8 + rand() * 0.45, 0.85 + rand() * 0.3, 0.7 + rand() * 0.4)); });
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return mesh;
}
