import * as THREE from "three";
import { ASSETS } from "@/lib/mintwell/assets";
import { clamp, lerp, smooth } from "@/lib/cinema/reel";
import { loadTexture } from "@/lib/cinema/stage";

/** Reads one sculpted model: positions, normals with baked soft shadow, and triangles, packed small. */
async function loadModel(name: string) {
  const res = await fetch(`${ASSETS}/${name}.bin`);
  if (!res.ok) throw new Error(`Could not load ${name}.bin`);
  const data = await res.arrayBuffer();
  const [count, indices, wide] = new Uint32Array(data, 0, 3);
  const box = new Float32Array(data, 16, 6);
  const packed = new Uint16Array(data, 40, count * 3);
  const position = new Float32Array(count * 3);
  for (let i = 0; i < position.length; i++) position[i] = lerp(box[i % 3], box[(i % 3) + 3], packed[i] / 65535);
  const start = 40 + Math.ceil((count * 6) / 4) * 4;
  const packedNormals = new Int8Array(data, start, count * 4);
  const normal = new Float32Array(count * 3);
  const shade = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    for (let k = 0; k < 3; k++) normal[i * 3 + k] = packedNormals[i * 4 + k] / 127;
    shade[i] = packedNormals[i * 4 + 3] / 127;
  }
  const from = start + count * 4;
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(position, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(normal, 3));
  g.setAttribute("shade", new THREE.BufferAttribute(shade, 1));
  g.setIndex(new THREE.BufferAttribute(wide === 4 ? new Uint32Array(data, from, indices) : new Uint16Array(data, from, indices), 1));
  return g;
}

/** A photo studio made of soft boxes. It is only ever seen as reflections. */
export function createStudio(renderer: THREE.WebGLRenderer) {
  const room = new THREE.Scene();
  room.background = new THREE.Color(0.50, 0.55, 0.64);
  const panel = (w: number, h: number, x: number, y: number, z: number, light: number, tint = 0xffffff) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(tint).multiplyScalar(light), side: THREE.DoubleSide }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    room.add(m);
  };
  panel(7, 9, -9, 7, 6, 5.2);
  panel(3, 11, 11, 2, 3, 3.2, 0xfff2df);
  panel(12, 5, 0, 12, -2, 2.6);
  panel(9, 6, 2, 3, -12, 2.2, 0xdfeaff);
  panel(20, 20, 0, -11, 0, 0.42, 0xffe6c4);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const map = pmrem.fromScene(room, 0.02).texture;
  pmrem.dispose();
  return map;
}

const NOISE = `
  float hash3(vec3 p){ p = fract(p * vec3(123.34, 456.21, 285.17)); p += dot(p, p.yzx + 45.32); return fract((p.x + p.y) * p.z); }
  float noise3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash3(i), hash3(i + vec3(1,0,0)), f.x), mix(hash3(i + vec3(0,1,0)), hash3(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(hash3(i + vec3(0,0,1)), hash3(i + vec3(1,0,1)), f.x), mix(hash3(i + vec3(0,1,1)), hash3(i + vec3(1,1,1)), f.x), f.y), f.z); }`;

/** Adds baked shade, a painted colour and light that travels through the surface to a physical material. */
function paint(material: THREE.MeshPhysicalMaterial, colour: string, glow: string) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float shade; varying float vShade; varying vec3 vAt;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvShade = shade; vAt = position;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying float vShade; varying vec3 vAt;${NOISE}`)
      .replace("#include <color_fragment>", `#include <color_fragment>\n{ ${colour} }`)
      .replace("#include <aomap_fragment>", `#include <aomap_fragment>
        { float ao = mix(0.30, 1.0, smoothstep(0.10, 0.95, vShade));
          // Shade between teeth is warm, never grey: light bounces around in there.
          vec3 warm = pow(vec3(ao), vec3(0.75, 1.05, 1.15));
          reflectedLight.directDiffuse *= warm; reflectedLight.indirectDiffuse *= warm; reflectedLight.indirectSpecular *= ao; reflectedLight.directSpecular *= ao; }`)
      .replace("#include <opaque_fragment>", `
        float edge = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 2.2);
        ${glow}
        // Roll the highlights off softly so white keeps its shape.
        outgoingLight = mix(outgoingLight, 1.0 - exp(-(outgoingLight - 0.55) / 0.45) * 0.45, step(0.55, outgoingLight));
        #include <opaque_fragment>`);
  };
  // three.js tells programs apart by the text of the function above, which is the same for every material here.
  material.customProgramCacheKey = () => colour;
  return material;
}

