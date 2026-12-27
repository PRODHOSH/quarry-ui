import * as THREE from "three";

/** Tailor's shears in steel and black enamel. The pivot is at the origin and the blades point along +x. */
export function createShears() {
  const root = new THREE.Group();
  const steel = new THREE.MeshPhysicalMaterial({ color: 0xd9dce0, metalness: 1, roughness: 0.3, clearcoat: 0.4 });
  const enamel = new THREE.MeshPhysicalMaterial({ color: 0x0b0a0c, metalness: 0, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xcaa052, metalness: 1, roughness: 0.26 });
  const cut = (shape: THREE.Shape, depth: number) => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.009, bevelSegments: 3, curveSegments: 36 });

  const blade = new THREE.Shape();
  blade.moveTo(-0.14, -0.02); blade.lineTo(0.02, -0.036); blade.lineTo(1.02, 0.0); blade.quadraticCurveTo(0.98, 0.03, 0.8, 0.052); blade.quadraticCurveTo(0.35, 0.1, 0.02, 0.1); blade.quadraticCurveTo(-0.1, 0.09, -0.14, -0.02);
  const shank = new THREE.Shape();
  shank.moveTo(-0.1, 0.07); shank.quadraticCurveTo(-0.3, 0.02, -0.42, -0.06); shank.lineTo(-0.44, -0.16); shank.quadraticCurveTo(-0.26, -0.08, -0.08, -0.05); shank.closePath();

  const halves = [1, -1].map((s) => {
    const half = new THREE.Group();
    const b = new THREE.Mesh(cut(blade, 0.018), steel), h = new THREE.Mesh(cut(shank, 0.03), enamel);
    // The finger rings are pulled long, one a little larger than the other, as on real tailor's shears.
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.03, 18, 56), enamel);
    ring.scale.set(s > 0 ? 1.65 : 1.25, 1, 1.1);
    ring.position.set(s > 0 ? -0.63 : -0.58, -0.165, 0.02);
    ring.rotation.z = 0.2;
    half.add(b, h, ring);
    half.scale.y = s;
    half.position.z = s > 0 ? 0.014 : -0.028;
    root.add(half);
    return half;
  });
  const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.038, 0.09, 32), brass);
  screw.rotation.x = Math.PI / 2;
  root.add(screw);
  steel.side = enamel.side = THREE.DoubleSide;
  return { root, /** 0 is shut, 1 is wide open. */ open(k: number) { halves[0].rotation.z = 0.02 + k * 0.2; halves[1].rotation.z = -0.02 - k * 0.2; } };
}
