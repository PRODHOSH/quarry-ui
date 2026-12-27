import * as THREE from "three";
import { ADDS, PLATES, type Plate } from "@/lib/grunthaus/data";

const SLEEVE = 0.655; // where the sleeve starts, in metres from the middle
const HUB = 0.03;

/** The side view of a bumper plate, turned into a solid. */
function plateShape(p: Plate) {
  const { size: r, thick: t } = p;
  const h = t / 2;
  const big = r > 0.2;
  const pts = [
    [0.0255, -h], [0.05, -h], [0.053, -h + 0.004], [r * 0.4, -h + 0.004], [r * 0.43, -h + 0.0095], [r * 0.8, -h + 0.0095], [r * 0.83, -h + 0.001],
    [r - 0.008, -h + 0.001], [r - 0.002, -h + 0.004], [r, -h + 0.01], [r, h - 0.01], [r - 0.002, h - 0.004], [r - 0.008, h - 0.001], [r * 0.83, h - 0.001],
    [r * 0.8, h - 0.0095], [r * 0.43, h - 0.0095], [r * 0.4, h - 0.004], [0.053, h - 0.004], [0.05, h], [0.0255, h], [0.0255, -h],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const g = new THREE.LatheGeometry(pts, big ? 96 : 64);
  g.rotateZ(-Math.PI / 2); // the hole now looks along the bar
  return g;
}

/** Raised rubber lettering, painted on a ring that sits on the outer face. */
function plateFace(p: Plate, family: string) {
  const s = 1024;
  const c = document.createElement("canvas");
  c.width = c.height = s;
  const x = c.getContext("2d")!;
  const m = s / 2;
  x.fillStyle = p.color;
  x.fillRect(0, 0, s, s);
  x.fillStyle = p.ink;
  x.textAlign = "center";
  x.textBaseline = "middle";
  const ring = (text: string, radius: number, size: number, from: number) => {
    x.font = `900 ${size}px ${family}`;
    const widths = [...text].map((l) => x.measureText(l).width);
    const total = widths.reduce((a, b) => a + b, 0) / radius;
    let a = from - total / 2;
    [...text].forEach((l, i) => {
      a += widths[i] / radius / 2;
      x.save(); x.translate(m + Math.sin(a) * radius, m - Math.cos(a) * radius); x.rotate(a); x.fillText(l, 0, 0); x.restore();
      a += widths[i] / radius / 2;
    });
  };
  const small = p.size < 0.2;
  ring("GRUNTHAUS", s * 0.315, small ? 92 : 104, 0);
  ring(`${p.kg} KG`, s * 0.315, small ? 92 : 118, Math.PI);
  // Chalk fingerprints and scuffs, so nothing looks new.
  for (let i = 0; i < 420; i++) {
    const a = Math.random() * 6.283, d = m * (0.35 + Math.random() * 0.63);
    x.fillStyle = `rgba(255,255,248,${Math.random() * 0.055})`;
    x.beginPath(); x.ellipse(m + Math.cos(a) * d, m + Math.sin(a) * d, 4 + Math.random() * 34, 2 + Math.random() * 7, a + 1.4, 0, 7); x.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Diamond knurling as a bump, so the grip sparkles when the light moves. */
function knurl() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const x = c.getContext("2d")!;
  x.fillStyle = "#000"; x.fillRect(0, 0, 64, 64);
  x.strokeStyle = "#fff"; x.lineWidth = 9;
  for (const [a, b] of [[-64, 0], [0, 64], [64, 128]]) { x.beginPath(); x.moveTo(a, 0); x.lineTo(b + 0, 64); x.stroke(); x.beginPath(); x.moveTo(b, 0); x.lineTo(a, 64); x.stroke(); }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

export type Barbell = ReturnType<typeof createBarbell>;

/** The bar, its plates, and the way a loaded bar bends. */
export function createBarbell(family: string) {
  const root = new THREE.Group();
  const flex = { value: 0 };
  // The shaft bends in the shader. Everything hanging on it asks bendAt() for the same curve.
  const bend = (m: THREE.Material) => {
    m.onBeforeCompile = (s) => {
      s.uniforms.uFlex = flex;
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float uFlex;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nfloat q = abs(transformed.x); transformed.y -= uFlex * q * q;");
    };
    return m;
  };
  const steel = new THREE.MeshStandardMaterial({ color: 0xc9ccd0, metalness: 1, roughness: 0.27 });
  const bump = knurl();
  bump.repeat.set(9, 60);
  const grip = new THREE.MeshStandardMaterial({ color: 0xb9bdc2, metalness: 1, roughness: 0.38, bumpMap: bump, bumpScale: 1.6 });
  const tube = (r: number, a: number, b: number, m: THREE.Material, seg = 1) => {
    const g = new THREE.CylinderGeometry(r, r, b - a, 40, seg);
    g.rotateZ(Math.PI / 2);
    g.translate((a + b) / 2, 0, 0);
    const mesh = new THREE.Mesh(g, m);
    mesh.castShadow = true;
    return mesh;
  };
  root.add(tube(0.0142, -SLEEVE, SLEEVE, bend(steel.clone()), 60));
  for (const [a, b] of [[-0.6, -0.42], [-0.4, -0.14], [-0.06, 0.06], [0.14, 0.4], [0.42, 0.6]]) root.add(tube(0.0146, a, b, bend(grip), 12));

  const ends = [-1, 1].map((side) => {
    const g = new THREE.Group();
    const collar = tube(0.036, 0, 0.028, steel);
    const sleeve = tube(0.0249, 0.02, 0.44, steel);
    const cap = tube(0.0255, 0.438, 0.446, new THREE.MeshStandardMaterial({ color: 0x15150f, roughness: 0.5 }));
    const groove = tube(0.0253, 0.405, 0.41, new THREE.MeshStandardMaterial({ color: 0x55585c, metalness: 1, roughness: 0.4 }));
    g.add(collar, sleeve, cap, groove);
    g.userData.side = side;
    if (side < 0) g.scale.x = -1;
    root.add(g);
    return g;
  });

  const rubber = (p: Plate) => new THREE.MeshStandardMaterial({ color: p.color, roughness: 0.62, metalness: 0 });
  let spot = 0.03;
  const plates = ADDS.map((kg) => {
    const p = PLATES.find((q) => q.kg === kg)!;
    const geo = plateShape(p);
    const face = new THREE.RingGeometry(p.size * 0.43, p.size * 0.8, 96, 1);
    face.rotateY(Math.PI / 2);
    const map = plateFace(p, family);
    const ringMat = new THREE.MeshStandardMaterial({ map, roughness: 0.66 });
    const hubGeo = new THREE.CylinderGeometry(0.047, 0.047, p.thick + 0.001, 48, 1, true);
    hubGeo.rotateZ(Math.PI / 2);
    // Bring the ring's own coordinates back to the painted square.
    const uv = face.attributes.uv as THREE.BufferAttribute;
    const pos = face.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 - (pos.getZ(i) / p.size) * 0.5, 0.5 + (pos.getY(i) / p.size) * 0.5);
    const at = spot + p.thick / 2;
    spot += p.thick + 0.0015;
    const pair = ends.map((end) => {
      const g = new THREE.Group();
      const body = new THREE.Mesh(geo, rubber(p));
      const letters = new THREE.Mesh(face, ringMat);
      letters.position.x = p.thick / 2 - 0.0092;
      const hub = new THREE.Mesh(hubGeo, steel);
      body.castShadow = body.receiveShadow = true;
      letters.receiveShadow = true;
      g.add(body, letters, hub);
      end.add(g);
      return g;
    });
    // The left end is mirrored, so its lettering would read backwards. Flip its ring instead.
    pair[0].children[1].scale.z = -1;
    (pair[0].children[1] as THREE.Mesh).material = Object.assign(ringMat.clone(), { side: THREE.DoubleSide });
    return { p, at, pair };
  });

  return {
    root, plates, ends,
    /** k is how far each end drops in metres. */
    bend(k: number) {
      flex.value = k / (SLEEVE * SLEEVE);
      const slope = Math.atan(2 * flex.value * SLEEVE);
      ends.forEach((e) => {
        const s = e.userData.side as number;
        e.position.set(s * SLEEVE, -k, 0);
        e.rotation.z = -s * slope;
      });
    },
    /** Slides plate i: 0 is far off the end, 1 is home against the collar. */
    load(i: number, t: number, spin: number) {
      const { at, pair } = plates[i];
      pair.forEach((g) => {
        g.visible = t > 0.001;
        g.position.x = at + (1 - t) * 0.95;
        g.rotation.x = spin;
      });
    },
    hub: HUB,
  };
}