const enamel = (clip: THREE.Plane[]) =>
  paint(
    new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.27, clearcoat: 0.75, clearcoatRoughness: 0.1, ior: 1.55, envMapIntensity: 0.52, clippingPlanes: clip, clipShadows: true }),
    `float up = smoothstep(-0.10, 0.75, vAt.y);
     float n = noise3(vAt * 3.0) * 0.6 + noise3(vAt * 9.0) * 0.4;
     vec3 crown = mix(vec3(0.94, 0.86, 0.70), vec3(0.90, 0.885, 0.855), up);
     crown = mix(crown, vec3(0.80, 0.85, 0.92), smoothstep(0.7, 1.25, vAt.y) * 0.45);
     vec3 root = mix(vec3(0.86, 0.68, 0.42), vec3(0.94, 0.80, 0.57), n);
     float line = smoothstep(-0.10, 0.02, vAt.y + (n - 0.5) * 0.05);
     diffuseColor.rgb = mix(root, crown, line) * (0.965 + 0.05 * n);
     diffuseColor.rgb *= 1.0 - 0.008 * sin(vAt.y * 110.0 + n * 9.0) * line;`,
    `outgoingLight += vec3(0.10, 0.115, 0.14) * edge + diffuseColor.rgb * vec3(0.05, 0.04, 0.03);`,
  );

const gumFlesh = (clip: THREE.Plane[]) =>
  paint(
    new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.36, clearcoat: 0.55, clearcoatRoughness: 0.18, envMapIntensity: 0.55, clippingPlanes: clip, clipShadows: true }),
    `float n = noise3(vAt * 3.0);
     diffuseColor.rgb = mix(vec3(0.80, 0.26, 0.25), vec3(0.90, 0.40, 0.37), smoothstep(0.1, 1.1, n * 0.45 + vShade * 0.65));`,
    `outgoingLight += vec3(0.30, 0.07, 0.05) * edge * 0.55;`,
  );

/** Every tooth from the front middle outwards: shape, size, place, turn and how wide it is. Neighbours just touch. */
const HALF = [
  ["front", 0.96, 0.49, 7.258, 0.172, 1.03], ["front", 1, 1.452, 6.918, 0.495, 1.1], ["eye", 1, 2.35, 6.251, 0.769, 1.22], ["side", 1, 3.134, 5.292, 0.99, 1.33],
  ["side", 1.03, 3.753, 4.128, 1.167, 1.38], ["back", 1, 4.262, 2.555, 1.342, 2], ["back", 0.95, 4.532, 0.656, 1.515, 1.92],
] as const;
/** How far each front tooth has drifted before treatment: sideways, in or out, up, turned and leaning. */
const DRIFT = [
  [0.10, -0.26, 0.05, 0.42, 0.10], [-0.16, 0.30, -0.10, -0.50, -0.14], [0.10, -0.20, 0.10, 0.34, 0.16], [-0.06, 0.18, -0.06, -0.28, -0.08], [0.04, -0.12, 0.02, 0.18, 0.06], [0, 0, 0, 0, 0], [0, 0, 0, 0, 0],
  [-0.13, 0.22, -0.03, 0.36, -0.12], [0.15, -0.30, 0.08, 0.46, 0.12], [-0.08, 0.26, -0.05, -0.36, -0.14], [0.08, -0.16, 0.08, 0.26, 0.10], [-0.04, 0.14, -0.04, -0.16, -0.05], [0, 0, 0, 0, 0], [0, 0, 0, 0, 0],
] as const;
/** The tooth the film starts with: the first molar on the right. */
export const HERO = 5;
export const FLOOR = -1.56;

