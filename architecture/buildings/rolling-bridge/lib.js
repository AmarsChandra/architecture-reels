// Rolling Bridge helpers: follow shots, rod re-aiming, the curling 8-section chain, narrowboats, Paddington context.
import * as THREE from 'three';

// ---- constants (metres). Inlet runs along Z (basin = -Z), bridge spans X, pivot on the east bank.
export const QY = 1.0;          // quay top above water
export const HW = 3.8;          // inlet half-width (walls at x = ±HW)
export const PX = 4.4;          // bridge pivot x (east bank)
export const DY = 1.15;         // pivot / deck height
export const SEG = 1.5;         // section length (8 x 1.5 = 12 m)
export const NS = 8;
export const POST = 1.1;        // handrail post height
export const BW = 0.8;          // half deck width

// Follow shots: fn(t, u) -> {pos, look}
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
    }
    return i;
  };
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

const _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
export function setRod(m, A, B) {
  m.position.copy(A); _d.copy(B).sub(A); const len = _d.length();
  m.quaternion.setFromUnitVectors(_up, _d.multiplyScalar(1 / Math.max(len, 1e-6))); m.scale.set(1, Math.max(len, 1e-3), 1);
}

// The curling bridge: root group at the pivot; segs[i] nested, each extends from local x=0 to x=-SEG.
export function buildChain(kit) {
  const root = new THREE.Group(); root.position.set(PX, DY, 0);
  const timber = kit.mat(0x6e4b33, { roughness: 0.8 });
  const steel = kit.mat(0x9aa1a7, { roughness: 0.45, metalness: 0.4 });
  const hingeMat = kit.mat(0xb9c0c6, { unique: true, metalness: 0.4, roughness: 0.4, emissive: 0xffa21a, emissiveIntensity: 0 });
  const segs = [];
  let parent = root;
  for (let i = 0; i < NS; i++) {
    const g = new THREE.Group(); if (i > 0) g.position.x = -SEG; parent.add(g); segs.push(g);
    kit.box(g, [SEG - 0.05, 0.12, 2 * BW - 0.1], 0, [-SEG / 2, 0, 0], { material: timber });
    for (let k = 1; k < 5; k++) kit.box(g, [0.03, 0.125, 2 * BW - 0.12], 0x4a3222, [-SEG * k / 5, 0.0, 0]);
    for (const z of [-BW, BW]) {
      kit.box(g, [SEG - 0.02, 0.3, 0.1], 0, [-SEG / 2, -0.28, z], { material: steel });
      kit.rod(g, [0, 0, z], [0, POST, z], 0.05, 0, { material: steel, shadow: true });                   // post
      kit.rod(g, [0, POST, z], [-SEG + 0.05, 0.06, z], 0.035, 0, { material: steel });                  // triangle diagonal
      // triangular infill plate
      const sh = new THREE.Shape(); sh.moveTo(0, 0.02); sh.lineTo(0, POST * 0.92); sh.lineTo(-SEG * 0.92, 0.02); sh.lineTo(0, 0.02);
      const pl = new THREE.Mesh(new THREE.ShapeGeometry(sh), kit.mat(0xc9ced2, { roughness: 0.5, metalness: 0.2, transparent: true, opacity: 0.55 }));
      pl.material.side = THREE.DoubleSide; pl.position.z = z * 1.01; g.add(pl);
    }
    const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2 * BW + 0.15, 10), hingeMat); hinge.rotation.x = Math.PI / 2; hinge.castShadow = true; g.add(hinge);
    if (i === NS - 1) for (const z of [-BW, BW]) kit.rod(g, [-SEG, 0, z], [-SEG, 0.5, z], 0.04, 0, { material: steel });
    parent = g;
  }
  // 14 rams: post top of seg i -> post top of seg i+1, both sides
  const ramMat = kit.mat(0x5d656c, { unique: true, metalness: 0.3, roughness: 0.4, emissive: 0xff6b3d, emissiveIntensity: 0 });
  const pistonMat = kit.mat(0xeef1f3, { metalness: 0.7, roughness: 0.25 });
  const rams = [];
  for (let i = 0; i < NS - 1; i++) for (const z of [-BW, BW]) {
    rams.push({ i, z, barrel: kit.rod(root, [0, 0, 0], [0, 1, 0], 0.075, 0, { material: ramMat }), piston: kit.rod(root, [0, 0, 0], [0, 1, 0], 0.04, 0, { material: pistonMat }) });
  }
  return { root, segs, rams, hingeMat, ramMat };
}

