// Hoover Dam helpers: canyon constants, instanced rock, arrows, clocks, dam block geometry.
import * as THREE from 'three';

// 1 unit ≈ 2 m. The Colorado runs along +X (downstream); Nevada is -Z, Arizona +Z. Dam upstream face crown at x = 0.
export const H = 110;                 // dam height (726 ft ≈ 221 m)
export const RIM = 122;               // canyon rim (plateau) height
export const RW = 4;                  // river surface
export const LAKE = 100;              // full reservoir level
export const R = 120;                 // arch radius (plan curvature)
export const hw = y => 26 + 0.62 * y; // canyon half-width at height y
export const thick = y => 7 + 93 * Math.pow(Math.max(0, 1 - y / H), 1.6);   // 660 ft base → 45 ft crest (÷2)
export const off = (z, k) => k * z * z / (2 * R);                              // arch: crown upstream, ends downstream
export const theta = (z, k) => Math.atan(k * z / R);
export const SPILL = { x0: -160, x1: -12, zIn: 90, zOut: 116, floor: 78 };    // spillway channels in both rims

// instanced boxes with per-instance colour: list of {p:[x,y,z] centre, s:[w,h,d], r?:rotY, c?:hex}
export function instBoxes(parent, material, list, cast = true) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D(), col = new THREE.Color();
  list.forEach((o, i) => {
    d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    m.setColorAt(i, col.set(o.c ?? 0xffffff));
  });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// arrow from A to B (rod + cone), returns group with .setK(k) to grow
export function arrow(parent, A, B, radius, material) {
  const g = new THREE.Group(); parent.add(g);
  const a = new THREE.Vector3(...A), b = new THREE.Vector3(...B), len = a.distanceTo(b), head = Math.min(len * 0.4, radius * 4.5);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 1, 8).translate(0, 0.5, 0), material);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(radius * 2.4, head, 10).translate(0, -head / 2, 0), material);
  g.add(shaft, cone);
  g.position.copy(a); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  g.userData.setK = k => { const L = Math.max(1e-3, len * k); shaft.scale.y = Math.max(1e-3, L - head * k); cone.position.y = L; cone.scale.setScalar(Math.max(1e-3, k)); g.visible = k > 0.01; };
  g.userData.setK(1);
  return g;
}

// clock face on the -X side of a point; returns {group, set(hours, minutes)}
export function clock(parent, kit, [x, y, z], r) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const face = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.6, 28), kit.mat(0xfdf7e8)); face.rotation.z = Math.PI / 2; g.add(face);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.08, 8, 28), kit.mat(0x2b2b2b)); rim.rotation.y = Math.PI / 2; g.add(rim);
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2, tick = new THREE.Mesh(new THREE.BoxGeometry(0.3, r * 0.16, r * 0.06), kit.mat(0x2b2b2b));
    tick.position.set(-0.4, Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.82); tick.rotation.x = -a; g.add(tick);
  }
  const mk = (len, w) => { const p = new THREE.Group(); const m = new THREE.Mesh(new THREE.BoxGeometry(0.3, len, w), kit.mat(0x1d1d1d)); m.position.y = len / 2; p.add(m); p.position.x = -0.6; g.add(p); return p; };
  const hh = mk(r * 0.5, r * 0.1), mm = mk(r * 0.78, r * 0.07);
  // seen from -X, screen-right is +Z, so clockwise = positive rotation about +X
  const set = (h, m) => { hh.rotation.x = ((h % 12) + m / 60) / 12 * Math.PI * 2; mm.rotation.x = (m / 60) * Math.PI * 2; };
  set(3, 0);
  return { group: g, set };
}

// dam block: box geometry tapered on the downstream side according to curvature k
export function makeBlock(t, h, w, material) {
  const geo = new THREE.BoxGeometry(t, h, w);
  const base = Float32Array.from(geo.attributes.position.array);
  const mesh = new THREE.Mesh(geo, material); mesh.castShadow = mesh.receiveShadow = true;
  mesh.userData.taper = k => {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const x0 = base[i * 3], z0 = base[i * 3 + 2]; p.setZ(i, z0 * Math.max(0.25, 1 - k * (x0 + t / 2) / R) * 1.02); }
    p.needsUpdate = true; geo.computeBoundingSphere();
  };
  return mesh;
}