export async function createTeeth(renderer: THREE.WebGLRenderer) {
  const [molar, back, front, eye, side, gumShape, section] = await Promise.all([
    ...["molar", "back", "front", "eye", "side", "gum"].map(loadModel),
    loadTexture(`${ASSETS}/section.webp`, renderer),
  ] as const) as [...THREE.BufferGeometry[], THREE.Texture] as unknown as [THREE.BufferGeometry, THREE.BufferGeometry, THREE.BufferGeometry, THREE.BufferGeometry, THREE.BufferGeometry, THREE.BufferGeometry, THREE.Texture];
  const shapes = { back, front, eye, side };
  Object.values(shapes).forEach((g) => g.computeBoundingBox());
  const root = new THREE.Group();
  const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 10);

  // The first molar, in two halves that can open like a book.
  const [, , hx, hz, turn] = HALF[HERO];
  const seat = new THREE.Group();
  seat.position.set(hx, 0, hz);
  seat.rotation.y = turn;
  const spin = new THREE.Group();
  seat.add(spin);
  root.add(seat);
  const halves = [1, -1].map((face) => {
    const cut = new THREE.Plane();
    const group = new THREE.Group();
    const shell = new THREE.Mesh(molar, enamel([cut, ground]));
    shell.castShadow = shell.receiveShadow = true;
    const inside = new THREE.Mesh(
      new THREE.PlaneGeometry(2.5, 3.55),
      new THREE.MeshPhysicalMaterial({ map: section, alphaTest: 0.5, alphaToCoverage: true, roughness: 0.34, clearcoat: 0.35, clearcoatRoughness: 0.25, envMapIntensity: 0.32, side: face > 0 ? THREE.BackSide : THREE.FrontSide, clippingPlanes: [ground] }),
    );
    inside.position.set(0, -0.475, 0);
    group.add(shell, inside);
    spin.add(group);
    return { cut, group, shell, inside, face };
  });

  // Everything around it.
  const gum = new THREE.Mesh(gumShape, gumFlesh([ground]));
  gum.castShadow = gum.receiveShadow = true;
  root.add(gum);
  const white = enamel([ground]);
  const clear = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uFade: { value: 0 } },
    vertexShader: `varying vec3 vN, vV; varying float vY; void main(){ vec3 q = position + normal * 0.045; vY = position.y; vec4 mv = modelViewMatrix * vec4(q, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uFade; varying vec3 vN, vV; varying float vY;
      void main(){ if (vY < 0.10) discard; vec3 n = normalize(vN); float e = 1.0 - abs(dot(n, normalize(vV)));
        vec3 r = reflect(-normalize(vV), n);
        float shine = smoothstep(0.86, 0.93, dot(r, normalize(vec3(-0.5, 0.75, 0.55)))) + 0.5 * smoothstep(0.93, 0.97, dot(r, normalize(vec3(0.8, 0.35, 0.4))));
        float lip = smoothstep(0.17, 0.10, vY);
        vec3 c = mix(vec3(0.70, 0.86, 1.0), vec3(1.0), clamp(shine + lip, 0.0, 1.0));
        gl_FragColor = vec4(c, uFade * clamp(0.10 + pow(e, 2.0) * 0.62 + shine * 0.75 + lip * 0.35, 0.0, 0.95)); }`,
  });
  const row = [-1, 1].flatMap((s, k) => HALF.map(([kind, size, x, z, a, width], i) => {
    const box = shapes[kind].boundingBox!;
    const across = width / (box.max.x - box.min.x);
    const hero = s === 1 && i === HERO;
    const holder = new THREE.Group();
    const tooth = hero ? null : new THREE.Mesh(shapes[kind], white);
    if (tooth) { tooth.castShadow = tooth.receiveShadow = true; tooth.scale.set(across * s, size, size); holder.add(tooth); }
    const shell = new THREE.Mesh(shapes[kind], clear);
    shell.scale.set(across * s, size, size);
    shell.renderOrder = 5;
    holder.add(shell);
    root.add(holder);
    return { holder, tooth, shell, drift: DRIFT[k * 7 + i], x: x * s, z, a: a * s, order: Math.abs((s === 1 ? 1 : -1) * (i + 0.5) - (HERO + 0.5)) / 13 };
  }));

  const normal = new THREE.Vector3();
  const point = new THREE.Vector3();

  return {
    root, seat, spin,
    /** The point inside the first molar, in the scene. */
    at: (x: number, y: number, z: number) => seat.localToWorld(new THREE.Vector3(x, y, z)),
    /** open: 0 closed to 1 open like a book. grow: other teeth and gum come up. crooked: 1 before, 0 after. tray: the clear aligner, 0 above to 1 on. */
    update(s: { open: number; aside: number; grow: number; crooked: number; tray: number; time: number }) {
      ground.constant = s.grow > 0 ? lerp(3.2, -FLOOR, smooth(0, 0.5, s.grow)) : 10;
      gum.position.y = lerp(-1.95, 0, smooth(0.1, 0.72, s.grow));
      gum.visible = s.grow > 0.02;
      for (const t of row) {
        const up = smooth(0.18 + t.order * 0.42, 0.52 + t.order * 0.42, s.grow);
        const [dx, dz, dy, da, lean] = t.drift;
        // Each tooth starts moving a little after its neighbour.
        const k = clamp(s.crooked * 1.35 - t.order * 0.35);
        const off = k * k * (3 - 2 * k);
        t.holder.position.set(t.x + dx * off * Math.cos(t.a) + dz * off * Math.sin(t.a), lerp(-2.4, 0, up) + dy * off, t.z - dx * off * Math.sin(t.a) + dz * off * Math.cos(t.a));
        t.holder.rotation.set(0, t.a + da * off, lean * off);
        t.holder.visible = s.grow > 0.05;
        t.shell.position.y = (1 - s.tray) * 2.6;
        t.shell.visible = s.tray > 0.01;
      }
      clear.uniforms.uFade.value = smooth(0, 0.5, s.tray);

      // The front half swings round its left edge and lands next to the back half, showing its inside.
      const swing = smooth(0, 1, s.open);
      const [a, b] = halves;
      a.group.rotation.y = -Math.PI * swing;
      a.group.position.set(-1.32 * swing - Math.sin(swing * Math.PI) * 0.35 - s.aside, 0, Math.sin(swing * Math.PI) * 1.15);
      b.group.position.set(1.32 * swing, 0, 0);
      root.updateMatrixWorld(true);
      for (const h of halves) {
        h.inside.visible = s.open > 0.001;
        h.group.getWorldPosition(point);
        normal.set(0, 0, h.face).transformDirection(h.group.matrixWorld);
        h.cut.setFromNormalAndCoplanarPoint(normal, point);
        // Closed, both halves overlap by a hair so no seam shows.
        h.cut.constant += s.open > 0.001 ? 0 : 0.01;
      }
    },
  };
}
export type Teeth = Awaited<ReturnType<typeof createTeeth>>;