// Narrowboat, hull along Z, bow toward +Z. ~14 m x 2 m.
export function narrowboat(kit, parent, color = 0x2f5d43, trim = 0xc8442f) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [2.0, 0.9, 13], 0x1f2428, [0, -0.3, -0.5]);
  kit.box(g, [2.02, 0.18, 13.02], trim, [0, 0.42, -0.5]);
  const bow = kit.box(g, [1.42, 0.9, 1.42], 0x1f2428, [0, -0.3, 6.0]); bow.rotation.y = Math.PI / 4;
  kit.box(g, [1.8, 0.95, 9.5], color, [0, 0.6, -0.6]);
  kit.box(g, [1.9, 0.08, 9.7], 0x3a2d24, [0, 1.55, -0.6]);
  for (let z = -4.5; z <= 3.5; z += 1.3) for (const s of [-1, 1]) kit.box(g, [0.05, 0.32, 0.5], 0xf3e6b0, [s * 0.91, 0.95, z]);
  kit.box(g, [1.82, 0.12, 9.52], 0xe8c24a, [0, 0.78, -0.6]);
  kit.rod(g, [0.5, 1.6, 2.6], [0.5, 2.15, 2.6], 0.08, 0x222222);                          // chimney
  for (let n = 0; n < 3; n++) kit.box(g, [0.35, 0.3, 0.35], [0xc0503a, 0x4a8a3c, 0xd4a034][n], [-0.5, 1.6, -3 + n * 0.8]);
  kit.rod(g, [0, 0.6, -7.1], [0.3, 1.3, -7.8], 0.05, 0x5a4636);                             // tiller
  const helm = kit.person(g, [0, 0.15, -6.6], 0.95);
  return g;
}

// Glassy office block with floor bands
export function office(kit, parent, [x, z], [w, h, d], seed = 0) {
  const g = new THREE.Group(); g.position.set(x, QY, z); parent.add(g);
  const cols = [0xd5d9dc, 0xc7cdd2, 0xb9a896, 0xdcd3c4];
  kit.box(g, [w, h, d], cols[seed % 4], [0, 0, 0]);
  for (let y = 2.4; y < h - 1; y += 3.4) kit.box(g, [w + 0.1, 1.6, d + 0.1], seed % 2 ? 0x8fb1c9 : 0x7fa0b8, [0, y, 0], { roughness: 0.3 });
  kit.box(g, [w + 0.3, 0.5, d + 0.3], 0x8a8f96, [0, h, 0]);
  return g;
}

// Paddington Station train shed: three long barrel vaults
export function stationShed(kit, parent, [x, z]) {
  const g = new THREE.Group(); g.position.set(x, QY, z); parent.add(g);
  const roof = kit.mat(0x9fb0bd, { roughness: 0.5, metalness: 0.2 });
  [[-34, 21], [0, 31], [30, 21]].forEach(([dz, span]) => {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(span / 2, span / 2, 220, 20, 1, true, 0, Math.PI), roof);
    c.material.side = THREE.DoubleSide; c.rotation.z = Math.PI / 2; c.position.set(0, 8, dz); c.castShadow = true; g.add(c);
    kit.box(g, [220, 8, 0.6], 0xb9a58a, [0, 0, dz - span / 2]);
  });
  for (let k = -100; k <= 100; k += 25) kit.box(g, [1.0, 1.0, 92], 0x6f7d88, [k, 8, 0]);
  return g;
}
